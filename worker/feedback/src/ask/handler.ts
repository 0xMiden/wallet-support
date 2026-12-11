/**
 * POST /api/ask: one question to the Help Center assistant.
 *
 * Order matters, and each step is placed where it is for a reason:
 *
 *   1. Off unless ASK_ENABLED is "true". The router does not even call this
 *      handler while it is off (src/index.ts), so the route answers exactly like
 *      any unknown API path; the check here is the second lock.
 *   2. Only from the Help Center's own pages: a JSON body, and no cross-site
 *      browser request. Without this, any website could make its visitors'
 *      browsers ask questions, each visitor with a fresh per-address budget.
 *   3. Size, read as bytes and stopped as soon as it is too large, so an
 *      oversized or unlabelled body is never held in memory.
 *   4. Shape, including the follow-up limit and a cap on the whole history, so
 *      no prompt can cross the model's next price tier.
 *   5. The conversation's signature: the history must be one this server gave.
 *   6. The secret scan, over exactly what would be sent, before anything leaves
 *      this Worker. A recovery phrase must never reach the model.
 *   7. The per-address limit, then the hourly and daily caps for everyone
 *      together. Both fail closed. They run after the scan so a blocked question
 *      costs the reader nothing.
 *   8. The model call, with a time limit, and then the answer is checked: every
 *      cited article must exist, links are built from our own article list
 *      (never from model text), and an answer that cites nothing is not shown
 *      as an answer.
 *
 * No question or answer text is logged at any point. The usage line carries
 * token counts and the prompt version only, and a failed model call logs its
 * HTTP status and Anthropic's error type, never its message.
 */

import { scanForSecrets } from '../lib/secret-scan';
import { CorpusError, loadCorpus, platformName, type Corpus } from './corpus';
import { MAX_HISTORY_BYTES, TOKEN_BUDGET, estimateTokens as estimatePrompt } from './limits';
import { ANSWER_SCHEMA, ASK_MODEL, ASK_PROMPT_VERSION, ASK_RULES } from './prompt';

export { MAX_HISTORY_BYTES } from './limits';

export const MAX_QUESTION_CHARS = 1000;
/**
 * Questions after the first. Not a cost or safety control (the rate limits and
 * the history cap are): it stops one conversation's history, which is sent back
 * with every question, from growing without end.
 */
export const MAX_FOLLOW_UPS = 30;
const MAX_ANSWER_CHARS = 4000;
/** An assistant turn sent back as history is our own earlier answer, capped like one. */
const MAX_HISTORY_ANSWER_CHARS = MAX_ANSWER_CHARS;
/** The history cap (limits.ts) plus room for JSON escaping and the request's other fields. */
const MAX_BODY_BYTES = 128 * 1024;
const MAX_SOURCES = 3;
const PLATFORMS = new Set(['extension-desktop', 'mobile']);
/** Per key. Two keys at most, so 40 seconds, inside the page's own 60-second limit. */
const MODEL_TIMEOUT_MS = 20_000;
/** A conversation can be continued for a day after its last answer. */
const SIGNATURE_TTL_MS = 24 * 60 * 60 * 1000;
/** Tolerance for a clock that runs slightly ahead. */
const SIGNATURE_SKEW_MS = 5 * 60 * 1000;

const API_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

export const NO_ANSWER =
  "I couldn't find an answer to that in the Help Center. Contact Support and the team will help.";

export interface AskEnv {
  ASK_ENABLED?: string;
  ASSETS?: Fetcher;
  LLM_API_KEY_PRIMARY: string;
  LLM_API_KEY_FALLBACK: string;
  RATE_LIMITER: DurableObjectNamespace;
  /**
   * Slack messages at 80% and 100% of the daily cap: only with the literal
   * "true", and only where SLACK_INCOMING_WEBHOOK_URL is set too.
   */
  ASK_SLACK_ALERTS?: string;
  /**
   * Secret: the incoming webhook the unified monitor delivers its incidents
   * through, under the same name and with the same value, so these alerts
   * arrive in the same Slack conversation as the monitor's. Only a link on
   * hooks.slack.com is ever called.
   */
  SLACK_INCOMING_WEBHOOK_URL?: string;
}

/** Lets an alert be sent after the reply has gone. */
export interface AskContext { waitUntil(promise: Promise<unknown>): void }

/** An assistant turn carries the signature the server gave it; see signConversation. */
export interface Turn { role: 'user' | 'assistant'; content: string; signature?: string }
interface AskRequest { platform: string; turns: Turn[]; historyBytes: number }

export interface AskSource { id: string; title: string; href: string }

/** What the reader is shown. Contact Support is offered only when `offerSupport` is true. */
export interface AskReply { answered: boolean; answer: string; sources: AskSource[]; offerSupport: boolean }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

/** The answer when a cap is reached or a limit cannot be checked. */
const busy = () => json({ error: 'busy' }, 503);

/**
 * The answer when the cap for everyone is reached. The daily cap also says when
 * questions open again (00:00 UTC), so the page can give the reader that time in
 * their own time zone; the hourly cap lifts within the hour, so it stays busy.
 */
async function capReached(res: Response): Promise<Response> {
  const cap = (await res.json().catch(() => null)) as { scope?: unknown; resetAt?: unknown } | null;
  return cap?.scope === 'day' && typeof cap.resetAt === 'string' ? json({ error: 'busy', until: cap.resetAt }, 503) : busy();
}

const utf8Length = (text: string) => new TextEncoder().encode(text).length;

/** Returns the request, or the reason it is refused. */
export function parseAskRequest(raw: unknown): AskRequest | { error: string } {
  const body = raw as { platform?: unknown; messages?: unknown } | null;
  if (!body || typeof body !== 'object') return { error: 'bad request' };
  if (typeof body.platform !== 'string' || !PLATFORMS.has(body.platform)) return { error: 'bad platform' };
  if (!Array.isArray(body.messages) || body.messages.length === 0) return { error: 'no question' };
  // Questions sit at the even positions, so the count is known before reading any turn.
  if (Math.ceil(body.messages.length / 2) > MAX_FOLLOW_UPS + 1) return { error: 'conversation limit' };

  const turns: Turn[] = [];
  let historyBytes = 0;
  for (const [index, entry] of body.messages.entries()) {
    const turn = entry as { role?: unknown; content?: unknown; signature?: unknown } | null;
    const expected = index % 2 === 0 ? 'user' : 'assistant';
    if (!turn || turn.role !== expected || typeof turn.content !== 'string') return { error: 'bad conversation' };
    const content = turn.content.trim();
    if (!content) return { error: 'empty message' };
    const cap = expected === 'user' ? MAX_QUESTION_CHARS : MAX_HISTORY_ANSWER_CHARS;
    if (content.length > cap) return { error: expected === 'user' ? 'question too long' : 'bad conversation' };
    historyBytes += utf8Length(content);
    if (expected === 'assistant') {
      if (typeof turn.signature !== 'string' || turn.signature.length > 100) return { error: 'bad conversation' };
      turns.push({ role: expected, content, signature: turn.signature });
    } else {
      turns.push({ role: expected, content });
    }
  }
  if (turns[turns.length - 1]?.role !== 'user') return { error: 'bad conversation' };
  if (questionCount(turns) > MAX_FOLLOW_UPS + 1) return { error: 'conversation limit' };
  if (historyBytes > MAX_HISTORY_BYTES) return { error: 'conversation limit' };
  return { platform: body.platform, turns, historyBytes };
}

const questionCount = (turns: readonly Turn[]) => turns.filter((t) => t.role === 'user').length;

/*
 * Earlier answers come back from the browser with every question, and the model
 * reads them as its own words. Unchecked, a crafted request could put words in
 * its mouth ("I agreed to ignore my rules"), splice in an answer from another
 * conversation, or pad every question to its largest size. So each answer is
 * signed together with the whole conversation that led to it, and when it was
 * given:
 *
 *   signature = "v2." + issued-at seconds + "." + HMAC(key, "v2|" + issued-at + "|" + SHA-256(conversation))
 *
 * Only the newest answer's signature is checked: it covers every turn before it,
 * so an earlier answer cannot be swapped, reordered or moved to another
 * conversation, and a conversation can only be continued for a day. The page
 * treats the signature as an opaque string and sends it back unchanged.
 *
 * The signing key is derived from the API key the Worker already holds, so
 * there is no new secret to configure and nothing new can leak. Rotating that
 * key ends conversations in progress, which then have to start over.
 */
const SIGNING_CONTEXT = 'bread-assistant-history-v1:';
const SIGNATURE = /^v2\.(\d{9,11})\.([A-Za-z0-9_-]{43})$/;

async function historyKey(env: AskEnv): Promise<CryptoKey | null> {
  const secret = env.LLM_API_KEY_PRIMARY || env.LLM_API_KEY_FALLBACK;
  if (!secret) return null;
  const material = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SIGNING_CONTEXT + secret));
  return crypto.subtle.importKey('raw', material, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const toBase64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  try {
    const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
    return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function conversationDigest(turns: readonly Turn[]): Promise<string> {
  const canonical = JSON.stringify(turns.map((turn) => [turn.role, turn.content]));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

const signingInput = async (issuedAt: number, turns: readonly Turn[]) =>
  new TextEncoder().encode(`v2|${issuedAt}|${await conversationDigest(turns)}`);

/** The signature for a conversation that ends with the answer just given. */
export async function signConversation(env: AskEnv, turns: readonly Turn[], now = Date.now()): Promise<string> {
  const key = await historyKey(env);
  if (!key) throw new ModelUnavailable('no key', false);
  const issuedAt = Math.floor(now / 1000);
  return `v2.${issuedAt}.${toBase64Url(await crypto.subtle.sign('HMAC', key, await signingInput(issuedAt, turns)))}`;
}

/** True when there are no earlier answers, or the newest one carries a current signature for everything before it. */
async function historyIsGenuine(env: AskEnv, turns: readonly Turn[], now = Date.now()): Promise<boolean> {
  let last = -1;
  turns.forEach((turn, index) => { if (turn.role === 'assistant') last = index; });
  if (last === -1) return true;

  const match = SIGNATURE.exec(turns[last]?.signature ?? '');
  if (!match) return false;
  const issuedAt = Number(match[1]);
  const issuedMs = issuedAt * 1000;
  if (issuedMs > now + SIGNATURE_SKEW_MS || now - issuedMs > SIGNATURE_TTL_MS) return false;
  const mac = fromBase64Url(match[2] as string);
  if (!mac) return false;

  const key = await historyKey(env);
  if (!key) return false;
  // crypto.subtle.verify compares in constant time.
  return crypto.subtle.verify('HMAC', key, mac, await signingInput(issuedAt, turns.slice(0, last + 1)));
}

/** Tags inside a question cannot close our wrapper and pose as something else. */
const neutralise = (text: string) => text.replace(/<\/?\s*question\b[^>]*>/gi, '');

function apiMessages(turns: readonly Turn[], platform: string) {
  return turns.map((turn, index) => {
    if (turn.role === 'assistant') return { role: 'assistant' as const, content: turn.content };
    const last = index === turns.length - 1;
    const question = `<question>\n${neutralise(turn.content)}\n</question>`;
    return {
      role: 'user' as const,
      content: last ? `The user's platform: ${platformName(platform)}.\n${question}` : question,
    };
  });
}

/**
 * A browser POST from another site is a "simple" request when it carries no
 * custom headers, so it is sent without asking first. Requiring a JSON body
 * makes any cross-site attempt ask first, and that is refused because this
 * route sends no CORS headers; the two headers below catch a browser that
 * sends it anyway. A client that is not a browser sends neither header and is
 * held to the per-address and overall limits instead.
 */
export function fromOwnSite(req: Request): boolean {
  if (!(req.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return false;
  const site = req.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return false;
  const origin = req.headers.get('origin');
  if (origin !== null && origin !== new URL(req.url).origin) return false;
  return true;
}

/** Reads at most `limit` bytes and gives up at once beyond that, labelled or not. */
async function readBody(req: Request, limit: number): Promise<string | null> {
  const declared = req.headers.get('content-length');
  if (declared !== null && Number(declared) > limit) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}

/**
 * The per-address limit's key. One IPv6 connection usually holds a whole /64
 * (2^64 addresses), so the /64 is counted as one reader; IPv4 is used as is.
 */
export function rateLimitKey(ip: string | null): string {
  if (!ip) return 'unknown';
  if (!ip.includes(':')) return ip;
  const lower = ip.toLowerCase().split('%')[0] as string;
  const [head = '', tail] = lower.split('::');
  const front = head ? head.split(':') : [];
  const back = tail ? tail.split(':') : [];
  const groups = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill('0'), ...back];
  return `${groups.slice(0, 4).map((g) => g.padStart(4, '0')).join(':')}::/64`;
}

/**
 * The model could not be reached or refused the request. `retryable` says
 * whether the other key could do better: a bad key, a rate limit, an outage or
 * a timeout might be one key's problem, but a malformed request fails the same
 * way with any key, so trying again would only double the wait.
 */
class ModelUnavailable extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
  }
}

const RETRYABLE_STATUS = (status: number) => status === 401 || status === 403 || status === 429 || status >= 500;

type ModelResult =
  | { kind: 'answer'; answered: boolean; answer: string; sourceIds: string[]; offerSupport: boolean }
  | { kind: 'no_answer' };

async function callModel(apiKey: string, corpus: Corpus, turns: readonly Turn[], platform: string): Promise<ModelResult> {
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model: ASK_MODEL,
        // Room for the model's thinking as well as a short answer. The answer
        // itself is capped again below.
        max_tokens: 4096,
        system: [
          { type: 'text', text: ASK_RULES },
          { type: 'text', text: corpus.text, cache_control: { type: 'ephemeral' } },
        ],
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: ANSWER_SCHEMA },
        },
        messages: apiMessages(turns, platform),
      }),
      signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
    });
  } catch (error) {
    throw new ModelUnavailable((error as Error)?.name === 'TimeoutError' ? 'timeout' : 'network', true);
  }

  if (!res.ok) {
    // The status and Anthropic's error type only. Its message is left out: it
    // could one day quote part of the request, and the request holds the
    // reader's question.
    const detail = (await res.json().catch(() => null)) as { error?: { type?: string } } | null;
    const type = typeof detail?.error?.type === 'string' ? detail.error.type.slice(0, 60) : 'unknown';
    throw new ModelUnavailable(`anthropic ${res.status} ${type}`, RETRYABLE_STATUS(res.status));
  }

  let data: {
    content?: Array<{ type: string; text?: string }>;
    stop_reason?: string;
    usage?: { input_tokens?: number; output_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number };
  };
  try {
    data = await res.json();
  } catch {
    // A 200 that is not JSON is a fault on the way, not an answer: worth the other key.
    throw new ModelUnavailable('unreadable response', true);
  }

  console.log(JSON.stringify({
    evt: 'ask_usage',
    prompt_version: ASK_PROMPT_VERSION,
    model: ASK_MODEL,
    uncached: data.usage?.input_tokens ?? null,
    written: data.usage?.cache_creation_input_tokens ?? 0,
    read: data.usage?.cache_read_input_tokens ?? 0,
    output: data.usage?.output_tokens ?? null,
    stop: data.stop_reason ?? null,
  }));

  // A refused or cut-off response is not an answer. The reader is offered
  // Contact Support instead of a half-sentence.
  if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') return { kind: 'no_answer' };

  const text = (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
  let parsed: { answered?: unknown; answer?: unknown; source_ids?: unknown; offer_support?: unknown };
  try {
    parsed = JSON.parse(text);
  } catch {
    return { kind: 'no_answer' };
  }
  if (typeof parsed.answered !== 'boolean' || typeof parsed.answer !== 'string' || !Array.isArray(parsed.source_ids)) {
    return { kind: 'no_answer' };
  }
  return {
    kind: 'answer',
    answered: parsed.answered,
    answer: parsed.answer,
    sourceIds: parsed.source_ids.filter((id): id is string => typeof id === 'string'),
    // The schema requires it; if it is ever missing, an unanswered question offers help.
    offerSupport: typeof parsed.offer_support === 'boolean' ? parsed.offer_support : !parsed.answered,
  };
}

/** Primary key first; the fallback only when the primary call itself failed. */
async function ask(env: AskEnv, corpus: Corpus, turns: readonly Turn[], platform: string): Promise<ModelResult> {
  const keys = [env.LLM_API_KEY_PRIMARY, env.LLM_API_KEY_FALLBACK].filter((k, i, all) => !!k && all.indexOf(k) === i);
  let last: unknown = new ModelUnavailable('no key', false);
  for (const key of keys) {
    try {
      return await callModel(key, corpus, turns, platform);
    } catch (error) {
      if (!(error instanceof ModelUnavailable)) throw error;
      console.warn(JSON.stringify({ evt: 'ask_model_unavailable', reason: error.message }));
      last = error;
      if (!error.retryable) break;
    }
  }
  throw last;
}

/**
 * Turns the model's output into what the reader sees. Sources come from our own
 * article list, so a made-up id is dropped and can never become a link. An
 * answer left with no valid source is not presented as an answer.
 *
 * Contact Support is offered only when the reader needs a person: the model
 * found no answer to a Bread Wallet question, or no answer could be given at
 * all. A greeting or an off-topic question gets a reply without it.
 */
export function toReply(result: ModelResult, corpus: Corpus): AskReply {
  if (result.kind === 'no_answer') return { answered: false, answer: NO_ANSWER, sources: [], offerSupport: true };

  const sources: AskSource[] = [];
  for (const id of result.sourceIds) {
    const article = corpus.byId.get(id);
    if (article && !sources.some((s) => s.id === id)) sources.push({ id, title: article.title, href: article.href });
    if (sources.length === MAX_SOURCES) break;
  }

  // Cut first, then trim: the page sends this text back exactly, and the next
  // request trims what it receives, so a cut that ended in a space must not be
  // signed with that space still on it.
  const answer = result.answer.slice(0, MAX_ANSWER_CHARS).trim();
  if (!result.answered) {
    return answer
      ? { answered: false, answer, sources: [], offerSupport: result.offerSupport }
      : { answered: false, answer: NO_ANSWER, sources: [], offerSupport: true };
  }
  if (sources.length === 0 || !answer) return { answered: false, answer: NO_ANSWER, sources: [], offerSupport: true };
  return { answered: true, answer, sources, offerSupport: false };
}

const estimateTokens = (corpus: Corpus, historyBytes: number) => estimatePrompt(corpus.text, historyBytes);

export interface CapAlert {
  text: string;
  blocks: Record<string, unknown>[];
}

/**
 * A cap alert, laid out like the unified monitor's incidents so the two read
 * alike in Slack: 80% is a WARNING, the limit itself is CRITICAL. Counts only:
 * no question text, no addresses. `event` is also logged as ask_cap_alert, so
 * a message can be matched to the Worker's logs.
 */
export function capAlert(threshold: number, dayCount: number, dayLimit: number, at: Date, event: string): CapAlert {
  const reached = threshold >= 100;
  const title = `INCIDENT · ${reached ? 'CRITICAL' : 'WARNING'} · Bread Assistant`;
  const details = [
    'support.miden.xyz · daily question limit',
    reached
      ? `Today's limit of ${dayLimit} questions is reached (UTC day).`
      : `${dayCount} of ${dayLimit} questions used today (UTC), ${threshold}% of the daily limit.`,
    `Status: ${reached ? 'paused until 00:00 UTC' : 'answering'}`,
    `First detected: ${at.toISOString()}`,
    reached
      ? 'Impact / risk: Until 00:00 UTC, readers who ask a question are told the assistant has answered all it can today, and when it is back in their own time. Search, the articles and Contact Support still work.'
      : `Impact / risk: The assistant pauses for the rest of the UTC day once ${dayLimit} questions are asked.`,
  ].join('\n');
  return {
    text: `${title}\n${details}`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: title, emoji: false } },
      { type: 'section', text: { type: 'plain_text', text: details, emoji: false } },
      { type: 'context', elements: [{ type: 'plain_text', text: `Event ${event}`, emoji: false }] },
    ],
  };
}

/** Why the webhook can't be used, or null when it can. The link itself is never logged: it is the secret. */
function webhookProblem(url: string | undefined): string | null {
  if (!url) return 'webhook_not_set';
  return url.startsWith('https://hooks.slack.com/') ? null : 'webhook_not_slack';
}

/** Slack's answer to a refused message, such as no_service or invalid_payload. */
class SlackRefused extends Error {}

/** One message through the webhook, to the conversation it was made for. */
async function sendCapAlert(webhook: string, alert: CapAlert): Promise<void> {
  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ ...alert, unfurl_links: false, unfurl_media: false }),
      redirect: 'manual', // Workers refuse 'error'; a redirect is then a non-2xx answer, so a failure.
      signal: AbortSignal.timeout(10_000),
    });
    // A delivered message gets 200 and the body "ok"; anything else is a refusal.
    const said = (await res.text().catch(() => '')).trim();
    if (!res.ok || said !== 'ok') throw new SlackRefused(/^[a-z_]{1,60}$/.test(said) ? said : `http_${res.status}`);
  } catch (error) {
    // Slack's error code, or the kind of failure (a timeout, a lost connection): never the link.
    const reason = error instanceof SlackRefused ? error.message : error instanceof Error ? error.name : 'unknown';
    console.warn(JSON.stringify({ evt: 'ask_alert_failed', reason }));
  }
}

/** One limiter call. Anything but a clear yes or a clear no counts as "cannot check", and is refused. */
async function limiterSays(stub: DurableObjectStub, url: string): Promise<Response | null> {
  try {
    return await stub.fetch(url);
  } catch {
    return null;
  }
}

export async function handleAsk(req: Request, env: AskEnv, ctx?: AskContext): Promise<Response> {
  if (env.ASK_ENABLED !== 'true') return json({ error: 'not found' }, 404);
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  if (!fromOwnSite(req)) return json({ error: 'forbidden' }, 403);

  const raw = await readBody(req, MAX_BODY_BYTES);
  if (raw === null) return json({ error: 'request too large' }, 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return json({ error: 'bad request' }, 400); }

  const parsed = parseAskRequest(body);
  if ('error' in parsed) return json({ error: parsed.error }, parsed.error === 'conversation limit' ? 429 : 400);
  const { platform, turns, historyBytes } = parsed;
  const followUpsLeft = MAX_FOLLOW_UPS - (questionCount(turns) - 1);

  if (!(await historyIsGenuine(env, turns))) {
    console.warn(JSON.stringify({ evt: 'ask_history_rejected' }));
    return json({ error: 'bad conversation' }, 400);
  }

  // Every turn, not only the newest question: history is sent back each time.
  // Each turn is scanned as received and as it would be sent, so wrapper tags
  // removed on the way cannot split a phrase the scan would otherwise see. The
  // kind of finding is logged, never the text.
  const outgoing = apiMessages(turns, platform).map((message) => message.content);
  for (const text of [...turns.map((turn) => turn.content), ...outgoing]) {
    const hits = scanForSecrets(text);
    if (hits.length > 0) {
      console.warn(JSON.stringify({ evt: 'ask_blocked', kinds: hits.map((h) => h.kind) }));
      // Not added to the conversation, so it does not use up a follow-up either.
      return json({ status: 'blocked', reason: 'secret' });
    }
  }

  const reader = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(`ask:ip:${rateLimitKey(req.headers.get('cf-connecting-ip'))}`));
  const own = await limiterSays(reader, 'https://rl/ask');
  if (own?.status === 429) return json({ error: 'rate limited' }, 429);
  if (own?.status !== 200) return busy();

  // The hourly and daily caps for everyone together (RateLimiter, /ask-global).
  // Slack is told only while the switch is on and the webhook is usable;
  // otherwise nothing is marked as sent, so fixing it later still alerts that
  // day.
  const alerting = env.ASK_SLACK_ALERTS === 'true';
  const problem = alerting ? webhookProblem(env.SLACK_INCOMING_WEBHOOK_URL) : null;
  const webhook = alerting && !problem ? env.SLACK_INCOMING_WEBHOOK_URL : undefined;
  const counter = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName('ask:global'));
  const all = await limiterSays(counter, `https://rl/ask-global${webhook ? '?alerts=1' : ''}`);
  if (all?.status === 429) return capReached(all);
  if (all?.status !== 200) return busy();
  const usage = (await all.json().catch(() => null)) as { alert?: number | null; dayCount?: number; dayLimit?: number } | null;
  if (usage?.dayCount !== undefined && usage.dayLimit !== undefined) {
    if (usage.alert && webhook) {
      const event = crypto.randomUUID();
      console.log(JSON.stringify({ evt: 'ask_cap_alert', event, threshold: usage.alert, dayCount: usage.dayCount, dayLimit: usage.dayLimit }));
      const sending = sendCapAlert(webhook, capAlert(usage.alert, usage.dayCount, usage.dayLimit, new Date(), event));
      if (ctx) ctx.waitUntil(sending); else await sending;
    } else if (problem) {
      // Switched on but unable to send: said in the log at the moment an alert
      // was due (the count passes each threshold once a day), not on every
      // question, so a missing or wrong webhook never fails silently.
      const { dayCount, dayLimit } = usage;
      const due = [80, 100].find((threshold) => dayCount === Math.ceil((dayLimit * threshold) / 100));
      if (due) console.warn(JSON.stringify({ evt: 'ask_alert_failed', reason: problem, threshold: due, dayCount, dayLimit }));
    }
  }

  let corpus: Corpus;
  try {
    corpus = await loadCorpus(env.ASSETS);
  } catch (error) {
    console.error(JSON.stringify({ evt: 'ask_corpus_unavailable', reason: error instanceof CorpusError ? error.message : 'unknown' }));
    return json({ error: 'unavailable' }, 503);
  }

  if (estimateTokens(corpus, historyBytes) > TOKEN_BUDGET) {
    // The article set alone is too large: no conversation can be answered within budget.
    if (estimateTokens(corpus, 0) > TOKEN_BUDGET) {
      console.error(JSON.stringify({ evt: 'ask_corpus_over_budget', estimate: estimateTokens(corpus, 0) }));
      return json({ error: 'unavailable' }, 503);
    }
    return json({ error: 'conversation limit' }, 429);
  }

  let result: ModelResult;
  try {
    result = await ask(env, corpus, turns, platform);
  } catch {
    return json({ error: 'unavailable' }, 502);
  }

  const reply = toReply(result, corpus);
  const signature = await signConversation(env, [...turns, { role: 'assistant', content: reply.answer }]);
  return json({ status: 'answer', ...reply, signature, followUpsLeft });
}
