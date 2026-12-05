/**
 * Whether this build carries Bread Assistant. Off unless the build sets
 * VITE_ASK_ENABLED=true, and the Worker's ASK_ENABLED keeps the endpoint shut
 * too.
 *
 * Kept in a file of its own, apart from ask.ts, so the pages that only need to
 * know whether the assistant exists (the header search, the shell) do not pull
 * the assistant's code into a build that ships without it. With the flag off,
 * vite.config.ts also swaps AskAssistant.tsx for AskAssistantOff.tsx, so no
 * assistant code, styles or wordlist ship at all; e2e/ask-off.spec.ts checks
 * the built files.
 */
export const ASK_ENABLED = import.meta.env.VITE_ASK_ENABLED === 'true';
