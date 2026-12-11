/**
 * The Help Center site Worker: support.miden.xyz's files, and Bread Assistant's
 * questions at /api/ask. Its config is worker/site/wrangler.jsonc.
 *
 * Nothing else of the support Worker runs here: no sign-in, database, file
 * storage, GitHub or crons. The site's files are served without running this
 * code at all, with the headers the build writes to `_headers`; only /api/*
 * comes here (`run_worker_first` in the config).
 *
 * The assistant answers only while ASK_ENABLED is "true". Until then /api/ask
 * is never handed to it, and gets exactly the 404 of any other /api/ path,
 * headers included, as in the support Worker.
 */
import { handleAsk, type AskEnv } from './ask/handler';
import { withRouteSecurityHeaders } from './lib/security-headers';

// The runtime finds a Durable Object class by its exported name.
export { RateLimiter } from './lib/rate-limiter';

export type SiteEnv = AskEnv & { ASSETS: Fetcher };

const notFound = () =>
  new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(req, env, ctx): Promise<Response> {
    const path = new URL(req.url).pathname;
    const response =
      path === '/api/ask' && env.ASK_ENABLED === 'true'
        ? await handleAsk(req, env, ctx)
        : path.startsWith('/api/')
          ? notFound()
          : await env.ASSETS.fetch(req);
    return withRouteSecurityHeaders(req, response);
  },
} satisfies ExportedHandler<SiteEnv>;
