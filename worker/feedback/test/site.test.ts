import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import site, { type SiteEnv } from '../src/site';

/**
 * The site Worker (src/site.ts, config worker/site/wrangler.jsonc): the
 * site's files plus /api/ask, and nothing else of the support Worker. What
 * the assistant does with a question is ask.test.ts's business; these tests
 * are about what reaches it and what doesn't.
 */

/** The site's files, recording each path asked for. */
function files() {
  const asked: string[] = [];
  const fetcher = {
    fetch: async (req: Request) => {
      asked.push(new URL(req.url).pathname);
      return new Response('<!doctype html><title>Bread Help Center</title>', { headers: { 'content-type': 'text/html' } });
    },
  } as unknown as Fetcher;
  return { asked, fetcher };
}

const ctx = { waitUntil: () => {}, passThroughOnException: () => {}, props: {} } as unknown as ExecutionContext;

function call(path: string, init: RequestInit = {}, over: Partial<SiteEnv> = {}) {
  const siteFiles = files();
  const siteEnv = {
    ASK_ENABLED: 'false',
    ASSETS: siteFiles.fetcher,
    LLM_API_KEY_PRIMARY: 'test-llm-primary',
    LLM_API_KEY_FALLBACK: 'test-llm-fallback',
    RATE_LIMITER: env.RATE_LIMITER,
    ...over,
  } as SiteEnv;
  const req = new Request(`https://support.miden.xyz${path}`, init) as Parameters<typeof site.fetch>[0];
  const response = site.fetch(req, siteEnv, ctx);
  return { response, asked: siteFiles.asked };
}

const post = { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' };

describe('site Worker', () => {
  it('answers /api/ask while the assistant is off exactly like an unknown API path', async () => {
    const ask = call('/api/ask', post);
    const unknown = call('/api/nothing-here', post);
    const [a, u] = [await ask.response, await unknown.response];
    expect(a.status).toBe(404);
    expect(await a.json()).toEqual({ error: 'not found' });
    expect(u.status).toBe(404);
    expect(await u.json()).toEqual({ error: 'not found' });
    expect([...a.headers.keys()].sort()).toEqual([...u.headers.keys()].sort());
    expect(ask.asked).toEqual([]);
  });

  it('hands /api/ask to the assistant once it is on', async () => {
    // A GET is refused by the assistant's own first checks, so no model is called.
    const { response } = call('/api/ask', {}, { ASK_ENABLED: 'true' });
    const res = await response;
    expect(res.status).toBe(405);
    expect(await res.json()).toEqual({ error: 'method not allowed' });
  });

  it("serves none of the support Worker's other endpoints, even with the assistant on", async () => {
    for (const path of ['/api/feedback/submit', '/api/feedback/status', '/api/review']) {
      const { response, asked } = call(path, post, { ASK_ENABLED: 'true' });
      const res = await response;
      expect(res.status, path).toBe(404);
      expect(asked, path).toEqual([]);
    }
  });

  it("serves every other path from the site's files", async () => {
    const { response, asked } = call('/topics/security-and-recovery');
    const res = await response;
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Bread Help Center');
    expect(asked).toEqual(['/topics/security-and-recovery']);
  });

  it("adds the site's security headers to what it answers", async () => {
    const res = await call('/api/ask', post).response;
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
  });
});
