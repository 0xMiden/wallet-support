/**
 * The prompt budget, shared by the Worker (handler.ts) and the site's tests
 * (src/help-center/askCorpus.test.ts), which check that the article set leaves
 * room for a full conversation. No Workers runtime types here, so both can read it.
 */

/**
 * Every question and earlier answer together, in UTF-8 bytes. Counted in bytes so
 * text in any script is held to the same budget: with the article set (about
 * 40k tokens) this keeps the whole prompt under 100k tokens, where Claude Haiku
 * 5.5's price rises fivefold. A conversation that reaches it ends with the same
 * notice as the follow-up limit.
 */
export const MAX_HISTORY_BYTES = 96 * 1024;

/** Prompt estimate, in tokens, that must never be crossed. */
export const TOKEN_BUDGET = 95_000;

/** Rules, the per-question wrapper and the answer itself, on top of articles and history. */
export const TOKEN_OVERHEAD = 6_000;

/** A rough upper bound: English runs about 4 characters a token, other scripts closer to 1-3 bytes. */
export const estimateTokens = (articlesText: string, historyBytes: number) =>
  Math.ceil(articlesText.length / 3) + Math.ceil(historyBytes / 3) + TOKEN_OVERHEAD;
