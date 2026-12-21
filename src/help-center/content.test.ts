import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import claudeGuide from '../../CLAUDE.md?raw';
import extensionSource from '../../content-source/extension.md?raw';
import mobileSource from '../../content-source/mobile.md?raw';
import faqSource from '../../tasks/faq/bread-faq-content.md?raw';

import { helpCenterMainCategories } from './categories';
import {
  articleExcerpt,
  articlesFor,
  articlesInSubcategory,
  findArticle,
  coverageReport,
  coverageWarnings,
  helpCenterAllArticles,
  helpCenterArticleImages,
  SCREENSHOT_SIZES,
  helpCenterArticles,
  loadArticles,
  parseArticle,
  registerImages,
  subcategoryNeedsPlatformChoice,
  validationErrors
} from './content';
import { createHelpCenterNavigation } from './navigation';
import type { HelpCenterArticle, HelpCenterPlatform } from './types';

const SHARED = `---
id: what-is-guardian
title: What is Guardian?
mainCategory: guardian
subcategory: guardian-protection
platforms: [extension-desktop, mobile]
---

Guardian is a recovery and backup layer.
`;

const VARIANT = `---
id: how-to-install
title: How to install Bread Wallet
mainCategory: getting-started
subcategory: setup-and-basic-use
platforms: [extension-desktop, mobile]
---

<!-- platform: extension-desktop -->

Click "Add to Chrome".

<!-- platform: mobile -->

Tap "Get" in the App Store.
`;

describe('parsing an article', () => {
  it('gives every declared platform the shared body when there are no markers', () => {
    const article = parseArticle(SHARED, 'shared.md');
    expect(article.id).toBe('what-is-guardian');
    expect(article.platforms).toEqual(['extension-desktop', 'mobile']);
    expect(article.bodies['extension-desktop']).toBe('Guardian is a recovery and backup layer.');
    expect(article.bodies['extension-desktop']).toBe(article.bodies.mobile);
  });

  it('keeps each platform body separate when markers are present', () => {
    const article = parseArticle(VARIANT, 'variant.md');
    expect(article.bodies['extension-desktop']).toBe('Click "Add to Chrome".');
    expect(article.bodies.mobile).toBe('Tap "Get" in the App Store.');
  });

  it('leaves an article published when it says nothing about being hidden', () => {
    expect(parseArticle(SHARED, 'shared.md').hidden).toBeUndefined();
  });

  it('reads a hidden article and the reason it is held back', () => {
    const article = parseArticle(
      SHARED.replace(
        'platforms: [extension-desktop, mobile]',
        'platforms: [extension-desktop, mobile]\nhidden: true\nhiddenReason: The flow is not in the wallet UI.'
      ),
      'hidden.md'
    );
    expect(article.hidden).toBe(true);
    expect(article.hiddenReason).toBe('The flow is not in the wallet UI.');
  });

  it('refuses to hide an article without saying why', () => {
    expect(() =>
      parseArticle(
        SHARED.replace('platforms: [extension-desktop, mobile]', 'platforms: [extension-desktop, mobile]\nhidden: true'),
        'unexplained.md'
      )
    ).toThrow(/is hidden but gives no "hiddenReason"/);
  });

  it('refuses a hidden flag that is not true or false', () => {
    expect(() =>
      parseArticle(
        SHARED.replace('platforms: [extension-desktop, mobile]', 'platforms: [extension-desktop, mobile]\nhidden: yes'),
        'bad-flag.md'
      )
    ).toThrow(/"hidden" must be true or false/);
  });

  it('refuses an article with no frontmatter', () => {
    expect(() => parseArticle('Just a body.', 'bare.md')).toThrow(/missing a frontmatter block/);
  });

  it('refuses an article missing a required field', () => {
    const missing = SHARED.replace('title: What is Guardian?\n', '');
    expect(() => parseArticle(missing, 'missing.md')).toThrow(/missing "title"/);
  });

  it('refuses an unknown platform', () => {
    const bad = SHARED.replace('[extension-desktop, mobile]', '[extension-desktop, tablet]');
    expect(() => parseArticle(bad, 'bad.md')).toThrow(/unknown platform "tablet"/);
  });

  it('refuses a declared platform with no body', () => {
    const empty = VARIANT.replace('Tap "Get" in the App Store.\n', '');
    expect(() => parseArticle(empty, 'empty.md')).toThrow(/no body for it/);
  });

  it('refuses a section for a platform it does not declare', () => {
    const undeclared = VARIANT.replace('[extension-desktop, mobile]', '[extension-desktop]');
    expect(() => parseArticle(undeclared, 'undeclared.md')).toThrow(/does not declare that platform/);
  });

  it('refuses body text before the first platform marker', () => {
    const stray = VARIANT.replace('---\n\n<!--', '---\n\nStray text.\n\n<!--');
    expect(() => parseArticle(stray, 'stray.md')).toThrow(/body text before its first platform marker/);
  });

  it('loads articles in numeric filename order when the prefix reaches three digits', () => {
    const articles = loadArticles({ './content/100-shared.md': SHARED, './content/99-variant.md': VARIANT });
    expect(articles.map(article => article.id)).toEqual(['how-to-install', 'what-is-guardian']);
  });
});

describe('validating articles against the hierarchy', () => {
  const base = parseArticle(SHARED, 'base.md');

  it('accepts an article whose subcategory exists under the right main category', () => {
    expect(validationErrors([base])).toEqual([]);
  });

  it('rejects a subcategory that does not exist — the Oxford-comma class of mistake', () => {
    const wrong: HelpCenterArticle = { ...base, subcategory: 'sending-receiving-and-claiming-typo' };
    expect(validationErrors([wrong])[0]).toMatch(/does not exist/);
  });

  it('rejects an article filed under the wrong main category', () => {
    const wrong: HelpCenterArticle = { ...base, mainCategory: 'privacy' };
    expect(validationErrors([wrong])[0]).toMatch(/belongs to "guardian", not "privacy"/);
  });

  it('rejects duplicate ids and duplicate titles', () => {
    const errors = validationErrors([base, base]);
    expect(errors.some(error => /Duplicate article id/.test(error))).toBe(true);
    expect(errors.some(error => /Duplicate article title/.test(error))).toBe(true);
  });

  it('reports no errors for the shipped article set', () => {
    expect(validationErrors(helpCenterAllArticles)).toEqual([]);
  });
});

describe('coverage', () => {
  it('reports one row per subcategory per platform', () => {
    const subcategories = helpCenterMainCategories.reduce(
      (total, mainCategory) => total + mainCategory.subcategories.length,
      0
    );
    expect(coverageReport(helpCenterArticles)).toHaveLength(subcategories * 2);
  });

  it('warns about an empty subcategory instead of failing', () => {
    const rows = coverageReport([]);
    expect(coverageWarnings(rows)).toHaveLength(rows.length);
    expect(coverageWarnings(rows)[0]).toMatch(/^No articles for /);
  });

  it('counts only articles that declare the platform', () => {
    const extensionOnly: HelpCenterArticle = {
      ...parseArticle(SHARED, 'ext.md'),
      platforms: ['extension-desktop'],
      bodies: { 'extension-desktop': 'Extension only.' }
    };
    expect(articlesFor([extensionOnly], 'guardian-protection', 'extension-desktop')).toHaveLength(1);
    expect(articlesFor([extensionOnly], 'guardian-protection', 'mobile')).toHaveLength(0);
  });

  /*
   * The totals, written down rather than derived, so adding a category or an
   * article is a decision this file has to be told about.
   */
  it('keeps every article id, so the links to each article keep working', () => {
    expect(helpCenterAllArticles.map(article => article.id)).toEqual(ARTICLE_IDS);
  });

  it('spans 8 main categories, 10 subcategories and 105 articles', () => {
    const navigation = createHelpCenterNavigation(helpCenterMainCategories);
    expect(navigation.mainCategories).toHaveLength(8);
    expect(navigation.categories).toHaveLength(10);
    expect(helpCenterAllArticles).toHaveLength(105);
  });

  it('resolves every article to exactly one position, through navigation.ts', () => {
    // The position the pages show: main category, subcategory within it, and
    // article within that. navigation.ts owns the first two; the third is the
    // article's place in its subcategory's listing.
    const navigation = createHelpCenterNavigation(helpCenterMainCategories);
    const taken = new Map<string, string>();

    for (const article of helpCenterAllArticles) {
      const entry = navigation.resolve(article.subcategory);
      expect(entry, `${article.id}: "${article.subcategory}" is not a category`).toBeDefined();
      expect(entry?.mainCategory.id, `${article.id}: filed under the wrong main category`).toBe(
        article.mainCategory
      );

      const listedUnder = navigation.categories.filter(category =>
        articlesInSubcategory(helpCenterAllArticles, category.id).some(candidate => candidate.id === article.id)
      );
      expect(listedUnder.map(category => category.id), article.id).toEqual([article.subcategory]);

      const siblings = articlesInSubcategory(helpCenterAllArticles, article.subcategory);
      expect(siblings.filter(candidate => candidate.id === article.id), article.id).toHaveLength(1);

      const position = `${entry?.mainCategoryIndex}.${entry?.localIndex}.${siblings.indexOf(article) + 1}`;
      expect(taken.get(position), `${article.id} shares position ${position}`).toBeUndefined();
      taken.set(position, article.id);
    }

    expect(taken.size).toBe(105);
  });

  it('keeps Activity and transaction status in the hierarchy, with its FAQ articles after the first', () => {
    const navigation = createHelpCenterNavigation(helpCenterMainCategories);
    expect(navigation.has('activity-and-transaction-status')).toBe(true);
    expect(
      articlesInSubcategory(helpCenterAllArticles, 'activity-and-transaction-status').map(article => article.id)
    ).toEqual([
      'what-is-delegate-proof-generation',
      'how-do-i-accept-a-pending-transfer',
      'what-is-local-proving'
    ]);
  });
});

/**
 * Fidelity. content-source/ is parsed here by a parser written for this test
 * alone, deliberately independent of whatever produced the article files, so
 * this compares two derivations of the same text rather than checking a
 * round-trip against itself.
 *
 * The only transformation the migration may make is dropping "[image removed]"
 * placeholder lines. Blank-line runs and trailing spaces are normalised on both
 * sides equally, so that forgives layout noise without forgiving content.
 */
const SOURCE_TEXT: Readonly<Record<HelpCenterPlatform, string>> = {
  'extension-desktop': extensionSource,
  mobile: mobileSource
};

function readSource(platform: HelpCenterPlatform): ReadonlyMap<string, string> {
  const text = SOURCE_TEXT[platform];

  const articles = new Map<string, string>();
  let title: string | null = null;
  let buffer: string[] = [];

  for (const line of text.split('\n')) {
    if (line.startsWith('### ')) {
      if (title !== null) articles.set(title, buffer.join('\n'));
      title = line.slice(4).trim();
      buffer = [];
      continue;
    }
    if (line.startsWith('## ')) continue;
    if (title !== null) buffer.push(line);
  }
  if (title !== null) articles.set(title, buffer.join('\n'));
  return articles;
}

function normalise(text: string) {
  return text
    .split('\n')
    .filter(line => line.trim() !== '[image removed]')
    .map(line => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * The approved FAQ, read by a parser of its own for the reason content-source
 * is: two derivations of one text, not a round trip through the migration.
 * The file holds a placement table, then one section per article — a numbered
 * title, a Category line, a blank line and the body.
 */
interface FaqEntry {
  readonly number: number;
  readonly title: string;
  readonly mainCategory: string;
  readonly subcategory: string;
  readonly body: string;
  /** Set when the entry carries platform markers: one body per platform, split at them. */
  readonly bodies?: Readonly<Partial<Record<HelpCenterPlatform, string>>>;
}

/**
 * An entry whose steps differ by platform carries the article's own platform
 * markers, so the FAQ holds both texts the way the article does.
 */
function splitFaqBody(body: string): FaqEntry['bodies'] {
  const marker = /^<!--\s*platform:\s*([A-Za-z0-9-]+)\s*-->\s*$/gm;
  const found = [...body.matchAll(marker)];
  if (found.length === 0) return undefined;
  const bodies: Partial<Record<HelpCenterPlatform, string>> = {};
  found.forEach((match, index) => {
    const end = found[index + 1]?.index ?? body.length;
    bodies[match[1] as HelpCenterPlatform] = body.slice((match.index as number) + match[0].length, end).trim();
  });
  return bodies;
}

function readFaq(text: string) {
  const [head = '', articles = ''] = text.split('\n## Articles\n');

  const placement = [...head.matchAll(/^\| (\d+) \| (.+?) \| (.+?) \| (.+?) \|$/gm)].map(row => ({
    number: Number(row[1]),
    title: row[2] as string,
    mainCategory: row[3] as string,
    subcategory: row[4] as string
  }));

  const entries: readonly FaqEntry[] = articles
    .split(/\n(?=### \d+\. )/)
    .slice(1)
    .map(section => {
      const match = /^### (\d+)\. (.+)\nCategory: (.+) › (.+)\n\n([\s\S]+?)\n*$/.exec(section);
      if (!match) throw new Error(`Cannot read the FAQ section starting "${section.slice(0, 60)}".`);
      return {
        number: Number(match[1]),
        title: match[2] as string,
        mainCategory: match[3] as string,
        subcategory: match[4] as string,
        body: match[5] as string,
        bodies: splitFaqBody(match[5] as string)
      };
    });

  return { placement, entries };
}

const FAQ = readFaq(faqSource);
const FAQ_TITLES: ReadonlySet<string> = new Set(FAQ.entries.map(entry => entry.title));

describe('fidelity to content-source', () => {
  const sources = {
    'extension-desktop': readSource('extension-desktop'),
    mobile: readSource('mobile')
  } as const;

  // The FAQ articles have a source of their own and are held to it below.
  // Every other article is held to content-source here, and "draws every
  // article from exactly one approved source" stops one escaping both checks.
  const migrated = helpCenterAllArticles.filter(article => !FAQ_TITLES.has(article.title));

  it('reads the expected article counts out of content-source', () => {
    expect(sources['extension-desktop'].size).toBe(23);
    expect(sources.mobile.size).toBe(21);
  });

  it('carries every migrated body verbatim, image placeholders aside', () => {
    expect(migrated).toHaveLength(23);
    for (const article of migrated) {
      for (const platform of article.platforms) {
        const expected = sources[platform].get(article.title);
        expect(expected, `${article.id}: "${article.title}" is not on the ${platform} source page`).toBeDefined();
        expect(normalise(article.bodies[platform] ?? ''), `${article.id} (${platform}) diverges from source`).toBe(
          normalise(expected as string)
        );
      }
    }
  });

  it('declares a platform only where the source page carries the title', () => {
    for (const article of migrated) {
      for (const platform of ['extension-desktop', 'mobile'] as const) {
        expect(
          article.platforms.includes(platform),
          `${article.id}: platform declaration disagrees with the ${platform} source page`
        ).toBe(sources[platform].has(article.title));
      }
    }
  });
});

describe('article sources', () => {
  it('draws every article from exactly one approved source', () => {
    const pages = new Set([...readSource('extension-desktop').keys(), ...readSource('mobile').keys()]);

    for (const article of helpCenterAllArticles) {
      const sources = [
        ...(pages.has(article.title) ? ['content-source'] : []),
        ...(FAQ_TITLES.has(article.title) ? ['tasks/faq'] : [])
      ];
      expect(sources, `${article.id}: "${article.title}"`).toHaveLength(1);
    }

    expect(helpCenterAllArticles.filter(article => pages.has(article.title))).toHaveLength(23);
    expect(helpCenterAllArticles.filter(article => FAQ_TITLES.has(article.title))).toHaveLength(82);
  });
});

/**
 * Fidelity to the approved FAQ, and stricter than the check above: nothing is
 * normalised. Once link and image markup is taken back out, each body equals
 * its section of tasks/faq/bread-faq-content.md byte for byte. The migration
 * may do exactly two things — wrap a referenced title in a link to the article
 * it names, and give an image its alt text — and the tests after the
 * comparison hold it to those two.
 */
function withoutMigrationMarkup(body: string) {
  return body
    .replace(/\[([^\]]+)\]\(#[^)\s]+\)/g, '$1')
    .replace(/^!\[[^\]]*\]\(([^)\s]+)\)$/gm, '![]($1)');
}

/**
 * Every article id, written down in file order. The id is the part of an
 * address that lasts: an article can move to any subcategory and its old links
 * still open it (routing.ts). Renaming or removing an id breaks every link to
 * it, so that has to be a decision this list is told about.
 */
const ARTICLE_IDS: readonly string[] = [
  'how-to-install-bread-wallet',
  'how-do-i-create-a-bread-wallet',
  'how-to-fund-your-bread-wallet',
  'how-to-find-a-token-contract-address-in-bread-wallet',
  'is-bread-wallet-available-on-mobile',
  'what-are-the-supported-browsers-for-bread-wallet',
  'what-is-delegate-proof-generation',
  'can-i-recover-stolen-assets',
  'how-do-i-restore-my-wallet-with-a-recovery-phrase',
  'how-to-restore-the-wallet-using-an-encrypted-file',
  'how-to-download-the-encrypted-file',
  'how-do-i-keep-my-wallet-secure',
  'what-should-i-do-if-i-lose-my-recovery-phrase',
  'what-is-the-difference-between-a-recovery-phrase-and-an-encrypted-wallet-file',
  'what-is-recall-height',
  'what-is-a-private-account',
  'what-is-a-public-note',
  'what-is-a-private-note',
  'what-is-guardian',
  'my-transfer-shows-as-completed-but-the-token-never-arrived',
  'my-token-is-stuck-on-consuming-receiver-address',
  'send-stuck-in-the-sending-phase',
  'why-is-my-token-taking-so-long-to-arrive',
  'what-is-bread-wallet',
  'why-should-i-pick-a-guardian-backed-account-over-a-more-private-one',
  'what-are-the-three-keys-in-a-guardian-backed-account',
  'what-is-the-emergency-key',
  'what-is-the-everyday-key',
  'what-is-the-guardian-key',
  'can-guardian-move-my-funds-or-lock-me-out',
  'how-do-i-switch-guardian-operators',
  'what-can-other-people-see-about-my-account-on-the-blockchain',
  'can-i-get-my-wallet-back-if-i-lose-my-device',
  'what-does-guardian-back-up',
  'how-does-recovery-work-with-guardian',
  'can-i-send-funds-to-another-blockchain',
  'what-is-the-difference-between-a-solver-route-and-a-canonical-bridge',
  'can-i-swap-tokens-across-chains',
  'can-i-earn-yield-in-bread',
  'are-my-funds-private-while-they-earn',
  'how-do-i-accept-a-pending-transfer',
  'what-should-i-do-if-accepting-a-transfer-fails',
  'what-do-i-need-before-i-can-use-earn',
  'how-do-i-deposit-into-earn',
  'how-do-i-check-my-earn-position',
  'how-do-i-withdraw-from-earn',
  'can-i-withdraw-part-of-my-position',
  'what-does-it-cost-to-use-earn',
  'what-should-i-do-if-an-earn-deposit-or-withdrawal-fails',
  'do-i-keep-my-earn-position-if-i-restore-my-wallet',
  'do-spending-limits-apply-to-earn-deposits',
  'how-do-i-remove-my-recovery-phrase-from-my-device',
  'how-do-i-view-my-recovery-phrase',
  'how-do-i-reveal-my-keys-in-bread-wallet',
  'how-do-i-rotate-my-everyday-key',
  'how-do-i-set-a-spending-limit',
  'how-do-i-manage-the-dapps-connected-to-my-wallet',
  'how-do-i-save-a-contact-in-bread-wallet',
  'what-is-the-partner-mainnet-deposit-limit',
  'how-do-i-prepare-for-mainnet-and-check-my-network',
  'do-i-need-developer-settings-to-use-bread',
  'what-should-i-do-before-resetting-or-reinstalling-bread',
  'what-should-i-check-if-a-bridge-deposit-or-withdrawal-is-delayed',
  'how-do-i-send-feedback-or-report-a-problem',
  'how-do-i-send-or-receive-tokens-on-miden',
  'what-should-i-check-before-a-swap',
  'how-do-i-use-explore-and-mini-apps',
  'how-do-gamecoins-and-arcade-work',
  'which-bridge-networks-and-tokens-can-i-use',
  'what-should-i-do-if-guardian-cannot-connect',
  'what-should-i-do-if-a-bridge-deposit-fails',
  'how-do-i-send-funds-from-bread-to-another-blockchain',
  'my-usdc-or-usdcx-bridge-transfer-has-not-arrived',
  'what-happens-to-my-funds-if-an-earn-deposit-fails',
  'why-cant-i-install-bread-on-my-device',
  'why-is-bread-or-earn-unavailable-here',
  'why-does-miden-bridge-show-a-different-balance',
  'why-does-metamask-show-a-500-error-when-i-bridge',
  'which-wallets-can-i-use-to-add-funds-to-bread',
  'what-should-i-do-if-a-deposit-on-miden-bridge-fails',
  'why-wont-my-wallet-connect',
  'why-does-my-usdc-bridge-to-bread-show-failed',
  'why-do-i-need-usdcx-for-network-fees',
  'how-do-i-get-my-funds-back-from-a-stuck-bridge-in-transfer',
  'how-do-i-recover-a-locked-deposit-on-miden-bridge',
  'can-i-unlock-bread-with-a-passkey',
  'how-do-i-change-when-bread-locks',
  'why-dont-i-see-a-token-on-home',
  'how-do-i-use-my-wallet-on-more-than-one-device',
  'what-is-local-proving',
  'how-do-i-switch-to-post-quantum-signing',
  'what-is-the-minimum-amount-i-can-swap',
  'why-did-my-swap-come-back-unfilled',
  'why-is-my-swap-blocked-by-a-pending-transaction',
  'why-is-swap-unavailable',
  'how-long-does-a-swap-take',
  'how-does-slippage-work-on-a-swap',
  'what-fees-do-i-pay-on-a-swap',
  'how-do-i-cancel-a-swap',
  'why-does-my-swap-say-payout-stuck',
  'why-cant-i-select-a-token-in-swap',
  'how-do-i-move-funds-across-chains-with-near-intents',
  'how-do-i-know-a-message-is-really-from-bread-support',
  'how-do-i-swap-tokens-in-bread',
  'how-do-i-add-funds-without-connecting-a-wallet'
];

/** Written out by hand from the placement table: FAQ numbers, in reading order. */
const FAQ_PLACEMENT: Readonly<Record<string, readonly number[]>> = {
  'setup-and-basic-use': [1, 37, 38, 44, 45, 52],
  'security-and-recovery': [10, 11, 12, 29, 30, 31, 33, 34, 39, 63, 64, 66],
  'sending-receiving-and-claiming': [35, 42],
  'public-and-private-transactions': [9],
  'guardian-protection': [2, 3, 4, 5, 6, 7, 8, 32, 68],
  'moving-across-chains': [13, 14, 15, 36, 46, 49, 56, 79, 82],
  earn: [16, 17, 20, 21, 22, 23, 24, 25, 26, 27, 28, 51],
  'activity-and-transaction-status': [18, 67],
  'common-issues-and-support': [19, 40, 41, 47, 48, 50, 53, 54, 55, 57, 58, 59, 60, 61, 62, 65, 80],
  'swapping-tokens': [43, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 81]
};

/** Alt text for each image, taken from the heading drawn inside it. */
const FAQ_IMAGE_ALT: Readonly<Record<string, string>> = {
  'three-keys-always-in-control.png': 'Three keys, always in control',
  'private-from-other-users.png': 'Private from other users',
  'earn-across-the-privacy-line.png': 'Earn across the privacy line'
};

/**
 * Just enough PNG decoding to compare two files by what they draw: 8-bit
 * truecolour, with or without alpha, not interlaced, which is what the FAQ
 * images are before and after optimisation. Anything else throws, so a format
 * this cannot read fails loudly rather than comparing garbage. The chunks that
 * change how pixels are shown are returned too, because identical pixels under
 * a different colour profile are not the same picture.
 */
function readPng(file: Uint8Array, origin: string) {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const compressed: Uint8Array[] = [];
  const colour: Record<string, string> = {};
  let width = 0;
  let height = 0;
  let channels = 0;

  for (let offset = 8; offset < file.length; ) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...file.subarray(offset + 4, offset + 8));
    const data = file.subarray(offset + 8, offset + 8 + length);

    if (type === 'IHDR') {
      width = view.getUint32(offset + 8);
      height = view.getUint32(offset + 12);
      const [depth, colourType, , , interlace] = data.subarray(8, 13);
      if (depth !== 8 || (colourType !== 2 && colourType !== 6) || interlace !== 0) {
        throw new Error(`${origin}: depth ${depth}, colour type ${colourType}, interlace ${interlace} is not readable here.`);
      }
      channels = colourType === 6 ? 4 : 3;
    } else if (type === 'IDAT') {
      compressed.push(data);
    } else if (['sRGB', 'gAMA', 'cHRM', 'iCCP', 'cICP'].includes(type)) {
      colour[type] = [...data].join(',');
    }
    offset += 12 + length;
  }

  const joined = new Uint8Array(compressed.reduce((total, part) => total + part.length, 0));
  compressed.reduce((at, part) => (joined.set(part, at), at + part.length), 0);
  const raw = inflateSync(joined);

  // Undo each row's filter, in place, against the row above.
  const stride = width * channels;
  const pixels = new Uint8Array(stride * height);
  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)];
    const start = row * (stride + 1) + 1;
    const out = row * stride;
    for (let i = 0; i < stride; i += 1) {
      const left = i >= channels ? (pixels[out + i - channels] as number) : 0;
      const up = row > 0 ? (pixels[out - stride + i] as number) : 0;
      const upLeft = row > 0 && i >= channels ? (pixels[out - stride + i - channels] as number) : 0;
      let predictor: number;
      if (filter === 0) predictor = 0;
      else if (filter === 1) predictor = left;
      else if (filter === 2) predictor = up;
      else if (filter === 3) predictor = (left + up) >> 1;
      else if (filter === 4) {
        const estimate = left + up - upLeft;
        const [toLeft, toUp, toUpLeft] = [left, up, upLeft].map(value => Math.abs(estimate - value));
        predictor = toLeft! <= toUp! && toLeft! <= toUpLeft! ? left : toUp! <= toUpLeft! ? up : upLeft;
      } else throw new Error(`${origin}: unknown filter ${filter} on row ${row}.`);
      pixels[out + i] = ((raw[start + i] as number) + predictor) & 0xff;
    }
  }

  // Compared as RGBA, so dropping an alpha channel that was opaque everywhere is not a difference.
  const rgba = new Uint8Array(width * height * 4);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    rgba[pixel * 4] = pixels[pixel * channels] as number;
    rgba[pixel * 4 + 1] = pixels[pixel * channels + 1] as number;
    rgba[pixel * 4 + 2] = pixels[pixel * channels + 2] as number;
    rgba[pixel * 4 + 3] = channels === 4 ? (pixels[pixel * channels + 3] as number) : 255;
  }

  return { bytes: file.length, width, height, colour, rgba };
}

describe('fidelity to the FAQ', () => {
  const navigation = createHelpCenterNavigation(helpCenterMainCategories);
  const byTitle = new Map(helpCenterAllArticles.map(article => [article.title, article]));
  const faqArticle = (entry: FaqEntry) => {
    const article = byTitle.get(entry.title);
    if (!article) throw new Error(`FAQ ${entry.number}: no article is titled "${entry.title}".`);
    return article;
  };

  it('reads 82 FAQ articles, numbered in order, that agree with the placement table', () => {
    expect(FAQ.entries.map(entry => entry.number)).toEqual(Array.from({ length: 82 }, (_, index) => index + 1));
    expect(FAQ.placement).toEqual(
      FAQ.entries.map(({ number, title, mainCategory, subcategory }) => ({ number, title, mainCategory, subcategory }))
    );
  });

  it('carries every FAQ title and body byte for byte, link and image markup aside', () => {
    // The title is matched exactly by the lookup, so a changed character in
    // one fails here as a missing article.
    for (const entry of FAQ.entries) {
      const article = faqArticle(entry);
      for (const platform of article.platforms) {
        expect(withoutMigrationMarkup(article.bodies[platform] ?? ''), `${article.id} (${platform})`).toBe(
          entry.bodies?.[platform] ?? entry.body
        );
      }
    }
  });

  it('gives every FAQ article one body with no platform sections, on both platforms unless it is held to one', () => {
    const files = import.meta.glob<string>('./content/*.md', { query: '?raw', import: 'default', eager: true });

    // FAQ 29 to 35 describe Settings on wallet 1.17.1 and were read on the
    // Extension only; the phone asks for a passcode where these say password.
    // Each joins the other platform once it is checked there (Ivan, 2026-10-09).
    // FAQ 57 is about Miden Bridge, which only the Bread extension connects to
    // (Ivan, 2026-11-04). FAQ 32 joined the phone and FAQ 48 the Extension on
    // 2026-11-24 (Ivan's review, cards g55 and c71). FAQ 63 is passkey unlock,
    // which only Chrome offers.
    const EXTENSION_ONLY: ReadonlySet<number> = new Set([29, 30, 31, 33, 34, 35, 57, 63]);
    const MOBILE_ONLY: ReadonlySet<number> = new Set<number>();
    // FAQ 49's steps differ by platform: the phone sends from Bread itself and the
    // Extension through https://bridge.miden.xyz/ (Ivan, 2026-10-23). Its entry and
    // its article carry the same platform markers.
    const SPLIT: ReadonlySet<number> = new Set([49]);

    for (const entry of FAQ.entries) {
      const article = faqArticle(entry);
      if (EXTENSION_ONLY.has(entry.number)) {
        expect(article.platforms, article.id).toEqual(['extension-desktop']);
        expect(article.bodies.mobile, article.id).toBeUndefined();
      } else if (MOBILE_ONLY.has(entry.number)) {
        expect(article.platforms, article.id).toEqual(['mobile']);
        expect(article.bodies['extension-desktop'], article.id).toBeUndefined();
      } else if (SPLIT.has(entry.number)) {
        expect(article.platforms, article.id).toEqual(['extension-desktop', 'mobile']);
        expect(article.bodies.mobile, article.id).not.toBe(article.bodies['extension-desktop']);
        expect(Object.keys(entry.bodies ?? {}).sort(), article.id).toEqual(['extension-desktop', 'mobile']);
        continue;
      } else {
        expect(article.platforms, article.id).toEqual(['extension-desktop', 'mobile']);
        expect(article.bodies.mobile, article.id).toBe(article.bodies['extension-desktop']);
      }

      const file = Object.values(files).filter(source => source.includes(`\nid: ${article.id}\n`));
      expect(file, article.id).toHaveLength(1);
      expect(file[0], article.id).not.toMatch(/<!--\s*platform:/);
    }
  });

  it('files each FAQ article where the placement table says, through navigation.ts', () => {
    for (const row of FAQ.placement) {
      const article = byTitle.get(row.title) as HelpCenterArticle;
      const entry = navigation.resolve(article.subcategory);
      expect(entry?.mainCategory.title, article.id).toBe(row.mainCategory);
      expect(entry?.category.title, article.id).toBe(row.subcategory);
      expect(article.mainCategory, article.id).toBe(entry?.mainCategory.id);
    }
  });

  it('appends FAQ articles after the existing ones in each subcategory, in FAQ order', () => {
    const numberOf = new Map(FAQ.entries.map(entry => [entry.title, entry.number]));

    for (const category of navigation.categories) {
      const listed = articlesInSubcategory(helpCenterAllArticles, category.id);
      const firstFaq = listed.findIndex(article => numberOf.has(article.title));
      const tail = firstFaq === -1 ? [] : listed.slice(firstFaq);

      // An existing article after the first FAQ one shows up here as undefined.
      expect(tail.map(article => numberOf.get(article.title)), category.id).toEqual(
        FAQ_PLACEMENT[category.id] ?? []
      );
    }

    expect(articlesInSubcategory(helpCenterAllArticles, 'moving-across-chains')).toHaveLength(9);
    expect(articlesInSubcategory(helpCenterAllArticles, 'swapping-tokens')).toHaveLength(12);
    expect(articlesInSubcategory(helpCenterAllArticles, 'earn')).toHaveLength(12);
  });

  it('links each referenced title to the published article it names, or leaves it italic', () => {
    // A title in italics is a reference. One that names a published article is
    // a link to it; one that names nothing stays plain italic and is collected
    // here, so it is reported rather than shipped quietly as emphasis.
    const REFERENCE = /(\[)?(?<!\*)\*([^*]+)\*(?!\*)(?:\]\(#([a-z0-9-]+)\/([a-z0-9-]+)\))?/g;
    const unresolved: string[] = [];
    let linked = 0;

    for (const entry of FAQ.entries) {
      const article = faqArticle(entry);

      for (const match of (article.bodies[article.platforms[0]] as string).matchAll(REFERENCE)) {
        const title = match[2] as string;
        const target = helpCenterArticles.find(candidate => candidate.title === title);

        if (!target) {
          expect(match[1] ?? match[3], `${article.id}: "${title}" names no article but is linked`).toBeUndefined();
          unresolved.push(`${article.id}: ${title}`);
          continue;
        }

        expect([match[1], match[3], match[4]], `${article.id}: "${title}"`).toEqual([
          '[',
          target.subcategory,
          target.id
        ]);
        linked += 1;
      }
    }

    expect(unresolved).toEqual([]);
    expect(linked).toBeGreaterThan(0);
  });

  it('points every internal link at a published article, labelled with its title', () => {
    for (const article of helpCenterAllArticles) {
      for (const platform of article.platforms) {
        for (const match of (article.bodies[platform] as string).matchAll(/\[([^\]]+)\]\(#([^)]*)\)/g)) {
          const [subcategory = '', id = ''] = (match[2] as string).split('/');
          const target = findArticle(helpCenterArticles, subcategory, id);
          expect(target, `${article.id} (${platform}): #${match[2]} is not a published article`).toBeDefined();
          expect(match[1], `${article.id} (${platform}): link label`).toBe(`*${target?.title}*`);
        }
      }
    }
  });

  it('shows each image where the FAQ places it, with its heading as alt text', () => {
    // Step screenshots are placed by the capture sheet, not the FAQ. Most sit
    // indented under a step and never matched, but one between paragraphs does.
    const shown = helpCenterAllArticles
      .flatMap(article =>
        [...(article.bodies['extension-desktop'] ?? '').matchAll(/^!\[([^\]]*)\]\(([^)\s]+)\)$/gm)].map(
          match => [match[2] as string, match[1] as string] as const
        )
      )
      .filter(([name]) => helpCenterArticleImages[name]?.kind !== 'screenshot');

    expect(shown).toHaveLength(3);
    expect(Object.fromEntries(shown)).toEqual(FAQ_IMAGE_ALT);
    expect([...faqSource.matchAll(/^!\[\]\(([^)\s]+)\)$/gm)].map(match => match[1]).sort()).toEqual(
      Object.keys(FAQ_IMAGE_ALT).sort()
    );
  });

  /**
   * The step screenshots of §7. A capture needs no change here — only its one
   * size entry in SCREENSHOT_SIZES, which this test then holds to the file's
   * own header.
   */
  /**
   * The image spec in tasks/screenshot-capture-sheet.md, enforced rather than
   * left to the eye. Every capture is at least 2x the width it is shown at,
   * which is what keeps the set crisp and consistent. The annotation stroke is
   * set from the width so it lands at 3px on screen; that one is checked by eye.
   */
  /*
   * This test and the one that checks every file's header decode each screenshot
   * in the folder, which takes longer than vitest's 5 s default now there are
   * fifty of them; 30 s leaves room without hiding a hang.
   */
  it('holds every step screenshot to the capture spec', () => {
    /*
     * Used exactly as captured, not cropped, by Ivan's call (2026-09-18), so
     * they are let past the height ceiling. E16 is shown whole rather than
     * split in two, also his call (2026-09-23), and the Guardian switch sidebar
     * captures E19 to E23, the accept-a-transfer captures E24 to E27 and the
     * Auto Consume captures E28 and E29 and the accept-fails captures E30 and
     * E31 (2026-09-24) and the Guardian switch password, processing and success
     * captures E32 to E34 (2026-09-25) are used as captured like E07 and E08. The v1.16.2
     * retake (2026-10-01, issue #34) shoots every sidebar capture at the real side panel's
     * 540 x 1287, so E07a and the sidebar's E16b join them, and E06 and E15 are shown whole
     * rather than split, Ivan's call. Every other capture is held to it.
     */
    const FULL_HEIGHT_BY_IVAN = new Set([
      // Phone captures are shown full height too (phone capture spec, 2026-09-24).
      'M01-install-app-store.png',
      'M02-create-welcome.png',
      'M02a-create-testnet-notice.png',
      'M03-create-protect.png',
      'M03a-create-face-id.png',
      'M03b-create-confirmed.png',
      'M04-create-guardian.png',
      'M04a-create-ready.png',
      'M04b-create-help-improve.png',
      'M05-fund-receive.png',
      'M05a-fund-connect-your-wallet.png',
      'M05b-fund-wallet-list.png',
      'M05c-fund-metamask-connect.png',
      'M05d-fund-enter-amount.png',
      'M05e-fund-select-network.png',
      'M06-fund-choose-route.png',
      'M06a-fund-review.png',
      'M06b-fund-spending-cap.png',
      'M07-fund-transaction-request.png',
      'M07a-fund-bridge-initiated.png',
      'M10-restore-welcome.png',
      'M10a-restore-testnet-notice.png',
      'M10b-restore-import-type.png',
      'M13-restore-recovery-method.png',
      'M14-restore-ready.png',
      'M14a-restore-rotating-key.png',
      'M15-send-out-send-to.png',
      'M15a-send-out-network.png',
      'M15b-send-out-select-network.png',
      'M15c-send-out-select-token.png',
      'M15d-send-out-enter-amount.png',
      'M16-send-out-choose-route.png',
      'M16a-send-out-review.png',
      'M16b-send-out-generating.png',
      'M17-send-out-burn-submitted.png',
      'M17a-send-out-confirmed.png',
      'E06-create-guardian.png',
      'E07-fund-homepage.png',
      'E07a-fund-funding.png',
      'E08-fund-activity.png',
      'E15-restore-phrase-boxes.png',
      'E16-restore-recovery-choice.png',
      'E16b-restore-everyday-key.png',
      'E19-guardian-home.png',
      'E20-guardian-settings-menu.png',
      'E21-guardian-settings.png',
      'E22-guardian-choose.png',
      'E23-guardian-review.png',
      'E24-accept-activity.png',
      'E25-accept-pending-tab.png',
      'E26-accept-transfer-card.png',
      'E27-accept-received-tab.png',
      'E28-consume-settings-general.png',
      'E29-consume-auto-consume.png',
      'E30-accept-fails-activity.png',
      'E31-accept-fails-pending-tab.png',
      'E32-guardian-password.png',
      'E33-guardian-processing.png',
      'E34-guardian-rotated.png',
      'E35-earn-tab.png',
      'E36-earn-vault.png',
      'E37-earn-deposit-amount.png',
      'E38-earn-deposit-review.png',
      'E39-earn-deposit-generating.png',
      'E40-earn-deposit-success.png',
      'E41-earn-tab-position.png',
      'E42-earn-position.png',
      'E43-earn-withdraw-review.png',
      'E45-earn-withdraw-started.png',
      'E46-earn-withdraw-activity.png',
      'E47-earn-deposit-failed.png',
      'E48-settings-menu.png',
      'E49-recovery-phrase-menu.png',
      'E50-remove-phrase-verify.png',
      'E51-reveal-phrase-notice.png',
      'E52-reveal-keys-warning.png',
      'E53-keys.png',
      'E54-rotate-confirm.png',
      'E55-rotate-generating.png',
      'E56-rotate-complete.png',
      'E57-spending-limits.png',
      'E58-spending-limit-preset.png',
      'E59-spending-limit-saved.png',
      'E60-authorized-dapps.png',
      'E61-address-book.png',
      'E62-new-contact.png',
      'E63-address-book-contact.png',
      'E64-edit-contact.png',
      'E65-delete-contact-confirm.png',
      'E66-fund-bridge-deposit.png',
      'E66a-fund-connect-metamask.png',
      'E66b-fund-metamask-connect.png',
      'E66c-fund-connect-bread.png',
      'E66d-fund-bread-connect.png',
      'E67-fund-amount-network.png',
      'E67a-fund-review-transfer.png',
      'E67b-fund-spending-cap.png',
      'E67c-fund-transaction-request.png',
      'E68-fund-delivered.png',
      'E69-send-out-withdraw.png',
      'E69a-send-out-review.png',
      'E69b-send-out-confirm.png',
      'E70-send-out-submitted.png',
      // Recovery walkthrough supplied on 2026-11-10; the phone prompt is prepared to the Mobile spec.
      'E71-recover-advanced-settings.png',
      'E72-recover-locked-balance.png',
      'E73-recover-request-withdrawal.png',
      'E74-recover-withdrawal-countdown.png',
      'E75-recover-withdrawal-available.png',
      'E76-recover-metamask-withdraw.png',
      // Post-quantum signing (FAQ 91), whole side panel like the other Extension captures, 2026-12-08.
      'E83-pq-cryptography.png',
      'E84-pq-choose-scheme.png',
      'E85-pq-review-switch.png',
      'E86-pq-switched.png'
    ]);
    for (const name of FULL_HEIGHT_BY_IVAN) expect(SCREENSHOT_SIZES[name], `${name}: not a registered screenshot`).toBeDefined();

    const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
    const dir = join(repoRoot, 'src/help-center/assets/screenshots');

    for (const name of [...readdirSync(dir)].filter(file => file.endsWith('.png')).sort()) {
      const bytes = readFileSync(join(dir, name));
      const file = readPng(bytes, `src/help-center/assets/screenshots/${name}`);
      const entry = SCREENSHOT_SIZES[name];
      expect(entry, `${name}: missing from SCREENSHOT_SIZES`).toBeDefined();

      if ((entry as readonly unknown[])[2] === 'narrow') {
        /*
         * A panel, menu or dialog. The floor is 520 because Bread Wallet's
         * sidebar is about 350-365 CSS px and Ivan captures it at 150% scaling,
         * which comes to 528-549 (E07, E08, E19 to E23). It still catches
         * what the floor is for, a capture taken at 1x: Chrome's menus and
         * dialogs and the sidebar land between 310 and 435 at 1x.
         */
        expect(file.width, `${name}: a narrow-surface capture should be 520–1200px wide`)
          .toBeGreaterThanOrEqual(520);
        expect(file.width, `${name}: a narrow-surface capture should be 520–1200px wide`)
          .toBeLessThanOrEqual(1200);
      } else {
        /*
         * Fills the column: a whole tab from the DevTools device toolbar at
         * width 1360, DPR 1, or the part of a tab that matters, cropped from an
         * OS screenshot at 150% scaling. 1360 is the floor because anything
         * narrower is under 2x on the 680px column. 2040 is the ceiling because
         * at 150% that is 1360 CSS px of page, as much as a whole-tab capture
         * holds; any wider and the page shows smaller than a whole tab does.
         */
        const rule = `${name}: a column-width capture should be 1360–2040px wide ` +
          '(a whole tab at viewport 1360, DPR 1, or part of one at 150% scaling)';
        expect(file.width, rule).toBeGreaterThanOrEqual(1360);
        expect(file.width, rule).toBeLessThanOrEqual(2040);
      }

      if (!FULL_HEIGHT_BY_IVAN.has(name)) {
        expect(file.height, `${name}: taller than 1.3x its width, so it dominates the article`)
          .toBeLessThanOrEqual(Math.round(file.width * 1.3));
      }
      expect(bytes.length, `${name}: over the 400 KB ceiling`).toBeLessThanOrEqual(400 * 1024);
    }
  }, 30_000);

  it('carries the narrow tag through to the image the renderer gets', () => {
    const files = { './assets/screenshots/menu.png': '/menu.png', './assets/screenshots/page.png': '/page.png' };
    const sizes = { 'menu.png': [620, 380, 'narrow'], 'page.png': [1360, 900] } as const;
    const images = Object.fromEntries(registerImages(files, sizes, 'SIZES', 'screenshot'));
    expect(images['menu.png']).toEqual({ src: '/menu.png', width: 620, height: 380, kind: 'screenshot', narrow: true });
    expect(images['page.png']).toEqual({ src: '/page.png', width: 1360, height: 900, kind: 'screenshot' });
  });

  it('registers every step screenshot on disk, at the size its header gives', () => {
    const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
    const dir = join(repoRoot, 'src/help-center/assets/screenshots');
    const onDisk = [...readdirSync(dir)].filter(name => name.endsWith('.png')).sort();

    const registered = Object.entries(helpCenterArticleImages)
      .filter(([, image]) => image.kind === 'screenshot')
      .map(([name]) => name)
      .sort();
    expect(registered).toEqual(onDisk);

    for (const name of onDisk) {
      const file = readPng(readFileSync(join(dir, name)), `src/help-center/assets/screenshots/${name}`);
      expect([file.width, file.height], name).toEqual([
        helpCenterArticleImages[name]?.width,
        helpCenterArticleImages[name]?.height
      ]);
    }
  }, 30_000);

  it('ships each image pixel for pixel as delivered, never larger, at the size its header gives', () => {
    const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
    const deliveredDir = join(repoRoot, 'tasks/faq/faq-images');
    const shippedDir = join(repoRoot, 'src/help-center/assets/faq');
    const delivered = [...readdirSync(deliveredDir)].sort();

    // Retain the two retired diagrams as source assets, while checking that
    // only the three current diagrams appear in article bodies above.
    expect(delivered).toEqual([
      ...Object.keys(FAQ_IMAGE_ALT), 'across-chains-two-routes.png', 'guardian-backed-or-more-private.png'
    ].sort());
    expect([...readdirSync(shippedDir)].sort()).toEqual(delivered);
    // Step screenshots register from their own directory and are checked by the
    // test below. Every other image must still be exactly these five diagrams:
    // dropping one from the registry has to fail here, and still does.
    expect(
      Object.keys(helpCenterArticleImages)
        .filter(name => helpCenterArticleImages[name]?.kind !== 'screenshot')
        .sort()
    ).toEqual(delivered);

    for (const name of delivered) {
      // tasks/faq/ keeps the files as delivered; what ships is losslessly optimised.
      const original = readPng(readFileSync(join(deliveredDir, name)), `tasks/faq/faq-images/${name}`);
      const shipped = readPng(readFileSync(join(shippedDir, name)), `src/help-center/assets/faq/${name}`);
      // Not vacuous: a decoder that returned blank pixels would pass the comparison below.
      expect(new Set(original.rgba).size, `${name} decoded to a blank image`).toBeGreaterThan(64);

      expect(shipped.bytes, `${name} is larger than the delivered file`).toBeLessThanOrEqual(original.bytes);
      expect([shipped.width, shipped.height], name).toEqual([original.width, original.height]);
      expect([shipped.width, shipped.height], name).toEqual([
        helpCenterArticleImages[name]?.width,
        helpCenterArticleImages[name]?.height
      ]);
      expect(shipped.colour, `${name}: a chunk that changes how its pixels are shown was altered`).toEqual(
        original.colour
      );

      let differing = 0;
      for (let at = 0; at < original.rgba.length; at += 4) {
        for (let channel = 0; channel < 4; channel += 1) {
          if (original.rgba[at + channel] !== shipped.rgba[at + channel]) {
            differing += 1;
            break;
          }
        }
      }
      expect(differing, `${name}: pixels that differ from the delivered file`).toBe(0);
    }
  });
});

/**
 * The coverage report the proposal asks to run with the suite. An empty
 * subcategory is warned about and never fatal; only malformed data fails, and
 * validationErrors() above is what enforces that.
 */
describe('the migrated article set', () => {
  it('carries every article in the approved mapping', () => {
    expect(helpCenterAllArticles).toHaveLength(105);
    expect(helpCenterAllArticles.filter(a => a.platforms.includes('extension-desktop'))).toHaveLength(105);
    expect(helpCenterAllArticles.filter(a => a.platforms.includes('mobile'))).toHaveLength(95);
  });

  it('publishes every article except the ones held back', () => {
    expect(helpCenterArticles).toHaveLength(102);
    const published = helpCenterArticles.map(article => article.id);
    expect(published).not.toContain('how-to-restore-the-wallet-using-an-encrypted-file');
    expect(published).not.toContain('how-to-download-the-encrypted-file');
    expect(published).not.toContain('what-is-the-difference-between-a-recovery-phrase-and-an-encrypted-wallet-file');
  });

  it('splits bodies exactly where the source pages diverge', () => {
    const variants = helpCenterAllArticles.filter(
      article =>
        article.platforms.length === 2 &&
        article.bodies['extension-desktop'] !== article.bodies.mobile
    );
    expect(variants.map(article => article.id).sort()).toEqual(
      [
        'how-do-i-create-a-bread-wallet',
        'how-do-i-restore-my-wallet-with-a-recovery-phrase',
        'how-do-i-send-funds-from-bread-to-another-blockchain',
        'how-to-find-a-token-contract-address-in-bread-wallet',
        'how-to-fund-your-bread-wallet',
        'how-to-install-bread-wallet',
        'is-bread-wallet-available-on-mobile'
      ].sort()
    );
  });

  it('keeps no image placeholders in migrated bodies', () => {
    for (const article of helpCenterAllArticles) {
      for (const platform of article.platforms) {
        expect(article.bodies[platform], `${article.id} (${platform})`).not.toContain('[image removed]');
      }
    }
  });

  it('prints the coverage report and warns on empty subcategories', () => {
    const rows = coverageReport(helpCenterArticles);
    const warnings = coverageWarnings(rows);

    const lines = rows.map(
      row => `  ${String(row.count).padStart(2)}  ${row.platform.padEnd(18)} ${row.mainCategory} › ${row.subcategory}`
    );
    console.info(['', 'Help Center coverage (articles per subcategory per platform):', ...lines].join('\n'));
    if (warnings.length > 0) {
      console.warn(['', `Coverage warnings (${warnings.length}) — empty is a visible state, not a failure:`,
        ...warnings.map(warning => `  ! ${warning}`)].join('\n'));
    }

    // Warnings never fail the suite. Malformed data does, via validationErrors().
    expect(validationErrors(helpCenterArticles)).toEqual([]);
  });
});

/**
 * Replaces the old category-level "zero or two platforms" rule. Platform
 * applicability is no longer stored beside the categories, so the checks are
 * that each article declares a sound platform set and that tab visibility is
 * computed from those articles rather than written down somewhere.
 */
describe('platform applicability', () => {
  it('gives every article a valid platform set', () => {
    for (const article of helpCenterArticles) {
      expect(article.platforms.length, `${article.id} declares no platform`).toBeGreaterThan(0);
      expect(new Set(article.platforms).size, `${article.id} repeats a platform`).toBe(
        article.platforms.length
      );
      for (const platform of article.platforms) {
        expect(['extension-desktop', 'mobile']).toContain(platform);
      }
      expect(Object.keys(article.bodies).sort()).toEqual([...article.platforms].sort());
    }
  });

  it('derives which subcategories offer a platform choice', () => {
    const needsChoice = helpCenterMainCategories
      .flatMap(mainCategory => mainCategory.subcategories)
      .filter(subcategory => subcategoryNeedsPlatformChoice(helpCenterArticles, subcategory.id))
      .map(subcategory => subcategory.id);

    // Guardian protection and Sending, receiving, and claiming joined on 2026-10-09: each has an
    // Extension-only FAQ (32 and 35) until those are checked on a phone. Common issues and support
    // joined on 2026-10-21 with the phone-only FAQ 48, and Moving across chains on 2026-10-23
    // with FAQ 49, whose steps differ by platform.
    expect(needsChoice).toEqual([
      'setup-and-basic-use',
      'security-and-recovery',
      'sending-receiving-and-claiming',
      'common-issues-and-support',
      'moving-across-chains'
    ]);
  });

  it('answers from the articles, not from a stored flag', () => {
    const shared = parseArticle(SHARED, 'shared.md');
    expect(subcategoryNeedsPlatformChoice([shared], 'guardian-protection')).toBe(false);

    const variant: HelpCenterArticle = {
      ...shared,
      id: 'variant',
      bodies: { 'extension-desktop': 'Click.', mobile: 'Tap.' }
    };
    expect(subcategoryNeedsPlatformChoice([shared, variant], 'guardian-protection')).toBe(true);

    const extensionOnly: HelpCenterArticle = {
      ...shared,
      id: 'extension-only',
      platforms: ['extension-desktop'],
      bodies: { 'extension-desktop': 'Extension only.' }
    };
    expect(subcategoryNeedsPlatformChoice([shared, extensionOnly], 'guardian-protection')).toBe(true);
  });

  it('reports no choice for a subcategory with no articles at all', () => {
    expect(subcategoryNeedsPlatformChoice([], 'sending-receiving-and-claiming')).toBe(false);
  });
});

describe('card excerpts', () => {
  it('uses the first real paragraph', () => {
    expect(articleExcerpt('Guardian is a recovery layer for private accounts and it protects you.')).toBe(
      'Guardian is a recovery layer for private accounts and it protects you.'
    );
  });

  it('skips a leading callout', () => {
    const body = '> Caution: only use official links.\n\nThis paragraph is the one a reader wants to see.';
    expect(articleExcerpt(body)).toBe('This paragraph is the one a reader wants to see.');
  });

  it('joins a short label to the first list item rather than showing the label alone', () => {
    // Several articles open with a bare "**Steps:**", which summarises nothing.
    const body = '**Steps:**\n\n1. From the homepage, select the token you want to view.';
    expect(articleExcerpt(body)).toBe('Steps: From the homepage, select the token you want to view.');
  });

  it('passes over an image, which is not a sentence, and leaves no mark of it', () => {
    const body =
      '![Three keys, always in control](keys.png)\n\nEvery action needs two of the three keys, so no single key moves funds.';
    expect(articleExcerpt(body)).toBe('Every action needs two of the three keys, so no single key moves funds.');
    expect(articleExcerpt('Short lead:\n\n![Keys](keys.png)\n\n- A first list item that follows the image.')).toBe(
      'Short lead: A first list item that follows the image.'
    );
  });

  it('strips bold, italic and link syntax but keeps the words', () => {
    const body = 'Report it to our [**SUPPORT**](https://example.com/) desk and wait *a little* longer.';
    expect(articleExcerpt(body)).toBe('Report it to our SUPPORT desk and wait a little longer.');
  });

  it('truncates on a word boundary with an ellipsis', () => {
    const excerpt = articleExcerpt('word '.repeat(60), 40);
    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(41);
    expect(excerpt).not.toMatch(/\s…$/);
  });

  it('gives every shipped article a usable excerpt', () => {
    for (const article of helpCenterArticles) {
      for (const platform of article.platforms) {
        const excerpt = articleExcerpt(article.bodies[platform] as string);
        expect(excerpt.length, `${article.id} (${platform}) excerpt too short`).toBeGreaterThan(20);
        expect(excerpt, `${article.id} (${platform}) leaked markdown`).not.toMatch(/\*\*|\]\(|^>/);
      }
    }
  });
});

describe('finding articles', () => {
  it('lists every published article in a subcategory regardless of platform', () => {
    expect(articlesInSubcategory(helpCenterArticles, 'security-and-recovery')).toHaveLength(16);
  });

  it('keeps the held-back article out of its subcategory listing', () => {
    expect(articlesInSubcategory(helpCenterAllArticles, 'security-and-recovery')).toHaveLength(19);
  });

  it('finds an article only inside its own subcategory', () => {
    expect(findArticle(helpCenterArticles, 'setup-and-basic-use', 'how-to-install-bread-wallet')).toBeDefined();
    expect(findArticle(helpCenterArticles, 'guardian-protection', 'how-to-install-bread-wallet')).toBeUndefined();
  });
});

/**
 * Circle's support desk, as Gaylord passed it on from the founder (2026-10-21). It is printed in
 * one article and every other article links there, so a changed address is one edit, not a hunt.
 */
describe('the Circle support contact', () => {
  const CIRCLE_CONTACT = /customer-support@arc\.io|help\.arc\.io/;
  const HOME = 'my-usdc-or-usdcx-bridge-transfer-has-not-arrived';

  it('appears in its one article, on both platforms, and nowhere else', () => {
    const carriers = helpCenterAllArticles.filter(article =>
      Object.values(article.bodies).some(body => CIRCLE_CONTACT.test(body ?? ''))
    );
    expect(carriers.map(article => article.id)).toEqual([HOME]);
    const home = carriers[0];
    expect(home?.platforms).toEqual(['extension-desktop', 'mobile']);
    expect(home?.bodies.mobile).toContain('(mailto:customer-support@arc.io)');
    expect(home?.bodies.mobile).toContain('[Contact Us](https://help.arc.io/support_arc?id=support_arc_form)');
  });

  it('is reached from the bridge articles that send people there', () => {
    for (const id of [
      'can-i-send-funds-to-another-blockchain',
      'what-should-i-check-if-a-bridge-deposit-or-withdrawal-is-delayed',
      'how-do-i-send-funds-from-bread-to-another-blockchain'
    ]) {
      const article = helpCenterAllArticles.find(candidate => candidate.id === id);
      for (const platform of article?.platforms ?? []) {
        expect(article?.bodies[platform], `${id} (${platform})`).toContain(`(#common-issues-and-support/${HOME})`);
      }
    }
  });
});

describe('the product name', () => {
  /*
   * Case-insensitive on purpose. The first version of this matched
   * /Bread\s+wallet/ — a capital B — so it caught "Bread wallet" and sailed
   * straight past "bread wallet". A guard that only finds the mistake you
   * happened to make first is not a guard.
   *
   * The hyphenated form is a different thing: store URLs, the Android package
   * id and the article ids all contain "bread-wallet" and must not change. The
   * space in the pattern is what keeps them out.
   *
   * It reads the same files as the key-structure vocabulary check below: every
   * article, held-back ones included, content-source/, the FAQ source, the
   * interface, the glossary and CLAUDE.md. The two once read different sets,
   * which was history rather than design.
   */
  const NAMED = /bread[ \u00a0]+wallet/gi;
  const CORRECT = 'Bread Wallet';

  function misspellings(text: string) {
    return (text.match(NAMED) ?? []).filter(match => match !== CORRECT);
  }

  it('is spelled "Bread Wallet" in every article title and body, held-back ones included', () => {
    // helpCenterAllArticles, not helpCenterArticles: a held-back article is one
    // line away from publishing, so it has to comply before it gets there.
    for (const article of helpCenterAllArticles) {
      expect(misspellings(article.title), `${article.id} title`).toEqual([]);

      for (const platform of article.platforms) {
        const body = article.bodies[platform] as string;
        expect(misspellings(body), `${article.id} (${platform})`).toEqual([]);
      }
    }
  });

  it('is spelled "Bread Wallet" on the content-source pages too, so fidelity cannot pull it back', () => {
    // The migrated articles are held to content-source verbatim, so a misspelling
    // left there would make correcting an article fail the fidelity check
    // instead. The two files have to move together.
    expect(misspellings(extensionSource), 'content-source/extension.md').toEqual([]);
    expect(misspellings(mobileSource), 'content-source/mobile.md').toEqual([]);
  });

  it('is spelled "Bread Wallet" in the FAQ source too, for the same reason', () => {
    // The FAQ articles are held to tasks/faq/bread-faq-content.md byte for byte.
    expect(misspellings(faqSource), 'tasks/faq/bread-faq-content.md').toEqual([]);
  });

  it('is spelled "Bread Wallet" in the interface too, not only the articles', () => {
    // The article check above cannot see the home page's lede: it reads the
    // articles, and the interface's own copy lives in the components.
    // "Uniform to all" has to mean both.
    const components = import.meta.glob<string>('./*.tsx', {
      query: '?raw',
      import: 'default',
      eager: true
    });

    expect(Object.keys(components).length).toBeGreaterThan(0);

    for (const [file, source] of Object.entries(components)) {
      expect(misspellings(source), file).toEqual([]);
    }
  });

  it('is spelled "Bread Wallet" in the glossary too', () => {
    // The glossary is data in a .ts file, so neither check above can see it: one
    // reads the articles, the other only the components. Read as raw source for
    // the reason the components are, so a field added later is covered without
    // this test having to name it.
    const glossary = import.meta.glob<string>('./glossary.ts', {
      query: '?raw',
      import: 'default',
      eager: true
    });

    expect(Object.keys(glossary), 'glossary.ts was moved or renamed').toEqual(['./glossary.ts']);

    for (const [file, source] of Object.entries(glossary)) {
      expect(misspellings(source), file).toEqual([]);
    }
  });

  it('is spelled "Bread Wallet" in CLAUDE.md too', () => {
    // The guidance file sets the standard the articles are written to, so it
    // cannot carry a misspelling itself. Read with its line breaks joined: the
    // file is hard-wrapped, and a break between the two words would hide one.
    // Only the breaks, so every other character reads as it does in the
    // articles' check.
    expect(misspellings(claudeGuide.replace(/[ \t]*\n[ \t]*/g, ' ')), 'CLAUDE.md').toEqual([]);
  });
});

describe('the key-structure vocabulary', () => {
  /*
   * A Guardian-backed account has three keys: the everyday key, the emergency
   * key and the Guardian key. The recovery phrase is not a key; it rebuilds the
   * emergency key. The Miden blog calls the first two "hot key" and "cold key",
   * and the articles once said "device key". The words that restore the wallet
   * are the recovery phrase, as the wallet calls them, never the "recovery key"
   * or a "private key" (Ivan, 2026-10-01; from 2026-09-23 to then the site said
   * "recovery key", until wallet 1.16.2 settled on "recovery phrase" and used
   * "recovery key" for the emergency key). None of the retired names appear in
   * the site's own sentences, and this is what keeps it that way when the next
   * article is written from the blog.
   *
   * The hot and cold patterns are deliberately NOT symmetrical. "hot key" and
   * "hot-key" are caught; the closed "hotkey" is not, because that spelling
   * belongs to keyboard shortcuts and this repo documents keyboard navigation.
   * "coldkey" has no such competing sense, so the closed form stays banned
   * there, and so does "devicekey". A guard that only catches the spacing the
   * source happened to pick is not a guard — but neither is one that fails on a
   * word used correctly: "seed phrase", the name other wallets give the same
   * words, is left alone.
   *
   * The same holds for any label the wallet shows: an on-screen label is quoted
   * exactly as it reads, retired words and all, because a help page that names a
   * different label than the button sends the reader hunting for one that does
   * not exist (Ivan, 2026-10-01; 1.16.2 calls the emergency key "Guardian
   * recovery key" on some screens). The house style already marks labels: bold, with any
   * punctuation outside the bold. So a bold span is a label, exempt here, and
   * prose is not, including a bold run-in heading such as "**Before you
   * start:**", which ends in its own colon or full stop and is checked like
   * any other sentence. Titles carry no labels and are always checked.
   *
   * The glossary's Key and Signing entries define the general cryptography
   * term, where a private key pairs with a public key; they are the one place
   * "private key" stays, checked by GENERIC_CRYPTOGRAPHY below.
   */
  const BANNED = [
    { pattern: /hot[ \u00a0-]keys?/gi, instead: 'everyday key' },
    { pattern: /cold[ \u00a0-]?keys?/gi, instead: 'emergency key' },
    { pattern: /recovery[ \u00a0-]keys?/gi, instead: 'recovery phrase' },
    { pattern: /private[ \u00a0-]keys?/gi, instead: 'recovery phrase' },
    { pattern: /device[ \u00a0-]?keys?/gi, instead: 'everyday key' },
    // Not a key, but held the same way: the site at bridge.miden.xyz is named
    // Miden Bridge, as it names itself, and linked (Ivan, 2026-11-04).
    { pattern: /bridge[ \u00a0-]?(?:web)?site/gi, instead: 'Miden Bridge' },
    // Not a key either: readers don't know the word gas, so every network's fee
    // is a network fee, named with the token it is paid in (Ivan, 2026-11-06).
    { pattern: /\bgas(?:less)?\b/gi, instead: 'network fee' }
  ] as const;

  const GENERIC_CRYPTOGRAPHY = /private key that must be kept secret|Using a private key to create|someone controlling the private key|while the private key remains hidden/g;

  // A link target is an article's id, and ids stay as they were so links
  // already shared keep working; only the words a reader sees are checked.
  // A bold span whose text does not end in a colon or full stop: an on-screen
  // label in house style. Its words are what the wallet shows, so they are not
  // the article's to rename.
  const ON_SCREEN_LABEL = /\*\*(?![^*]*[:.]\*\*)[^*\n]+\*\*/g;

  function retired(text: string) {
    const words = text.replace(/\]\(#[^)]*\)/g, '](#)').replace(ON_SCREEN_LABEL, '**label**');
    return BANNED.flatMap(({ pattern, instead }) =>
      (words.match(pattern) ?? []).map(match => `"${match}" — say "${instead}"`)
    );
  }

  it('quotes an on-screen label as it reads, but holds the same words in prose to the vocabulary', () => {
    // The label is exempt…
    expect(retired('Some screens call it your **Guardian recovery key**.')).toEqual([]);
    expect(retired('It is your **recovery (cold) key**, then **Private Key**.')).toEqual([]);
    // …the same words outside it are not, even in the same sentence…
    expect(retired('Keep your recovery key safe.')).toHaveLength(1);
    expect(retired('Some screens say **Guardian recovery key** for your recovery key.')).toHaveLength(1);
    // …and a bold run-in heading is prose, told apart by the colon or full stop
    // inside its bold that a label in house style never has.
    expect(retired('**Before you type your recovery key:** it is the master key.')).toHaveLength(1);
    expect(retired('**Never share your recovery key.**')).toHaveLength(1);
    expect(retired('**Keep your cold key offline:**')).toHaveLength(1);
    // The fee rule works the same way: the wallet's **Gas** label is quoted,
    // the word in prose is not, and "Vegas" is not the word.
    expect(retired('The receipt shows **Gas** as **Sponsored**.')).toEqual([]);
    expect(retired('Keep some ETH for gas. The withdrawal is gasless.')).toHaveLength(2);
    expect(retired('Las Vegas')).toEqual([]);
  });

  it('names the keys everyday, emergency and Guardian in every article, held-back ones included', () => {
    // helpCenterAllArticles, not helpCenterArticles: a held-back article is
    // one line away from publishing, so it has to comply before it gets there.
    for (const article of helpCenterAllArticles) {
      expect(retired(article.title), `${article.id} title`).toEqual([]);

      for (const platform of article.platforms) {
        const body = article.bodies[platform] as string;
        expect(retired(body), `${article.id} (${platform})`).toEqual([]);
      }
    }
  });

  it('is the vocabulary on the content-source pages too, so fidelity cannot pull it back', () => {
    // The articles are checked verbatim against content-source. Leaving the
    // retired terms there would make correcting an article fail the fidelity
    // check instead — the two files have to move together.
    expect(retired(extensionSource), 'content-source/extension.md').toEqual([]);
    expect(retired(mobileSource), 'content-source/mobile.md').toEqual([]);
  });

  it('is the vocabulary in the FAQ source too, for the same reason', () => {
    // The FAQ articles are held to tasks/faq/bread-faq-content.md byte for byte,
    // so a retired term left there would make correcting one of them fail the
    // FAQ fidelity check instead.
    expect(retired(faqSource), 'tasks/faq/bread-faq-content.md').toEqual([]);
  });

  it('is the vocabulary in the interface too, not only the articles', () => {
    // The contact form sits beside the Help Center and gives the same safety
    // advice, so it is held to the same words (the old feedback page's
    // "recovery key" was missed until 2026-10-01 because only this folder was read).
    const components = import.meta.glob<string>(['./*.tsx', '../contact/*.tsx'], {
      query: '?raw',
      import: 'default',
      eager: true
    });

    expect(Object.keys(components).length).toBeGreaterThan(0);
    expect(Object.keys(components), 'the contact form was moved or renamed').toContain('../contact/ContactPage.tsx');

    for (const [file, source] of Object.entries(components)) {
      expect(retired(source), file).toEqual([]);
    }
  });

  it('is the vocabulary in the glossary too', () => {
    // The glossary is where a reader looks these terms up, and none of the
    // checks above can see it: it is data in a .ts file. Read as raw source, as
    // the product-name check reads it, so a field or a comment added later is
    // covered without this test having to name it.
    const glossary = import.meta.glob<string>('./glossary.ts', {
      query: '?raw',
      import: 'default',
      eager: true
    });

    expect(Object.keys(glossary), 'glossary.ts was moved or renamed').toEqual(['./glossary.ts']);

    for (const [file, source] of Object.entries(glossary)) {
      expect(source.match(GENERIC_CRYPTOGRAPHY), 'the general cryptography definitions moved').toHaveLength(4);
      expect(retired(source.replace(GENERIC_CRYPTOGRAPHY, '')), file).toEqual([]);
    }
  });

  it('is the vocabulary in CLAUDE.md too, which names the retired terms only to retire them', () => {
    /*
     * CLAUDE.md states the standard, so it has to print the retired names, and
     * does so once: in the sentence Ivan approved on 2026-09-11, held here as a
     * second copy the way glossary.test.ts holds the approved glossary. The file
     * must still say it word for word, so the standard cannot be dropped or
     * weakened without a deliberate edit here too; a scan alone would pass a
     * file that had lost it. Everything else in the file is scanned.
     *
     * Read unwrapped: the file is hard-wrapped, and a line break between
     * "recovery" and "key" would otherwise hide one.
     */
    const VOCABULARY =
      'Use the house vocabulary for the account keys: everyday key (not "hot key" or "device key"), ' +
      'emergency key (not "cold key"), recovery phrase for the words that restore the wallet (not "recovery ' +
      'key" or "private key"; Ivan, 2026-10-01, matching the wallet), and Guardian key (it acknowledges state updates; it ' +
      'does not co-sign).';
    // The fee rule names "gas" to retire it, held the same way (Ivan, 2026-11-06).
    const FEE_VOCABULARY =
      'Say network fee, never "gas" or "gasless", on Miden and on every other network, and name the token ' +
      'it is paid in where that helps, such as ETH on Ethereum or USDC on Arc (Ivan, 2026-11-06: normal ' +
      "users don't understand gas).";
    const guide = claudeGuide.replace(/\s+/g, ' ');

    expect(guide.includes(VOCABULARY), 'CLAUDE.md no longer states the approved key vocabulary').toBe(true);
    expect(guide.includes(FEE_VOCABULARY), 'CLAUDE.md no longer states the network fee rule').toBe(true);
    expect(retired(guide.replace(VOCABULARY, '').replace(FEE_VOCABULARY, '')), 'CLAUDE.md').toEqual([]);
  });

  it('catches each retired name in every spelling, and leaves the recovery key alone', () => {
    const caught = [
      ['hot key', 'everyday key'],
      ['Hot-keys', 'everyday key'],
      ['cold key', 'emergency key'],
      ['coldkey', 'emergency key'],
      ['recovery key', 'recovery phrase'],
      ['Recovery Key', 'recovery phrase'],
      ['recovery-key', 'recovery phrase'],
      ['recovery keys', 'recovery phrase'],
      ['recovery\u00a0key', 'recovery phrase'],
      ['private key', 'recovery phrase'],
      ['Private Keys', 'recovery phrase'],
      ['device key', 'everyday key'],
      ['Device Keys', 'everyday key'],
      ['device-keys', 'everyday key'],
      ['devicekey', 'everyday key']
    ] as const;
    for (const [name, instead] of caught) {
      expect(retired(`Keep your ${name} safe.`), name).toEqual([`"${name}" — say "${instead}"`]);
    }

    // The words the site does use, the recovery phrase above all.
    for (const sentence of [
      'Keep your recovery phrase offline and never share it.',
      'Your seed phrase is your recovery phrase.',
      'Write down both recovery phrases.',
      'an everyday key on your device, an emergency key rebuilt from your recovery phrase, and the Guardian key',
      'Guardian keeps a backup so you can recover on another device.',
      'Press a hotkey to open search.'
    ]) {
      expect(retired(sentence), sentence).toEqual([]);
    }
  });
});

describe('quotation marks', () => {
  /*
   * There are none, by Ivan's call 2026-09-09. A UI label is bold, a word
   * being talked about rather than used is italic, and a concept is plain
   * text — so a straight double quote in an article is a label that never
   * got converted.
   *
   * Titles are checked with the bodies. They are escaped plain text, so
   * neither bold nor italic reaches them: the quotes there were simply
   * dropped, and this is what stops them coming back.
   *
   * Only the articles are scanned. content-source carries a provenance
   * header that quotes the Notion page it was read from, and that header is
   * never rendered; the fidelity check is what keeps the article bodies and
   * their source in step.
   */
  function quoted(text: string) {
    return text.match(/"[^"]*"/g) ?? [];
  }

  it('are absent from every article, held-back ones included', () => {
    for (const article of helpCenterAllArticles) {
      expect(quoted(article.title), `${article.id} title`).toEqual([]);

      for (const platform of article.platforms) {
        const body = article.bodies[platform] as string;
        expect(quoted(body), `${article.id} (${platform}) — bold a UI label, italicise a word-as-word`).toEqual([]);
      }
    }
  });
});

describe('a subcategory with nothing on the selected platform', () => {
  /*
   * Unreachable today: every subcategory has at least one article on both
   * platforms, so the empty branch in HelpCenter never renders. It becomes
   * reachable the moment content goes uneven — one extension-only article
   * added to a thin subcategory is enough — and an untested branch that only
   * fires on a content change is one that rots quietly until it fires.
   *
   * This is the logic the branch turns on, not the markup: there is no DOM
   * test stack here by Ivan's call, and Playwright cannot reach a state the
   * content cannot produce.
   */
  const extensionOnly = parseArticle(
    `---
id: extension-only
title: Extension only
mainCategory: getting-started
subcategory: setup-and-basic-use
platforms: [extension-desktop]
---

Only on the extension.`,
    'extension-only.md'
  );

  it('has no articles on the platform it does not declare', () => {
    expect(articlesFor([extensionOnly], 'setup-and-basic-use', 'extension-desktop')).toHaveLength(1);
    expect(articlesFor([extensionOnly], 'setup-and-basic-use', 'mobile')).toHaveLength(0);
  });

  it('still offers the platform choice, so the reader can see why it is empty', () => {
    // A subcategory that silently showed nothing, with no way to tell that the
    // other platform has pages, would read as a broken page rather than as an
    // answer. The tabs are what make the empty state legible.
    expect(subcategoryNeedsPlatformChoice([extensionOnly], 'setup-and-basic-use')).toBe(true);
  });

  it('is empty for a subcategory that has no articles at all', () => {
    expect(articlesFor([extensionOnly], 'guardian-protection', 'extension-desktop')).toHaveLength(0);
  });
});

describe('design tokens', () => {
  /*
   * Three of the four findings in the 2026-09-09 brand audit were the same
   * shape: a rule written and never wired up. --measure sat in the scale
   * unreferenced while article text ran to 88 characters; :focus-visible named
   * a root the home page does not use; the underline-on-hover rule named
   * .help-home-shell, a class that exists nowhere. A token defined and never
   * read is the cheapest of those to detect, so it is detected here.
   */
  /*
   * Read off disk. Vite's CSS pipeline intercepts a .css import in the node
   * test environment and returns an empty string for ?raw, ?inline and
   * import.meta.glob alike — measured, not assumed — so the bundler cannot
   * show us the source at all.
   */
  const cssDir = fileURLToPath(new URL('.', import.meta.url));
  const cssFiles = readdirSync(cssDir).filter(name => name.endsWith('.css'));
  const contactCss = readFileSync(fileURLToPath(new URL('../contact/contact.css', import.meta.url)), 'utf8');
  const allCss = `${cssFiles.map(name => readFileSync(join(cssDir, name), 'utf8')).join('\n')}\n${contactCss}`;

  it('are every one of them referenced somewhere', () => {
    expect(cssFiles.length).toBeGreaterThan(0);

    // Anywhere, not just at the start of a line. Anchoring to line starts let
    // a token declared inline — `.x { --never-read: red; }` — walk straight
    // past the guard, which a mutation caught. A reference reads `var(--x)`
    // and has no colon after the name, so this cannot mistake one for a
    // declaration.
    const defined = [...allCss.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(match => match[1] as string);
    expect(defined.length).toBeGreaterThan(20);

    const unused = [...new Set(defined)].filter(token => !allCss.includes(`var(${token})`));

    expect(unused, 'defined but never read — wire it up or delete it').toEqual([]);
  });
});

describe('the pre-commit filter', () => {
  /*
   * The filter decides whether the checks run at all, so it is the one piece
   * of logic whose failure hides every other failure. It has already been
   * wrong once: as an allowlist of extensions it omitted .css, and every
   * stylesheet-only commit this week skipped typecheck and unit tests
   * silently. One of those commits broke three Playwright cases.
   *
   * This runs the real script rather than a copy of its rules. A test that
   * reimplemented the predicate could agree with itself while disagreeing
   * with the hook, which is the failure it exists to prevent.
   */
  const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

  function wouldSkip(...paths: readonly string[]) {
    const result = spawnSync('bash', ['.githooks/skippable.sh', ...paths], { cwd: repoRoot });
    return result.status === 0;
  }

  it.each([
    ['a component', 'src/help-center/HelpCenter.tsx'],
    ['the entry point', 'src/main.tsx'],
    ['a stylesheet', 'src/help-center/help-center.css'],
    ['the token sheet', 'src/help-center/tokens.css'],
    ['the global sheet', 'src/styles.css'],
    ['an article body', 'src/help-center/content/02-how-do-i-create-a-bread-wallet.md'],
    ['a content source page', 'content-source/mobile.md'],
    ['the manifest', 'package.json'],
    ['the lockfile', 'yarn.lock'],
    ['the hook itself', '.githooks/pre-commit'],
    ['the filter itself', '.githooks/skippable.sh'],
    ['an e2e spec', 'e2e/navigation.spec.ts'],
    ['a font', 'src/help-center/assets/fonts/inter-latin-var.woff2'],
    ['a shipped article image', 'src/help-center/assets/faq/three-keys-always-in-control.png'],
    ['the FAQ source', 'tasks/faq/bread-faq-content.md'],
    ['a delivered FAQ image', 'tasks/faq/faq-images/three-keys-always-in-control.png'],
    ['the guidance file, which the terminology guard reads', 'CLAUDE.md']
  ])('runs the checks for %s', (_label, path) => {
    expect(wouldSkip(path), `${path} must not skip the checks`).toBe(false);
  });

  it('runs the checks when one shipping file is staged among docs', () => {
    expect(wouldSkip('tasks/todo.md', 'README.md', 'src/help-center/tokens.css')).toBe(false);
    expect(wouldSkip('tasks/notes.md', 'src/help-center/content/01-how-to-install-bread-wallet.md')).toBe(
      false
    );
    expect(wouldSkip('tasks/todo.md', 'tasks/faq/bread-faq-content.md')).toBe(false);
    expect(wouldSkip('README.md', 'CLAUDE.md')).toBe(false);
  });

  it('runs the checks when nothing is staged, rather than assuming there is nothing to do', () => {
    expect(wouldSkip()).toBe(false);
  });

  it.each([
    ['a task note', 'tasks/todo.md'],
    ['an audit report', 'tasks/brand-audit-2026-09-09.md'],
    ['a screenshot', 'tasks/brand-audit/home-1440.jpg'],
    ['the readme', 'README.md']
  ])('lets %s skip', (_label, path) => {
    expect(wouldSkip(path), `${path} should not need the checks`).toBe(true);
  });

  it('lets a set of docs skip together', () => {
    expect(wouldSkip('README.md', 'tasks/lessons.md', 'tasks/brand-audit/article-390.jpg')).toBe(true);
  });
});
