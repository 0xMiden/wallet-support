import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, test, type Page, type Response } from '@playwright/test';

import { headersForPath, parseHeadersFile } from '../scripts/lib/cloudflare-headers.mjs';

/**
 * The security headers in dist/_headers, which the build writes from
 * worker/feedback/src/lib/security-headers.ts and Cloudflare serves, and which
 * `vite preview` serves the same way; and the page still working under them.
 *
 * A Content-Security-Policy fails silently: a font, an image or a stylesheet
 * simply does not load, and the page still renders something. So the walk
 * below collects every violation the browser reports and fails on any of
 * them, rather than on whether a page happens to look broken.
 */

const root = fileURLToPath(new URL('..', import.meta.url));
const TURNSTILE = 'https://challenges.cloudflare.com';

/**
 * The rules in the dist/_headers this run's build wrote. Read when a test runs,
 * not when the spec loads: the spec is loaded before the web server builds.
 */
const rules = () => parseHeadersFile(readFileSync(join(root, 'dist/_headers'), 'utf8'));

/** What Cloudflare serves `path` with, by lower-cased header name. */
function declared(path: string): Record<string, string> {
  return Object.fromEntries(Object.entries(headersForPath(rules(), path)).map(([name, value]) => [name.toLowerCase(), value]));
}

/**
 * Each policy the response carries. A browser enforces every one: those in
 * separate Content-Security-Policy headers, and those one header joins with a
 * comma, which is how Cloudflare combines a header two rules set.
 */
async function policies(response: Response | null): Promise<string[]> {
  expect(response).not.toBeNull();
  return (await response!.headersArray())
    .filter(header => header.name.toLowerCase() === 'content-security-policy')
    .flatMap(header => header.value.split(','))
    .map(policy => policy.trim());
}

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy
      .split(';')
      .map(part => part.trim().split(/\s+/))
      .filter(tokens => (tokens[0] ?? '') !== '')
      .map(tokens => [tokens[0] as string, tokens.slice(1)])
  );
}

/** A policy's directives with their sources in a fixed order, for comparing what each allows. */
const allowances = (policy: string) => Object.fromEntries([...directives(policy)].map(([name, sources]) => [name, [...sources].sort()]));

test('the document carries the declared security headers', async ({ page }) => {
  const home = declared('/');
  const response = await page.goto('/');
  expect(response).not.toBeNull();
  const served = response!.headers();

  expect(Object.keys(home).sort()).toEqual([
    'content-security-policy',
    'referrer-policy',
    'strict-transport-security',
    'x-content-type-options',
    'x-frame-options'
  ]);
  for (const [name, value] of Object.entries(home)) {
    expect(served[name], name).toBe(value);
  }
  expect(await policies(response)).toHaveLength(1);

  const policy = directives(home['content-security-policy'] as string);
  expect(policy.get('default-src')).toEqual(["'none'"]);
  expect(policy.get('script-src')).toEqual(["'self'"]);
  expect(policy.get('style-src')).toEqual(["'self'"]);
  expect(policy.get('frame-ancestors')).toEqual(["'none'"]);
  expect(policy.get('object-src')).toEqual(["'none'"]);
  expect(policy.get('base-uri')).toEqual(["'none'"]);
  expect(home['x-frame-options']).toBe('DENY');
  expect(home['x-content-type-options']).toBe('nosniff');
  expect(home['referrer-policy']).toBe('strict-origin-when-cross-origin');
  // This hostname only: the zone holds every other miden.xyz site, so no
  // includeSubDomains, and no preload, which would bind the whole domain.
  expect(home['strict-transport-security']).toMatch(/^max-age=\d+$/);
});

// Cloudflare joins a header two matching rules set, and the browser enforces
// both policies, so a contact page carrying the site's policy as well as its
// own would still block Turnstile. Each spelling is checked: Cloudflare matches
// paths exactly and answers /contact with a redirect to /contact/.
for (const path of ['/contact', '/contact/']) {
  test(`${path} gets one policy: the site's, plus Cloudflare Turnstile's script and frame`, async ({ page }) => {
    const served = await policies(await page.goto(path));
    expect(served).toHaveLength(1);
    const expected = allowances(declared('/')['content-security-policy'] as string);
    expected['script-src'] = [...(expected['script-src'] ?? []), TURNSTILE].sort();
    expected['frame-src'] = [TURNSTILE];
    expect(allowances(served[0] as string)).toEqual(expected);
  });
}

// /feedback is the form's old address. Its policy also lets the page connect to
// Turnstile, as it did before the form moved.
for (const path of ['/feedback', '/feedback/']) {
  test(`${path} gets one policy: the contact page's, plus a connection to Turnstile`, async ({ page }) => {
    const served = await policies(await page.goto(path));
    expect(served).toHaveLength(1);
    const expected = allowances(declared('/contact/')['content-security-policy'] as string);
    expected['connect-src'] = [...(expected['connect-src'] ?? []), TURNSTILE].sort();
    expect(allowances(served[0] as string)).toEqual(expected);
  });
}

test('dist/_headers gives every page it names one policy, never two joined', () => {
  const file = rules();
  const pages = ['/', ...file.map(rule => rule.path).filter(path => !/[*:]/.test(path))];
  expect(pages).toEqual(['/', '/contact', '/contact/', '/feedback', '/feedback/']);
  for (const path of pages) {
    const policy = headersForPath(file, path)['Content-Security-Policy'] ?? '';
    expect(policy, path).toMatch(/^default-src 'none';/);
    expect(policy, path).not.toContain(',');
  }
});

/*
 * Every page shape the site has, and the one form: home, the home search
 * submitted by typing, a shared search link, a subcategory, an article with
 * images, the other platform, and the glossary.
 */
const ROUTES = [
  '/?q=guardian',
  '/#setup-and-basic-use',
  '/#guardian-protection/what-are-the-three-keys-in-a-guardian-backed-account',
  '/?platform=mobile#setup-and-basic-use/how-to-install-bread-wallet',
  '/#glossary'
];

async function collectViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  page.on('console', message => {
    if (/Content Security Policy|Content-Security-Policy/i.test(message.text())) violations.push(message.text());
  });
  await page.exposeFunction('reportCspViolation', (entry: string) => violations.push(entry));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => {
      const report = (window as unknown as { reportCspViolation: (entry: string) => void }).reportCspViolation;
      report(`${event.effectiveDirective} blocked ${event.blockedURI || 'inline'}`);
    });
  });
  return violations;
}

async function expectAssetsLoaded(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const state = await page.evaluate(async () => {
    const images = [...document.images];
    for (const image of images) {
      image.loading = 'eager';
      image.scrollIntoView();
    }
    await Promise.all(images.map(image => image.decode().catch(() => undefined)));
    return {
      families: [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family.replace(/"/g, '')),
      brokenImages: images.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.src),
      stylesheetRules: [...document.styleSheets].reduce((count, sheet) => count + sheet.cssRules.length, 0)
    };
  });

  expect(state.brokenImages).toEqual([]);
  expect(state.stylesheetRules).toBeGreaterThan(0);
  expect(new Set(state.families)).toEqual(new Set(['Nunito', 'Inter']));
}

test('every page shape loads its fonts, images and styles without a CSP violation', async ({ page }) => {
  const violations = await collectViolations(page);

  await page.goto('/');
  await expect(page.locator('.help-center-home')).toBeVisible();
  await expectAssetsLoaded(page);

  await page.locator('.help-home-search-form input[type="search"]').fill('recovery');
  await page.locator('.help-home-search-form input[type="search"]').press('Enter');
  await expect(page).toHaveURL(/\?q=recovery/);

  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator('#root > *')).not.toHaveCount(0);
    await expectAssetsLoaded(page);
  }

  expect(violations).toEqual([]);
});

test('the page refuses to be framed', async ({ page, baseURL }) => {
  // setContent resolves on the host page's load event, which waits for the
  // frame's own load, blocked or not, so the count below reads a settled frame.
  await page.setContent(`<iframe src="${baseURL}/" title="framed"></iframe>`, { waitUntil: 'load' });

  await expect(page.frameLocator('iframe[title="framed"]').locator('#root')).toHaveCount(0);
});
