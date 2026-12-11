/**
 * The rate limiter Durable Object, shared by the support Worker (src/index.ts)
 * and the Help Center site Worker (src/site.ts). Kept in a module of its own so
 * the site Worker can export it without loading the rest of the support Worker.
 */

/** Sliding-window limiter, RATE_LIMIT_PER_HOUR per key. */
/**
 * A positive integer from configuration, or the fallback.
 *
 * `Math.max(1, Number(v))` was the old form and it FAILS OPEN. `Number('twenty')`
 * is NaN, `Math.max(1, NaN)` is NaN, and `hits.length >= NaN` is false for every
 * possible hits.length — so a single typo in RATE_LIMIT_PER_HOUR silently
 * disabled the limiter entirely, while the comment beside it claimed it failed
 * tight. That was true of /submit's ingest limiter from the day it was written.
 *
 * Rejected here: NaN, Infinity, fractions, zero, negatives, and anything a
 * string does not fully parse to. Each falls back to the conservative value
 * rather than to "no limit".
 */
export function positiveIntOr(raw: unknown, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) return fallback;
  return n;
}

export class RateLimiter {
  constructor(
    private state: DurableObjectState,
    private env: {
      RATE_LIMIT_PER_HOUR?: string;
      ADMIN_AUTH_PER_WINDOW?: string;
      ASK_RATE_LIMIT_PER_HOUR?: string;
      ASK_GLOBAL_PER_HOUR?: string;
      ASK_GLOBAL_PER_DAY?: string;
    }
  ) {}

  /**
   * Sliding window. The PATH names a policy; the NUMBERS come from env.
   *
   * THE CALLER CANNOT CHOOSE THE LIMIT. An earlier version read `?limit=` and
   * `?windowMs=` from the request URL, which was safe only while every caller —
   * present and future — remembered to build that URL itself. Forwarding a
   * Request into a Durable Object is the natural thing to do, so the first
   * `rl.fetch(req)` would have handed an attacker `?limit=1000`.
   *
   * AN UNKNOWN PATH IS DENIED, not quietly mapped to one of the two. Mapping it
   * to /check would be "the stricter policy" only for as long as /check happens
   * to be the stricter of the two — a claim that a configuration change can
   * falsify without touching this file. Denying is true whatever the numbers
   * are, and a caller that reaches an unknown path is broken and should say so.
   */
  async fetch(req: Request): Promise<Response> {
    const now = Date.now();
    const path = new URL(req.url).pathname;

    let policy: { key: string; windowMs: number; limit: number };
    if (path === '/auth') {
      policy = {
        key: 'hits:auth',
        windowMs: 10 * 60 * 1000,
        // Fallbacks sit BELOW the configured value on purpose: if a var goes
        // missing or is mistyped, an abuse control must fail tight.
        limit: positiveIntOr(this.env.ADMIN_AUTH_PER_WINDOW, 10),
      };
    } else if (path === '/check') {
      policy = {
        key: 'hits',
        windowMs: 3_600_000,
        limit: positiveIntOr(this.env.RATE_LIMIT_PER_HOUR, 5),
      };
    } else if (path === '/ask') {
      // Help Center questions. A conversation is up to 31 of them, so this
      // is looser than /check, and kept apart so asking can never use up the
      // feedback form's budget (or the other way round).
      policy = {
        key: 'hits:ask',
        windowMs: 3_600_000,
        limit: positiveIntOr(this.env.ASK_RATE_LIMIT_PER_HOUR, 20),
      };
    } else if (path === '/ask-global') {
      return this.askGlobal(now, new URL(req.url).searchParams.get('alerts') === '1');
    } else {
      return new Response('unknown rate limit policy', { status: 400 });
    }

    // Counted under a per-policy key. No instance sees both policies today, but
    // that is a property of the callers rather than of this class, and a shared
    // counter would let sign-in attempts consume a reporter's submit budget.
    const hits = ((await this.state.storage.get<number[]>(policy.key)) ?? [])
      .filter((t) => now - t < policy.windowMs);
    if (hits.length >= policy.limit) return new Response('rate limited', { status: 429 });
    hits.push(now);
    await this.state.storage.put(policy.key, hits);
    return new Response('ok');
  }

  /**
   * Help Center questions from everyone together: a cap per UTC hour and per
   * UTC day, on one instance ("ask:global"). Fixed windows, so the whole state
   * is one small record however many questions arrive, and the day resets at
   * 00:00 UTC as the cap alert says.
   *
   * With `alerts`, the first question to reach 80% and 100% of the day's cap is
   * marked, once each per UTC day, and the answer says which; the caller sends
   * the alert. Without it nothing is marked, so turning alerts on later does
   * not find the day already spent (the overdue alerts follow the same rule).
   */
  private async askGlobal(now: number, alerts: boolean): Promise<Response> {
    // Fallbacks sit below the configured values: a missing var must fail tight.
    const hourLimit = positiveIntOr(this.env.ASK_GLOBAL_PER_HOUR, 100);
    const dayLimit = positiveIntOr(this.env.ASK_GLOBAL_PER_DAY, 500);
    const stamp = new Date(now).toISOString();
    const day = stamp.slice(0, 10);
    const hour = stamp.slice(0, 13);

    type Count = { day: string; dayCount: number; hour: string; hourCount: number; alerted: number[] };
    const stored = await this.state.storage.get<Count>('ask:global');
    const count: Count = stored ? { ...stored } : { day, dayCount: 0, hour, hourCount: 0, alerted: [] };
    if (count.day !== day) Object.assign(count, { day, dayCount: 0, alerted: [] });
    if (count.hour !== hour) Object.assign(count, { hour, hourCount: 0 });

    const answer = (status: number, body: Record<string, unknown>) =>
      new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    // The day's cap says when it lifts (the next 00:00 UTC), so a reader can be told in their own time.
    if (count.dayCount >= dayLimit) return answer(429, { scope: 'day', resetAt: new Date(Date.parse(`${day}T00:00:00.000Z`) + 86_400_000).toISOString() });
    if (count.hourCount >= hourLimit) return answer(429, { scope: 'hour' });

    count.dayCount += 1;
    count.hourCount += 1;
    let alert: number | null = null;
    if (alerts) {
      for (const threshold of [80, 100]) {
        if (count.dayCount >= Math.ceil((dayLimit * threshold) / 100) && !count.alerted.includes(threshold)) {
          count.alerted = [...count.alerted, threshold];
          alert = threshold;
        }
      }
    }
    await this.state.storage.put('ask:global', count);
    return answer(200, { dayCount: count.dayCount, dayLimit, hourCount: count.hourCount, hourLimit, alert });
  }
}
