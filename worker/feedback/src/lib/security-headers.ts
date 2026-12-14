/*
 * The site's security headers, in one place. The build writes them into dist/_headers, which
 * Cloudflare's static hosting serves (vite.config.ts), and the feedback Worker applies the same
 * values in code (withRouteSecurityHeaders below). Change them here and nowhere else.
 *
 * The site-wide policy allows only what the built site loads: its own module script, stylesheet,
 * fonts and images, the SVG data URIs the stylesheet carries, and the contact Worker the form
 * sends to. Links to other sites are navigations, which a CSP does not govern.
 * No X-Robots-Tag here: Cloudflare adds noindex to preview deployments itself, and a line here
 * would follow the site to production.
 *
 * Strict-Transport-Security tells a browser that has seen the site over HTTPS to use HTTPS for it
 * from then on, so a later visit typed as http:// cannot be served in the clear. It is set here
 * rather than in Cloudflare because the zone's HSTS setting covers every miden.xyz hostname, not
 * only this one; for the same reason it has no includeSubDomains and no preload. Browsers ignore
 * it on a plain-HTTP response, so a first visit still needs the redirect to HTTPS, which is a
 * Redirect Rule on the zone for this hostname. The max-age starts at one day so a mistake expires
 * quickly; raise it to a year (31536000) once the site has served it, and the redirect, without
 * trouble.
 */
export const SITE_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://contact.miden.xyz; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";

// /feedback is the contact form's old address and now opens the same form (src/help-center/publicRoute.ts),
// so it may also send to the contact Worker. Its other allowances are unchanged.
export const FEEDBACK_CSP = "default-src 'none'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com https://contact.miden.xyz; frame-src https://challenges.cloudflare.com; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";

// The contact form's policy: the site-wide one plus Turnstile's script and frame.
export const CONTACT_CSP = "default-src 'none'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://contact.miden.xyz; frame-src https://challenges.cloudflare.com; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'";

/** Every response's security headers, before a page's own policy replaces the CSP. */
export const SITE_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': SITE_CSP,
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=86400'
};

/** The pages that draw a Turnstile widget, each with the policy it gets in place of SITE_CSP. */
const ROUTE_CSP: ReadonlyMap<string, string> = new Map([
  ['/contact', CONTACT_CSP],
  ['/feedback', FEEDBACK_CSP]
]);

/** The policy a page gets in place of SITE_CSP. Only the two pages that draw a Turnstile widget have one. */
export function routeCsp(pathname: string): string | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return ROUTE_CSP.get(path);
}

/**
 * The rules for dist/_headers, in order: the site's headers on every path, then each Turnstile
 * page's own policy. Cloudflare joins a header that two matching rules set, and the browser
 * enforces both policies, so each page first removes the site-wide one. Paths match exactly, and
 * Cloudflare answers /contact with a redirect to /contact/, so both spellings get the rule.
 * The shape is HeaderRule in scripts/lib/cloudflare-headers.d.mts.
 */
export function staticHeaderRules(): Array<{ path: string; detach: string[]; headers: Array<[string, string]> }> {
  const pages = [...ROUTE_CSP].flatMap(([page, csp]) =>
    [page, `${page}/`].map(path => ({
      path,
      detach: ['Content-Security-Policy'],
      headers: [['Content-Security-Policy', csp] as [string, string]]
    }))
  );
  return [{ path: '/*', detach: [], headers: Object.entries(SITE_HEADERS) }, ...pages];
}

export function withRouteSecurityHeaders(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  const csp = routeCsp(new URL(request.url).pathname);
  if (csp) headers.set('content-security-policy', csp);
  for (const [name, value] of Object.entries(SITE_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
