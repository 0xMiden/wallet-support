/**
 * Cloudflare's `_headers` file: write it from rules, read it back, and work out
 * which headers a path is served with, the way Cloudflare Pages and Workers
 * static assets apply it
 * (https://developers.cloudflare.com/workers/static-assets/headers/):
 *
 * - every rule whose path matches applies, one after another;
 * - a header a later rule sets again is joined to the earlier value with ", "
 *   (for Content-Security-Policy that means two policies, and the browser
 *   enforces both);
 * - `! Name` removes what earlier rules set for that header;
 * - `*` matches anything, slashes and nothing included; `:name` matches one
 *   path segment.
 *
 * The two hosts disagree on what "earlier" means. Pages (the review previews)
 * applies rules in file order and keeps only the last block of a repeated path;
 * Workers static assets (production) sorts the paths by their UTF-8 bytes and
 * merges repeated blocks (cloudflare/workers-sdk,
 * packages/workers-shared/utils/configuration/constructConfiguration.ts,
 * constructHeaders and orderHeaderRulesForAssetWorker). A file whose paths are
 * unique and already in byte order is read the same way by both, so that is
 * the only kind written or read here: anything else throws.
 *
 * The build writes dist/_headers with renderHeadersFile (vite.config.ts), and
 * `vite preview`, the browser tests and the preview deploy check all read that
 * same file with parseHeadersFile and headersForPath, so each of them sees what
 * Cloudflare will serve.
 */

/** Cloudflare's limits for the file. */
export const MAX_RULES = 100;
export const MAX_LINE = 2000;

const NAME = /^[A-Za-z0-9-]+$/;

/** -1, 0 or 1 as `a` sorts before, with or after `b` by UTF-8 bytes, as production orders paths. */
function compareBytes(a, b) {
  const [left, right] = [new TextEncoder().encode(a), new TextEncoder().encode(b)];
  for (let index = 0; index < Math.min(left.length, right.length); index++) {
    if (left[index] !== right[index]) return left[index] < right[index] ? -1 : 1;
  }
  return Math.sign(left.length - right.length);
}

/** Throws unless both hosts would apply the rules in the order given. */
function checkOrder(rules) {
  if (rules.length > MAX_RULES) throw new Error(`_headers: ${rules.length} rules; Cloudflare allows ${MAX_RULES}`);
  for (let index = 1; index < rules.length; index++) {
    const [earlier, later] = [rules[index - 1].path, rules[index].path];
    if (compareBytes(earlier, later) === 0) throw new Error(`_headers: ${later} has two rules; give each path one`);
    if (compareBytes(earlier, later) > 0) {
      throw new Error(`_headers: ${later} comes after ${earlier}, but production sorts paths by bytes and applies it first; reorder the rules`);
    }
  }
}

/** The file's text, with each comment line prefixed by "# ". */
export function renderHeadersFile(rules, comment = []) {
  const lines = comment.map(line => `# ${line}`.trimEnd());
  for (const rule of rules) {
    if (!rule.path.startsWith('/')) throw new Error(`_headers: a rule's path starts with /: ${rule.path}`);
    if (lines.length > 0) lines.push('');
    lines.push(rule.path);
    for (const name of rule.detach) {
      if (!NAME.test(name)) throw new Error(`_headers: not a header name: ${name}`);
      lines.push(`  ! ${name}`);
    }
    for (const [name, value] of rule.headers) {
      if (!NAME.test(name)) throw new Error(`_headers: not a header name: ${name}`);
      if (value.trim() === '' || /[\r\n]/.test(value)) throw new Error(`_headers: ${name} needs a one-line value`);
      lines.push(`  ${name}: ${value}`);
    }
  }
  const long = lines.find(line => line.length > MAX_LINE);
  if (long !== undefined) throw new Error(`_headers: a line is ${long.length} characters; Cloudflare allows ${MAX_LINE}`);
  checkOrder(rules);
  return `${lines.join('\n')}\n`;
}

/** The rules in a `_headers` file, in order. Throws on a line Cloudflare would not read as intended. */
export function parseHeadersFile(text) {
  const rules = [];
  let current;
  text.split(/\r?\n/).forEach((line, index) => {
    const content = line.trim();
    if (content === '' || content.startsWith('#')) return;
    if (line.length > MAX_LINE) throw new Error(`_headers line ${index + 1}: ${line.length} characters; Cloudflare skips a line over ${MAX_LINE}`);
    if (!/^\s/.test(line)) {
      if (!content.startsWith('/')) throw new Error(`_headers line ${index + 1}: a rule's path starts with /: ${content}`);
      current = { path: content, detach: [], headers: [] };
      rules.push(current);
      return;
    }
    if (current === undefined) throw new Error(`_headers line ${index + 1}: a header before any path`);
    // Cloudflare reads a removal only as "! " and the name: "!Name" is not one.
    const detach = /^! ([A-Za-z0-9-]+)$/.exec(content);
    if (detach) {
      current.detach.push(detach[1]);
      return;
    }
    const header = /^([A-Za-z0-9-]+):\s*(\S.*)$/.exec(content);
    if (!header) throw new Error(`_headers line ${index + 1}: unreadable: ${content}`);
    current.headers.push([header[1], header[2]]);
  });
  checkOrder(rules);
  return rules;
}

function matches(rulePath, pathname) {
  const pattern = rulePath
    .split(/(\*|:[A-Za-z_]\w*)/)
    .map(part => {
      if (part === '*') return '.*';
      if (/^:[A-Za-z_]\w*$/.test(part)) return '[^/]+';
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');
  return new RegExp(`^${pattern}$`).test(pathname);
}

/** The headers a request for `pathname` is served with, keyed by the name as first written. */
export function headersForPath(rules, pathname) {
  const served = new Map();
  for (const rule of rules) {
    if (!matches(rule.path, pathname)) continue;
    for (const name of rule.detach) served.delete(name.toLowerCase());
    for (const [name, value] of rule.headers) {
      const earlier = served.get(name.toLowerCase());
      served.set(name.toLowerCase(), earlier ? { name: earlier.name, value: `${earlier.value}, ${value}` } : { name, value });
    }
  }
  return Object.fromEntries([...served.values()].map(({ name, value }) => [name, value]));
}
