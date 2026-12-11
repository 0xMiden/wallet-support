import type { HelpCenterPlatform } from './types';

/**
 * Stands in for AskAssistant.tsx in a build without Bread Assistant
 * (vite.config.ts swaps it in while VITE_ASK_ENABLED is not "true"), so none of
 * the assistant's code or styles are built into the site.
 */
export function AskAssistant(_props: { readonly platform: HelpCenterPlatform }): null {
  return null;
}
