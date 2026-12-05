import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

/**
 * Bread Assistant ships switched off. This suite runs on the normal build, so
 * if VITE_ASK_ENABLED were ever left on (an env file, a CI variable), these
 * fail before the assistant reaches visitors.
 */

test('the shipped build has no assistant, and nothing points to one', async ({ page }) => {
  for (const path of ['/', '/#security-and-recovery/how-do-i-restore-my-wallet-with-a-recovery-phrase']) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask a Question' }), path).toHaveCount(0);
    await expect(page.locator('.help-ask, .help-ask-launcher'), path).toHaveCount(0);
  }

  // The search's no-results message mentions the assistant only when it exists.
  await page.goto('/');
  await page.getByRole('button', { name: 'Search the Help Center' }).click();
  await page.getByRole('combobox').fill('zzqx');
  await expect(page.getByRole('dialog')).toContainText('No articles match “zzqx”. Try another word.');
  await expect(page.getByRole('dialog')).not.toContainText('Bread Assistant');
});

/**
 * The page above could pass while the assistant's code still ships unused. So
 * the built files themselves are read: no script or stylesheet may carry the
 * assistant's styles, its endpoint, its name or its recovery-phrase wordlist,
 * and its article set is not written. (dist/ is what `yarn build` made for this
 * suite, the same files a deploy uploads.)
 */
test('the shipped build carries none of the assistant: no code, styles, wordlist or article set', () => {
  const dist = fileURLToPath(new URL('../dist/', import.meta.url));
  const assets = readdirSync(join(dist, 'assets')).filter(file => /\.(js|css)$/.test(file));
  expect(assets.length).toBeGreaterThan(0);
  for (const file of assets) {
    const text = readFileSync(join(dist, 'assets', file), 'utf8');
    for (const marker of ['help-ask', '/api/ask', 'Bread Assistant', 'Ask a Question']) {
      expect(text, `${file}: ${marker}`).not.toContain(marker);
    }
    // The BIP-39 list the assistant checks questions against starts with "abandon" and ends with "zoo".
    expect(/["'`]abandon["'`]/.test(text) && /["'`]zoo["'`]/.test(text), `${file}: wordlist`).toBe(false);
  }
  expect(readdirSync(dist)).not.toContain('ask-corpus.json');
});
