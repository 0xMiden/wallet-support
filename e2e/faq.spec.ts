import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * The FAQ articles, the way a reader meets them: main categories reached from
 * the home page, diagrams inside the reading column, and references that are
 * links to the articles they name.
 */

const TITLE = '#help-center-category-title';
const BODY = '.help-center-article-body';

// By its title: "Earn" alone would also match the Guardian card's "Learn".
const homeCard = (page: Page, title: string) =>
  page.locator('.help-home-card').filter({
    has: page.locator('.help-home-card-title', { hasText: new RegExp(`^${title}$`) })
  });

test('the Crosschain and Earn cards each open their own subcategory, and the sidebar reaches Earn', async ({
  page
}) => {
  await page.goto('/');
  await homeCard(page, 'Crosschain').click();

  await expect(page).toHaveURL(/#moving-across-chains$/);
  await expect(page.locator(TITLE)).toHaveText('Moving across chains');
  await expect(page.locator('.help-center-card-link')).toHaveText([
    'Can I send funds to another blockchain?',
    'What is the difference between the Fast and Slow routes?',
    'Can I swap tokens across chains?',
    'What is the Partner Mainnet deposit limit?',
    'Which bridge networks and tokens can I use?',
    'How do I send funds from Bread to another blockchain?',
    'Which wallets can I use to add funds to Bread from another blockchain?',
    'How do I move funds across chains with NEAR Intents?',
    'How do I add funds without connecting a wallet?'
  ]);

  // Earn is a group of its own, so its row is reached through its heading. A
  // heading is a toggle: if the group was already open, the click closed it.
  const tree = page.getByRole('navigation', { name: 'Help Center categories' });
  const earnHeading = tree.getByRole('button', { name: 'Earn', exact: true });
  const earningYield = tree.locator('a[href="#earn"]');
  await earnHeading.click();
  if (!(await earningYield.isVisible())) await earnHeading.click();
  await earningYield.click();

  await expect(page).toHaveURL(/#earn$/);
  await expect(page.locator(TITLE)).toHaveText('Earning yield');
  await expect(page.locator('.help-center-card-link')).toHaveText([
    'Can I earn yield in Bread?',
    'Are my funds private while they earn?',
    'What do I need before I can use Earn?',
    'How do I deposit into Earn?',
    'How do I check my Earn position?',
    'How do I withdraw from Earn?',
    'Can I withdraw part of my position?',
    'What does it cost to use Earn?',
    'What should I do if an Earn deposit or withdrawal fails?',
    'Do I keep my Earn position if I restore my wallet?',
    'Do spending limits apply to Earn deposits?',
    'What happens to my funds if an Earn deposit fails?'
  ]);

  await page.goto('/');
  await homeCard(page, 'Earn').click();
  await expect(page).toHaveURL(/#earn$/);
  await expect(page.locator(TITLE)).toHaveText('Earning yield');
});

test('Activity and transaction status still routes, with its FAQ articles after the first', async ({ page }) => {
  await page.goto('/#activity-and-transaction-status');

  await expect(page.locator(TITLE)).toHaveText('Activity and transaction status');
  await expect(page.locator('.help-center-card-link')).toHaveText([
    'What is delegated proof generation?',
    'How do I accept a pending transfer?',
    'What is local proving?'
  ]);
});

test('the Swap card opens Swapping tokens, with every swap article', async ({ page }) => {
  await page.goto('/');
  await homeCard(page, 'Swap').click();

  await expect(page).toHaveURL(/#swapping-tokens$/);
  await expect(page.locator(TITLE)).toHaveText('Swapping tokens');
  await expect(page.locator('.help-center-card-link')).toHaveText([
    'What should I check before a Swap?',
    'What is the minimum amount I can swap?',
    'Why did my swap come back unfilled?',
    'Why is my swap blocked by a pending transaction?',
    'Why is Swap unavailable?',
    'How long does a swap take?',
    'How does slippage work on a swap?',
    'What fees do I pay on a swap?',
    'How do I cancel a swap?',
    'Why does my swap say Payout stuck?',
    "Why can't I select a token in Swap?",
    'How do I swap tokens in Bread?'
  ]);
});

test('an address from before an article moved opens it, and the address is corrected', async ({ page }) => {
  const title = 'What should I check before a Swap?';
  // A bookmark from before 66 moved to Swap opens the article, on arrival.
  await page.goto('/?platform=mobile#moving-across-chains/what-should-i-check-before-a-swap');
  await expect(page.locator(TITLE)).toHaveText(title);
  await expect(page).toHaveURL(/\?platform=mobile#swapping-tokens\/what-should-i-check-before-a-swap$/);
  await expect(page.locator('a[href="#swapping-tokens"][aria-current]')).toHaveCount(1);

  // Followed from another page, it does the same, and Back still leads back.
  await page.goto('/?platform=mobile#earn');
  await page.evaluate(() => { window.location.hash = '#moving-across-chains/what-should-i-check-before-a-swap'; });
  await expect(page.locator(TITLE)).toHaveText(title);
  await expect(page).toHaveURL(/\?platform=mobile#swapping-tokens\/what-should-i-check-before-a-swap$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?platform=mobile#earn$/);
  await expect(page.locator(TITLE)).toHaveText('Earning yield');
});

test('each Swap warning leads to its own FAQ and Contact Support', async ({ page }) => {
  const pendingTitle = 'Why is my swap blocked by a pending transaction?';
  await page.goto(`/?q=${encodeURIComponent('Wait for your pending transaction to finish before swapping.')}`);
  await page.getByRole('link', { name: pendingTitle, exact: true }).click();
  await expect(page).toHaveURL(/#swapping-tokens\/why-is-my-swap-blocked-by-a-pending-transaction$/);
  await expect(page.locator(TITLE)).toHaveText(pendingTitle);
  await expect(page.locator(BODY)).toContainText('Wait for your pending transaction to finish before swapping');

  await page.setViewportSize({ width: 390, height: 844 });
  const payoutTitle = 'Why does my swap say Payout stuck?';
  await page.goto('/?platform=mobile&q=Payout%20stuck');
  await page.getByRole('link', { name: payoutTitle, exact: true }).click();
  await expect(page).toHaveURL(/\?platform=mobile#swapping-tokens\/why-does-my-swap-say-payout-stuck$/);
  await expect(page.locator(TITLE)).toHaveText(payoutTitle);
  await expect(page.locator(BODY)).toContainText('Retry payout');
  await page.locator(BODY).getByRole('link', { name: 'Contact Support' }).first().click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole('heading', { name: 'Send us your concerns or feedback' })).toBeVisible();
});

for (const { route, alt } of [
  { route: '/#earn/are-my-funds-private-while-they-earn', alt: 'Earn across the privacy line' }
]) {
  test(`the "${alt}" diagram renders inside its article`, async ({ page }) => {
    await page.goto(route);

    const image = page.locator(`${BODY} figure img`);
    await expect(image).toHaveCount(1);
    await expect(image).toHaveAttribute('alt', alt);

    // Lazy, so it loads once it is near the viewport.
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((element: HTMLImageElement) => (element.complete ? element.naturalWidth : 0)))
      .toBe(1024);

    // Inside the reading column, never wider than it.
    const [imageBox, bodyBox] = await Promise.all([image.boundingBox(), page.locator(BODY).boundingBox()]);
    expect(imageBox?.width).toBeGreaterThan(0);
    expect(imageBox?.width ?? Infinity).toBeLessThanOrEqual((bodyBox?.width ?? 0) + 0.5);
  });
}

test('at phone width a diagram opens full size in a new tab', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#earn/are-my-funds-private-while-they-earn');

  const link = page.getByRole('link', { name: 'Open diagram full size: Earn across the privacy line' });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeVisible();
  await expect(link.getByText('Open diagram full size')).toBeVisible();
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');

  // It points at the image the article shows, and that address serves it.
  const href = (await link.getAttribute('href')) ?? '';
  await expect(link.locator('img')).toHaveAttribute('src', href);
  const response = await page.request.get(href);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/png');

  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await expect(popup).toHaveURL(new URL(href, page.url()).href);
});

test('a See reference is a link to the article it names, in the same tab', async ({ page }) => {
  await page.goto('/#moving-across-chains/can-i-send-funds-to-another-blockchain');

  const reference = page.locator(`${BODY} a`, {
    hasText: 'What is the difference between the Fast and Slow routes?'
  });
  await expect(reference).not.toHaveAttribute('target');
  await reference.click();

  await expect(page).toHaveURL(
    /#moving-across-chains\/what-is-the-difference-between-a-solver-route-and-a-canonical-bridge$/
  );
  await expect(page.locator(TITLE)).toHaveText(
    'What is the difference between the Fast and Slow routes?'
  );
});

test('a reference to an article with platform variants keeps the platform being read', async ({ page }) => {
  await page.goto('/?platform=mobile#setup-and-basic-use/what-is-bread-wallet');

  await page.locator(`${BODY} a`, { hasText: 'How to install Bread' }).click();

  await expect(page).toHaveURL(/\?platform=mobile#setup-and-basic-use\/how-to-install-bread-wallet$/);
  await expect(page.locator(TITLE)).toHaveText('How to install Bread');
  await expect(page.locator(BODY)).toContainText('Tap Get or Install');
});
