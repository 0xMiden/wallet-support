import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_LINE, MAX_RULES, headersForPath, parseHeadersFile, renderHeadersFile } from './cloudflare-headers.mjs';

// The behaviours below are the ones Cloudflare documents for _headers
// (https://developers.cloudflare.com/workers/static-assets/headers/), the ones
// the site's file depends on, and the rule ordering production follows in
// cloudflare/workers-sdk's constructHeaders.

const SITE = { path: '/*', detach: [], headers: [['Content-Security-Policy', "default-src 'none'"], ['X-Frame-Options', 'DENY']] };

test('a header set by two matching rules is joined with a comma, as Cloudflare does', () => {
  const rules = [SITE, { path: '/contact/', detach: [], headers: [['Content-Security-Policy', "script-src 'self'"]] }];
  assert.equal(headersForPath(rules, '/contact/')['Content-Security-Policy'], "default-src 'none', script-src 'self'");
});

test('! removes what earlier rules set, so the page is served one policy of its own', () => {
  const rules = [SITE, { path: '/contact/', detach: ['Content-Security-Policy'], headers: [['Content-Security-Policy', "script-src 'self'"]] }];
  assert.deepEqual(headersForPath(rules, '/contact/'), { 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "script-src 'self'" });
  assert.deepEqual(headersForPath(rules, '/'), { 'Content-Security-Policy': "default-src 'none'", 'X-Frame-Options': 'DENY' });
});

test('! removes only what earlier rules set, not what a later rule adds', () => {
  const rules = [
    { path: '/*', detach: ['X-Frame-Options'], headers: [] },
    { path: '/a', detach: [], headers: [['X-Frame-Options', 'DENY']] }
  ];
  assert.equal(headersForPath(rules, '/a')['X-Frame-Options'], 'DENY');
});

test('rules must be in the order production applies them: paths unique and sorted by bytes', () => {
  const contact = { path: '/contact', detach: [], headers: [['X-A', '1']] };
  // A rule for the bare root sorts before /*, so production would apply its ! before /* sets anything.
  for (const rules of [[SITE, { ...contact, path: '/' }], [{ ...contact, path: '/contact/' }, contact], [contact, contact]]) {
    assert.throws(() => renderHeadersFile(rules), /reorder the rules|has two rules/);
    assert.throws(() => parseHeadersFile(rules.map(rule => `${rule.path}\n  X-A: 1\n`).join('\n')), /reorder the rules|has two rules/);
  }
  const ordered = [{ ...contact, path: '/' }, SITE, contact, { ...contact, path: '/contact/' }, { ...contact, path: '/feedback' }];
  assert.deepEqual(parseHeadersFile(renderHeadersFile(ordered)), ordered);
});

test('header names match whatever their case', () => {
  const rules = [SITE, { path: '/a', detach: ['content-security-policy'], headers: [] }];
  assert.equal(headersForPath(rules, '/a')['Content-Security-Policy'], undefined);
});

test('paths match exactly; * matches anything, the bare root included; :name matches one segment', () => {
  const rules = [
    SITE,
    { path: '/contact', detach: [], headers: [['X-Exact', '1']] },
    { path: '/docs/:page', detach: [], headers: [['X-Segment', '1']] },
    { path: '/files/*', detach: [], headers: [['X-Splat', '1']] }
  ];
  assert.equal(headersForPath(rules, '/')['X-Frame-Options'], 'DENY');
  assert.equal(headersForPath(rules, '/contact')['X-Exact'], '1');
  assert.equal(headersForPath(rules, '/contact/')['X-Exact'], undefined);
  assert.equal(headersForPath(rules, '/docs/one')['X-Segment'], '1');
  assert.equal(headersForPath(rules, '/docs/one/two')['X-Segment'], undefined);
  assert.equal(headersForPath(rules, '/files/a/b.png')['X-Splat'], '1');
  assert.equal(headersForPath(rules, '/contactX')['X-Exact'], undefined);
});

test('a path with dots matches literally', () => {
  const rules = [{ path: '/a.b', detach: [], headers: [['X-Dot', '1']] }];
  assert.equal(headersForPath(rules, '/a.b')['X-Dot'], '1');
  assert.equal(headersForPath(rules, '/aXb')['X-Dot'], undefined);
});

test('a rendered file reads back as the same rules, comments and blank lines ignored', () => {
  const rules = [SITE, { path: '/contact/', detach: ['Content-Security-Policy'], headers: [['Content-Security-Policy', "script-src 'self' https://challenges.cloudflare.com"]] }];
  const file = renderHeadersFile(rules, ['Written by the build.', '']);
  assert.match(file, /^# Written by the build\.\n#\n\n\/\*\n {2}Content-Security-Policy: /);
  assert.match(file, /\/contact\/\n {2}! Content-Security-Policy\n {2}Content-Security-Policy: /);
  assert.deepEqual(parseHeadersFile(file), rules);
});

test('reading refuses a file Cloudflare would not read as intended', () => {
  assert.throws(() => parseHeadersFile('  X-Frame-Options: DENY\n'), /before any path/);
  assert.throws(() => parseHeadersFile('contact\n  X-Frame-Options: DENY\n'), /starts with \//);
  assert.throws(() => parseHeadersFile('/*\n  X-Frame-Options DENY\n'), /unreadable/);
  assert.throws(() => parseHeadersFile('/*\n  X-Frame-Options:\n'), /unreadable/);
  assert.throws(() => parseHeadersFile('/*\n  !X-Frame-Options\n'), /unreadable/);
  assert.throws(() => parseHeadersFile(`/*\n  X-A: ${'x'.repeat(MAX_LINE)}\n`), /characters/);
});

test('writing refuses what Cloudflare would reject or misread', () => {
  assert.throws(() => renderHeadersFile([{ path: 'contact', detach: [], headers: [] }]), /starts with \//);
  assert.throws(() => renderHeadersFile([{ path: '/', detach: [], headers: [['Bad Name', 'x']] }]), /not a header name/);
  assert.throws(() => renderHeadersFile([{ path: '/', detach: [], headers: [['X-A', 'one\ntwo']] }]), /one-line value/);
  assert.throws(() => renderHeadersFile([{ path: '/', detach: [], headers: [['X-A', ' ']] }]), /one-line value/);
  assert.throws(() => renderHeadersFile([{ path: '/', detach: [], headers: [['X-A', 'x'.repeat(MAX_LINE)]] }]), /characters/);
  const many = Array.from({ length: MAX_RULES + 1 }, (_, index) => ({ path: `/p${String(index).padStart(3, '0')}`, detach: [], headers: [] }));
  assert.throws(() => renderHeadersFile(many), /rules/);
});
