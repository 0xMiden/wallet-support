import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';

import { SITE_CSP, SITE_HEADERS, routeCsp, staticHeaderRules } from './worker/feedback/src/lib/security-headers';
import { headersForPath, parseHeadersFile, renderHeadersFile, type HeaderRule } from './scripts/lib/cloudflare-headers.mjs';

/*
 * dist/_headers: the security headers Cloudflare serves the site with, written by
 * the build from worker/feedback/src/lib/security-headers.ts. A deploy uploads it
 * with the rest of dist/, so the /contact and /feedback policies that let
 * Cloudflare Turnstile load go out with every deploy and cannot be lost to a
 * rebuild. Never edit dist/_headers by hand: the next build replaces it.
 *
 * The file is read back the way Cloudflare reads it before it is written, so a
 * file that would serve any page the wrong policy, or two policies at once,
 * fails the build rather than the site.
 */
const HEADERS_COMMENT = [
  'Written by the build from worker/feedback/src/lib/security-headers.ts (see vite.config.ts).',
  'Do not edit: the next build replaces this file. Change the policies there.'
];

const sorted = (headers: Record<string, string>) => JSON.stringify(Object.entries(headers).sort(([a], [b]) => a.localeCompare(b)));

function headersFile(): string {
  const file = renderHeadersFile(staticHeaderRules(), HEADERS_COMMENT);
  const rules = parseHeadersFile(file);
  for (const path of ['/', '/topics/', '/assets/index.js', '/contact', '/contact/', '/feedback', '/feedback/']) {
    const expected = { ...SITE_HEADERS, 'Content-Security-Policy': routeCsp(path) ?? SITE_CSP };
    const served = headersForPath(rules, path);
    if (sorted(served) !== sorted(expected)) {
      throw new Error(`dist/_headers would serve ${path} with ${JSON.stringify(served)}, not ${JSON.stringify(expected)}`);
    }
  }
  return file;
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'VITE_');
    const siteKey = env.VITE_TURNSTILE_SITE_KEY;
    if (!siteKey?.trim()) {
      throw new Error('VITE_TURNSTILE_SITE_KEY is required for production builds. Configure the public key for support.miden.xyz.');
    }
  }

  return {
    plugins: [react(), {
      name: 'public-route-documents',
      // Static hosts must be able to serve direct links without an SPA
      // fallback. Copy the final HTML, keeping Vite's absolute asset URLs.
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const document = bundle['index.html'];
          if (!document || document.type !== 'asset') throw new Error('Built index.html is missing');
          for (const path of ['topics', 'feedback', 'contact']) {
            this.emitFile({ type: 'asset', fileName: `${path}/index.html`, source: document.source });
          }
        }
      }
    }, {
      name: 'cloudflare-headers',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: '_headers', source: headersFile() });
      },
      // `vite preview` serves the headers dist/_headers gives each path, read the
      // way Cloudflare reads it, so the e2e suite runs every page, the contact
      // form included, under exactly what production sends. The dev server is
      // left without them: its HMR client injects inline script the policy refuses.
      configurePreviewServer(server) {
        const file = join(server.config.root, server.config.build.outDir, '_headers');
        let rules: HeaderRule[];
        try {
          rules = parseHeadersFile(readFileSync(file, 'utf8'));
        } catch (error) {
          throw new Error(`vite preview serves the headers in ${file}; build first (${(error as Error).message})`);
        }
        server.middlewares.use((req, res, next) => {
          const { pathname } = new URL(req.originalUrl ?? '/', 'http://preview');
          for (const [name, value] of Object.entries(headersForPath(rules, pathname))) res.setHeader(name, value);
          next();
        });
      }
    }],
    build: {
      target: 'es2022'
    },
    test: {
    /*
     * Named explicitly. Vitest's default include also matches *.spec.ts, which
     * would pick up the Playwright specs in e2e/ and run them in the node
     * environment, where `page` does not exist. Relying on a filename to keep
     * the two suites apart would make the next e2e file the one that breaks
     * the unit run.
     */
      include: ['src/**/*.test.ts', 'worker/contact/src/**/*.test.ts']
    }
  };
});
