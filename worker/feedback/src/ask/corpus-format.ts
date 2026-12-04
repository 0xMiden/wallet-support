/**
 * The format of ask-corpus.json, shared by both sides: the site build writes it
 * (src/help-center/askCorpus.ts) and the Worker reads it (corpus.ts). Nothing in
 * this file needs the Workers runtime, so the site's tests check their own
 * output with this very parser: a field renamed on one side fails a test
 * instead of making every question answer "unavailable" in production.
 */

export const ASK_CORPUS_PATH = '/ask-corpus.json';

export interface CorpusArticle {
  readonly id: string;
  readonly title: string;
  readonly section: string;
  readonly href: string;
  readonly platforms: readonly string[];
  readonly bodies: Readonly<Record<string, string>>;
}

export interface Corpus {
  readonly articles: readonly CorpusArticle[];
  readonly byId: ReadonlyMap<string, CorpusArticle>;
  /** The articles as the model reads them. Identical bytes every call, so the prompt cache holds. */
  readonly text: string;
}

export class CorpusError extends Error {}

const isString = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

function checkArticle(raw: unknown, index: number): CorpusArticle {
  const a = raw as Record<string, unknown> | null;
  if (!a || typeof a !== 'object') throw new CorpusError(`article ${index} is not an object`);
  for (const key of ['id', 'title', 'section', 'href'] as const) {
    if (!isString(a[key])) throw new CorpusError(`article ${index} has no ${key}`);
  }
  // The exact shape the Help Center opens (#category/article), so a link can never leave it.
  if (!/^#[a-z0-9-]+\/[a-z0-9-]+$/.test(a.href as string)) throw new CorpusError(`article ${index} href is not a Help Center address`);
  const platforms = a.platforms;
  if (!Array.isArray(platforms) || platforms.length === 0 || !platforms.every(isString)) {
    throw new CorpusError(`article ${index} has no platforms`);
  }
  const bodies = a.bodies as Record<string, unknown> | null;
  if (!bodies || typeof bodies !== 'object') throw new CorpusError(`article ${index} has no bodies`);
  for (const platform of platforms) {
    if (!isString(bodies[platform])) throw new CorpusError(`article ${index} has no ${platform} body`);
  }
  return a as unknown as CorpusArticle;
}

const PLATFORM_NAMES: Readonly<Record<string, string>> = {
  'extension-desktop': 'Extension',
  mobile: 'Mobile app',
};

export const platformName = (platform: string) => PLATFORM_NAMES[platform] ?? platform;

/** Titles may contain quotation marks, which would otherwise end the attribute early. */
const attribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** One article as the model reads it. A body shared by every platform is written once. */
function renderArticle(article: CorpusArticle): string {
  const bodies = article.platforms.map((p) => article.bodies[p] as string);
  const shared = bodies.every((body) => body === bodies[0]);
  const header =
    `<article id="${attribute(article.id)}" title="${attribute(article.title)}" section="${attribute(article.section)}" ` +
    `platforms="${article.platforms.map(platformName).join(', ')}">`;
  const parts = shared
    ? [`<body platform="all">\n${bodies[0]}\n</body>`]
    : article.platforms.map((p) => `<body platform="${platformName(p)}">\n${article.bodies[p]}\n</body>`);
  return [header, ...parts, '</article>'].join('\n');
}

export function parseCorpus(raw: unknown): Corpus {
  const list = (raw as { articles?: unknown } | null)?.articles;
  if (!Array.isArray(list) || list.length === 0) throw new CorpusError('no articles');
  const articles = list.map(checkArticle);
  const byId = new Map(articles.map((a) => [a.id, a]));
  if (byId.size !== articles.length) throw new CorpusError('two articles share an id');
  return { articles, byId, text: articles.map(renderArticle).join('\n\n') };
}
