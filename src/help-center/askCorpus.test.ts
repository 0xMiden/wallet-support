import { describe, expect, it } from 'vitest';
import { answerBlocks } from './ask';
import { ASK_CORPUS_FILE, buildAskCorpus } from './askCorpus';
import { findArticle, helpCenterArticles } from './content';
import { parseRoute } from './routing';
import type { HelpCenterRouteLookups } from './routing';
import { scanForSecrets } from '../../worker/feedback/src/lib/secret-scan';
import { ASK_CORPUS_PATH, parseCorpus } from '../../worker/feedback/src/ask/corpus-format';
import { MAX_HISTORY_BYTES, TOKEN_BUDGET, estimateTokens } from '../../worker/feedback/src/ask/limits';

const sources = import.meta.glob<string>('./content/*.md', { query: '?raw', import: 'default', eager: true });

describe('Ask assistant article set', () => {
  const corpus = buildAskCorpus(sources);

  it('holds exactly the published articles, so it cannot answer from a hidden one', () => {
    expect(corpus.articles.map(article => article.id)).toEqual(helpCenterArticles.map(article => article.id));
  });

  it('links each article to the address the Help Center actually opens it at', () => {
    // Checked through the router the page uses, not the helper that made the link.
    const lookups: HelpCenterRouteLookups = {
      hasCategory: categoryId => helpCenterArticles.some(article => article.subcategory === categoryId),
      hasArticle: (categoryId, articleId) => findArticle(helpCenterArticles, categoryId, articleId) !== undefined,
      hasGlossaryEntry: () => false
    };
    for (const article of corpus.articles) {
      const page = helpCenterArticles.find(entry => entry.id === article.id);
      expect(parseRoute(article.href, lookups), article.href).toEqual({ view: 'category', categoryId: page?.subcategory, articleId: article.id });
    }
  });

  it('is read by the Worker exactly as the site writes it', () => {
    // The file goes through JSON, as it does on its way to the Worker.
    const read = parseCorpus(JSON.parse(JSON.stringify(corpus)));
    expect(read.articles.map(article => article.id)).toEqual(corpus.articles.map(article => article.id));
    expect(ASK_CORPUS_PATH).toBe(`/${ASK_CORPUS_FILE}`);
  });

  it('carries only the fields the assistant needs, nothing from the frontmatter', () => {
    for (const article of corpus.articles) {
      expect(Object.keys(article).sort(), article.id).toEqual(['bodies', 'href', 'id', 'platforms', 'section', 'title']);
    }
  });

  it('stays small enough that a full conversation keeps the prompt under the model\'s next price tier', () => {
    // The Worker's own estimate, with the longest history it accepts.
    expect(estimateTokens(parseCorpus(corpus).text, MAX_HISTORY_BYTES)).toBeLessThanOrEqual(TOKEN_BUDGET);
  });

  it('keeps the article text, with no image left in it', () => {
    for (const article of corpus.articles) {
      const page = helpCenterArticles.find(entry => entry.id === article.id);
      expect(article.platforms).toEqual(page?.platforms);
      for (const platform of article.platforms) {
        expect(article.bodies[platform] ?? '', `${article.id} (${platform})`).not.toMatch(/!\[[^\]]*\]\(/);
      }
    }
  });

  it('reduces an image to its description, drops one without, and leaves other brackets alone', () => {
    const one = buildAskCorpus({
      './content/99-sample.md': [
        '---', 'id: sample', 'title: Sample', 'mainCategory: getting-started', 'subcategory: setup-and-basic-use',
        'platforms: [extension-desktop]', '---', '',
        'Before ![The Send button](E01-send.png) after.', '', 'Gone: ![](E02-x.png) here.', '', 'See [the guide](#a/b) and [this].'
      ].join('\n')
    }).articles[0];
    expect(one?.bodies['extension-desktop']).toBe('Before [Illustration: The Send button] after.\n\nGone:  here.\n\nSee [the guide](#a/b) and [this].');
  });

  it('labels an image with a word that ends a run, so the label cannot be a phrase\'s twelfth word', () => {
    // Eleven short words, ten of them on the recovery phrase list, then an
    // image: with a label of 3 to 8 letters this body reads as a 12-word phrase.
    const body = buildAskCorpus({
      './content/99-sample.md': [
        '---', 'id: sample', 'title: Sample', 'mainCategory: getting-started', 'subcategory: setup-and-basic-use',
        'platforms: [extension-desktop]', '---', '',
        'Next check the **Maximum network fee**, then select **Confirm switch** now.', '', '![2](E01-send.png)'
      ].join('\n')
    }).articles[0]?.bodies['extension-desktop'] ?? '';
    expect(body).toContain('[Illustration: 2]');
    expect(scanForSecrets(body)).toEqual([]);
  });
});

describe('the recovery phrase check that guards the Ask box and the feedback form', () => {
  // Readers quote the Help Center back in their questions and reports, so its
  // own text is the fairest sample of ordinary wallet English. A match here is
  // a false positive: a question the reader cannot send, or a report the relay
  // would redact.
  it('passes every published article, paragraph by paragraph and whole', () => {
    const corpus = buildAskCorpus(sources);
    const flagged: string[] = [];
    for (const article of corpus.articles) {
      for (const platform of article.platforms) {
        const body = article.bodies[platform] ?? '';
        for (const text of [body, ...body.split(/\n\s*\n/)]) {
          const hits = scanForSecrets(text);
          if (hits.length) flagged.push(`${article.id} (${platform}): ${hits.map(hit => hit.note).join(', ')}: ${text.slice(0, 80)}`);
        }
      }
    }
    expect(flagged).toEqual([]);
  });
});

describe('Ask answers', () => {
  it('keep markup as plain text and group numbered lines into steps', () => {
    expect(answerBlocks('1. Open the app.\n\n2. Tap <b>Restore</b>.\n')).toEqual([
      { kind: 'steps', start: 1, items: ['Open the app.', 'Tap <b>Restore</b>.'] }
    ]);
  });

  it('split steps the model ran together into one paragraph', () => {
    expect(answerBlocks('Have your phrase ready. 1. Open Bread. 2. Select Recover. 3. Enter the words. Then wait for sync.')).toEqual([
      { kind: 'paragraph', text: 'Have your phrase ready.' },
      { kind: 'steps', start: 1, items: ['Open Bread.', 'Select Recover.', 'Enter the words. Then wait for sync.'] }
    ]);
  });

  it('leave a lone number inside a sentence alone', () => {
    expect(answerBlocks('Wait about 2. Then check again.')).toEqual([
      { kind: 'paragraph', text: 'Wait about 2. Then check again.' }
    ]);
  });
});
