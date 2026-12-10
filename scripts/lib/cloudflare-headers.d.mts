/** One rule of a `_headers` file: a path, the headers it removes, then the headers it sets. */
export interface HeaderRule {
  path: string;
  detach: string[];
  headers: Array<[name: string, value: string]>;
}

export const MAX_RULES: number;
export const MAX_LINE: number;

export function renderHeadersFile(rules: readonly HeaderRule[], comment?: readonly string[]): string;
export function parseHeadersFile(text: string): HeaderRule[];
export function headersForPath(rules: readonly HeaderRule[], pathname: string): Record<string, string>;
