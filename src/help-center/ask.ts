import type { HelpCenterPlatform } from './types';

/**
 * The page side of the Ask assistant. The Worker (worker/feedback/src/ask/)
 * holds every rule that matters: the follow-up limit, the recovery phrase check,
 * the rate limits and which articles exist. The page checks a question for a
 * recovery phrase too, so one never leaves the device, and its numbers only
 * shape the page, so a reader is told about a limit before the server refuses.
 */

export const MAX_FOLLOW_UPS = 30;
export const MAX_QUESTION_CHARS = 1000;

export interface AskSource {
  readonly id: string;
  readonly title: string;
  readonly href: string;
}

export interface AskTurn {
  readonly role: 'user' | 'assistant';
  readonly content: string;
  /** For an earlier answer: the signature the server gave it, without which it is refused. */
  readonly signature?: string;
}

export type AskResult =
  | {
      readonly status: 'answer';
      readonly answered: boolean;
      readonly answer: string;
      readonly sources: readonly AskSource[];
      /** True only when the reader needs a person: Contact Support is shown then and only then. */
      readonly offerSupport: boolean;
      /** Sent back with this answer on the next question, so the server knows it gave it. Opaque to the page. */
      readonly signature: string;
      /** Follow-up questions the server will still take after this answer. */
      readonly followUpsLeft: number | null;
    }
  | { readonly status: 'blocked' };

/**
 * Why a question got no answer. Each maps to one notice on the page:
 *   limit             the conversation is full (follow-ups or history size)
 *   rate-limited      too many questions from this reader this hour
 *   busy              the hourly limit for everyone is reached, or a limit could not be checked
 *   done-for-today    the daily limit for everyone is reached; `until` is when it lifts
 *   ended             the server no longer accepts this conversation's history
 *   invalid           this question could not be sent as it is
 *   unavailable       anything else: offline, timed out, or the service is down
 */
export type AskErrorKind = 'limit' | 'rate-limited' | 'busy' | 'done-for-today' | 'ended' | 'invalid' | 'unavailable';

export class AskError extends Error {
  constructor(readonly kind: AskErrorKind, readonly until?: Date) {
    super(kind);
  }
}

const DAY_MS = 86_400_000;

/** The daily limit lifts at the next 00:00 UTC: a time outside the coming day is not believed. */
function liftsAt(until: unknown): Date | null {
  if (typeof until !== 'string') return null;
  const time = Date.parse(until);
  const ahead = time - Date.now();
  return ahead > 0 && ahead <= DAY_MS ? new Date(time) : null;
}

/** The Worker gives up after 20 seconds a key, two keys at most; the page waits a little longer. */
export const ASK_TIMEOUT_MS = 60_000;

/** A source link must stay inside the Help Center: a bare `#category/article` route, nothing else. */
const isHelpCenterHref = (href: unknown): href is string => typeof href === 'string' && /^#[a-z0-9-]+\/[a-z0-9-]+$/.test(href);

export async function askQuestion(
  platform: HelpCenterPlatform,
  messages: readonly AskTurn[],
  signal?: AbortSignal
): Promise<AskResult> {
  // One controller for both reasons to stop: the chat ended (signal) or no answer in time.
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, ASK_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ platform, messages }),
      signal: controller.signal
    });
  } catch (error) {
    // An abort the page asked for (the chat ended) is passed on as is, so the caller can ignore it.
    if (signal?.aborted) throw error;
    throw new AskError('unavailable');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }

  const payload = await response.json().catch(() => null) as {
    status?: string; error?: string; answered?: unknown; answer?: unknown; sources?: unknown;
    offerSupport?: unknown; signature?: unknown; followUpsLeft?: unknown; until?: unknown;
  } | null;

  if (response.status === 429) throw new AskError(payload?.error === 'conversation limit' ? 'limit' : 'rate-limited');
  if (response.status === 503 && payload?.error === 'busy') {
    const until = liftsAt(payload.until);
    throw until ? new AskError('done-for-today', until) : new AskError('busy');
  }
  if (response.status === 400 && payload?.error === 'bad conversation') throw new AskError('ended');
  if (response.status === 400 || response.status === 413) throw new AskError('invalid');
  if (!response.ok || !payload) throw new AskError('unavailable');

  if (payload.status === 'blocked') return { status: 'blocked' };
  if (payload.status !== 'answer' || typeof payload.answered !== 'boolean' || typeof payload.answer !== 'string' || !Array.isArray(payload.sources) || typeof payload.signature !== 'string') {
    throw new AskError('unavailable');
  }
  const sources = (payload.sources as Array<Partial<AskSource>>)
    .filter(source => typeof source?.id === 'string' && typeof source.title === 'string' && isHelpCenterHref(source.href))
    .map(source => ({ id: source.id as string, title: source.title as string, href: source.href as string }));
  return {
    status: 'answer',
    answered: payload.answered,
    answer: payload.answer,
    sources,
    offerSupport: payload.offerSupport === true,
    signature: payload.signature,
    followUpsLeft: typeof payload.followUpsLeft === 'number' ? payload.followUpsLeft : null
  };
}

export type AnswerBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'steps'; readonly start: number; readonly items: readonly string[] };

const STEP = /^(\d{1,2})\.\s+(.*)$/;

/**
 * Where a line runs numbered steps together ("… ready. 1. Open Bread. 2. Select
 * …"), the offsets at which each step starts. Only a run counting up from 1 is
 * split, so a stray "2. " inside a sentence is left alone.
 */
function inlineStepStarts(line: string): number[] {
  const starts: number[] = [];
  let expected = 1;
  for (const match of line.matchAll(/(^|\s)(\d{1,2})\.\s/g)) {
    if (Number(match[2]) !== expected) continue;
    starts.push((match.index ?? 0) + match[1].length);
    expected += 1;
  }
  return starts.length >= 2 ? starts : [];
}

function splitLine(line: string): string[] {
  const starts = inlineStepStarts(line);
  if (starts.length === 0) return [line];
  const parts = [line.slice(0, starts[0])];
  starts.forEach((start, index) => parts.push(line.slice(start, starts[index + 1])));
  return parts.map(part => part.trim()).filter(Boolean);
}

/**
 * Plain text in, paragraphs and numbered steps out. The answer is never treated
 * as HTML or Markdown; the only structure read from it is a line that starts
 * with a step number, so steps render as a list even when the model writes them
 * as one paragraph.
 */
export function answerBlocks(answer: string): readonly AnswerBlock[] {
  const lines = answer.split(/\n+/).map(line => line.trim()).filter(Boolean).flatMap(splitLine);
  const blocks: AnswerBlock[] = [];
  for (const line of lines) {
    const step = STEP.exec(line);
    const last = blocks[blocks.length - 1];
    if (!step) blocks.push({ kind: 'paragraph', text: line });
    else if (last?.kind === 'steps') blocks[blocks.length - 1] = { ...last, items: [...last.items, step[2]] };
    else blocks.push({ kind: 'steps', start: Number(step[1]), items: [step[2]] });
  }
  return blocks;
}
