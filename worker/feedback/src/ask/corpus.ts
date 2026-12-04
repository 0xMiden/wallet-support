/**
 * The Help Center articles the Ask assistant answers from.
 *
 * The site build writes them to ask-corpus.json (src/help-center/askCorpus.ts
 * in the site), and this Worker serves that build, so the file is read through
 * the same assets binding as every page. Deploying new articles therefore
 * updates the assistant in the same step: there is no second copy to forget.
 *
 * The shape is checked on load rather than trusted. A malformed file is a build
 * bug, and answering from a half-read article set would be worse than not
 * answering at all, so a bad file makes the assistant unavailable instead.
 */

export { ASK_CORPUS_PATH, CorpusError, parseCorpus, platformName } from './corpus-format';
export type { Corpus, CorpusArticle } from './corpus-format';
import { ASK_CORPUS_PATH, CorpusError, parseCorpus, type Corpus } from './corpus-format';

/**
 * Read once per isolate. The file only changes with a deploy, and a deploy
 * starts new isolates, so the cache can never serve an older article set than
 * the pages beside it. A failed read is not cached: the next question retries.
 */
let cached: Promise<Corpus> | null = null;

export function loadCorpus(assets: Fetcher | undefined): Promise<Corpus> {
  if (!assets) return Promise.reject(new CorpusError('no assets binding'));
  if (!cached) {
    cached = (async () => {
      const res = await assets.fetch(new Request(`https://assets.local${ASK_CORPUS_PATH}`));
      if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) {
        throw new CorpusError(`corpus not served (${res.status})`);
      }
      return parseCorpus(await res.json());
    })();
    cached.catch(() => { cached = null; });
  }
  return cached;
}

/** Tests only: forget the cached article set. */
export function resetCorpusCache(): void {
  cached = null;
}
