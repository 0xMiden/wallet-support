import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page, Route } from '@playwright/test';

/**
 * Bread Assistant in a real browser, built with it switched on
 * (playwright.ask.config.ts). The Worker is not running, so every test answers
 * /api/ask itself and can read what the page sent.
 */

interface Reply {
  readonly status: 'answer' | 'blocked';
  readonly answered?: boolean;
  readonly answer?: string;
  readonly sources?: readonly { id: string; title: string; href: string }[];
  readonly offerSupport?: boolean;
  readonly signature?: string;
}

const RESTORE: Reply = {
  status: 'answer',
  answered: true,
  answer: 'Have your recovery phrase ready. 1. Open Bread. 2. Select Recover your account. 3. Enter the words in order.',
  sources: [{
    id: 'how-do-i-restore-my-wallet-with-a-recovery-phrase',
    title: 'How do I restore my wallet with a recovery phrase?',
    href: '#security-and-recovery/how-do-i-restore-my-wallet-with-a-recovery-phrase'
  }],
  offerSupport: false,
  signature: 'signed-restore'
};

const UNCOVERED: Reply = {
  status: 'answer',
  answered: false,
  answer: "The Help Center doesn't cover staking on Solana.",
  sources: [],
  offerSupport: true,
  signature: 'signed-uncovered'
};

const GREETING: Reply = {
  status: 'answer',
  answered: false,
  answer: 'Hello! What would you like to know about Bread Wallet?',
  sources: [],
  offerSupport: false,
  signature: 'signed-greeting'
};

/** Answers /api/ask with the replies in turn, and keeps what the page sent. */
async function answer(page: Page, ...replies: Reply[]) {
  const sent: unknown[] = [];
  let next = 0;
  await page.route('**/api/ask', async (route: Route) => {
    sent.push(route.request().postDataJSON());
    const reply = replies[Math.min(next++, replies.length - 1)];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...reply, followUpsLeft: 30 }) });
  });
  return sent;
}

const PHRASE = 'abandon ability able about above absent absorb abstract absurd abuse access accident';
const ARTICLE = 'How do I restore my wallet with a recovery phrase?';
const DARK_RING = 'rgb(168, 74, 24)';

const launcher = (page: Page) => page.getByRole('button', { name: 'Ask a Question' });
const panel = (page: Page) => page.getByRole('dialog', { name: 'Ask a Question' });
const field = (page: Page) => panel(page).getByRole('textbox', { name: 'Your question' });

/**
 * Tabs through a modal: focus is always inside `selector`, or past its last
 * control on the browser's own toolbar (the page shows <body> focused then),
 * never on the page behind. Two rounds, so it comes back in after leaving.
 */
async function expectTabStaysIn(page: Page, selector: string, label: string) {
  let returned = 0;
  let left = false;
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    const where = await page.evaluate(sel => {
      const el = document.activeElement;
      if (!el || el === document.body) return 'browser';
      return el.closest(sel) ? 'inside' : `outside: ${el.outerHTML.slice(0, 80)}`;
    }, selector);
    expect(where, `${label}, Tab ${i + 1}`).toMatch(/^(inside|browser)$/);
    if (where === 'browser') left = true;
    else if (left) returned++;
  }
  expect(returned, `${label}: focus comes back into the panel`).toBeGreaterThan(0);
}

async function ask(page: Page, question: string) {
  await field(page).fill(question);
  await field(page).press('Enter');
  await expect(panel(page).locator('.help-ask-pending')).toHaveCount(0);
}

test('opens from the launcher with the field focused, and answers with steps and a source link', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');
  await launcher(page).click();

  await expect(panel(page)).toBeVisible();
  await expect(field(page)).toBeFocused();
  await expect(panel(page)).toContainText('Bread Assistant');
  await expect(panel(page)).toContainText('Never share your recovery phrase.');

  await ask(page, 'How do I restore my wallet?');
  const reply = panel(page).locator('.help-ask-answer').last();
  await expect(reply.locator('ol > li')).toHaveCount(3);
  await expect(reply.getByRole('link', { name: 'How do I restore my wallet with a recovery phrase?' }))
    .toHaveAttribute('href', '#security-and-recovery/how-do-i-restore-my-wallet-with-a-recovery-phrase');
  await expect(reply.getByRole('link', { name: /Contact Support/ })).toHaveCount(0);
});

test('offers Contact Support only for a Bread Wallet question it cannot answer', async ({ page }) => {
  await answer(page, GREETING, UNCOVERED);
  await page.goto('/');
  await launcher(page).click();

  await ask(page, 'hi');
  await expect(panel(page).getByRole('link', { name: /Contact Support/ })).toHaveCount(0);

  await ask(page, 'Can I stake on Solana?');
  await expect(panel(page).locator('.help-ask-answer').last().getByRole('link', { name: /Contact Support/ })).toBeVisible();
});

test('sends each earlier answer back with its signature', async ({ page }) => {
  const sent = await answer(page, RESTORE, GREETING);
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');
  await ask(page, 'And then?');

  expect(sent[1]).toMatchObject({
    messages: [
      { role: 'user', content: 'How do I restore my wallet?' },
      { role: 'assistant', content: RESTORE.answer, signature: 'signed-restore' },
      { role: 'user', content: 'And then?' }
    ]
  });
});

test('keeps a recovery phrase on the device: never sent, never shown, never announced', async ({ page }) => {
  const sent = await answer(page, GREETING);
  await page.goto('/');
  await launcher(page).click();

  await field(page).fill(`Is this right? ${PHRASE}`);
  await field(page).press('Enter');
  await expect(panel(page).getByRole('alert')).toContainText("so it wasn't sent");
  // Not a moment to send anyone anywhere: the notice says never to share it.
  await expect(panel(page).getByRole('alert').getByRole('link')).toHaveCount(0);
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(0);
  await expect(field(page)).toHaveValue('');
  await expect(panel(page).locator('.help-ask-log')).not.toContainText('abandon');
  expect(sent).toHaveLength(0);

  await ask(page, 'hi');
  expect((sent[0] as { messages: unknown[] }).messages).toEqual([{ role: 'user', content: 'hi' }]);
});

test('takes a question the server blocked off the screen and out of the conversation', async ({ page }) => {
  // The server checks again; this is the rare case it catches what the page did not.
  const sent = await answer(page, { status: 'blocked' }, GREETING);
  await page.goto('/');
  await launcher(page).click();

  await ask(page, 'Something the server refuses');
  await expect(panel(page).getByRole('alert')).toContainText("wasn't answered or kept");
  await expect(panel(page).getByRole('alert').getByRole('link')).toHaveCount(0);
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(0);

  await ask(page, 'hi');
  expect((sent[1] as { messages: unknown[] }).messages).toEqual([{ role: 'user', content: 'hi' }]);
});

test('minimise keeps the chat; End chat asks first, and only when there is something to lose', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');

  // Nothing to lose: the cross closes straight away.
  await launcher(page).click();
  await panel(page).getByRole('button', { name: 'End chat' }).click();
  await expect(panel(page)).toBeHidden();
  await expect(launcher(page)).toBeFocused();

  // Minimise keeps the conversation.
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');
  await panel(page).getByRole('button', { name: /Minimise/ }).click();
  await launcher(page).click();
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(1);

  // With a conversation, the cross asks. No (and Esc) keeps it.
  const endChat = panel(page).getByRole('button', { name: 'End chat' });
  await endChat.click();
  const confirm = page.getByRole('alertdialog', { name: 'End chat?' });
  await expect(confirm.getByRole('button', { name: 'No' })).toBeFocused();
  await confirm.getByRole('button', { name: 'No' }).click();
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(1);
  await expect(endChat).toBeFocused();

  await endChat.click();
  await page.keyboard.press('Escape');
  await expect(confirm).toHaveCount(0);
  await expect(panel(page)).toBeVisible();

  // Yes clears it, closes the panel, and a reopened panel starts fresh.
  await endChat.click();
  await confirm.getByRole('button', { name: 'Yes' }).click();
  await expect(panel(page)).toBeHidden();
  await launcher(page).click();
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(0);
});

test('puts the question back in the field when the assistant is unavailable', async ({ page }) => {
  await page.route('**/api/ask', route => route.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"unavailable"}' }));
  await page.goto('/');
  await launcher(page).click();

  await field(page).fill('How do I restore my wallet?');
  await field(page).press('Enter');
  await expect(panel(page).getByRole('alert')).toContainText("isn't available right now");
  await expect(panel(page).getByRole('alert').getByRole('link', { name: /Contact Support/ })).toHaveAttribute('href', '/contact');
  await expect(field(page)).toHaveValue('How do I restore my wallet?');
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(0);
});

test('says when a reader has asked a lot this hour, keeps the question, and links Contact Support', async ({ page }) => {
  await page.route('**/api/ask', route => route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"rate limited"}' }));
  await page.goto('/');
  await launcher(page).click();

  await field(page).fill('How do I restore my wallet?');
  await field(page).press('Enter');
  const notice = panel(page).getByRole('alert');
  await expect(notice).toContainText("You've asked a lot of questions in the last hour");
  await expect(notice.getByRole('link', { name: /Contact Support/ })).toHaveAttribute('href', '/contact');
  await expect(field(page)).toHaveValue('How do I restore my wallet?');
});

test('Esc minimises, keeps the chat, and returns focus to the launcher', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');

  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(launcher(page)).toBeFocused();
  await launcher(page).click();
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(1);
});

test('keeps the conversation when a cited article is opened', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');

  await panel(page).getByRole('link', { name: 'How do I restore my wallet with a recovery phrase?' }).click();
  await expect(page.locator('h1')).toHaveText('How do I restore my wallet with a recovery phrase?');
  await expect(panel(page)).toBeVisible();
  await expect(panel(page).locator('.help-ask-question')).toHaveCount(1);
});

test('on a phone the launcher is an icon with a name, and the panel fills the screen', async ({ page }) => {
  await answer(page, RESTORE);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const box = await launcher(page).boundingBox();
  expect(box!.width).toBeLessThanOrEqual(48);
  expect(Math.abs(box!.width - box!.height)).toBeLessThanOrEqual(1);

  await launcher(page).click();
  const sheet = await panel(page).boundingBox();
  expect(sheet).toMatchObject({ x: 0, y: 0, width: 390, height: 844 });

  // A source link steps aside on a phone, so the article is not hidden under the panel.
  await ask(page, 'How do I restore my wallet?');
  await panel(page).getByRole('link', { name: 'How do I restore my wallet with a recovery phrase?' }).click();
  await expect(panel(page)).toBeHidden();
  await expect(page.locator('h1')).toHaveText('How do I restore my wallet with a recovery phrase?');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the open panel and the End chat card pass axe', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');

  const panelAxe = await new AxeBuilder({ page }).include('.help-ask').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(panelAxe.violations.map(v => v.id)).toEqual([]);

  await panel(page).getByRole('button', { name: 'End chat' }).click();
  const cardAxe = await new AxeBuilder({ page }).include('.help-ask-confirm').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(cardAxe.violations.map(v => v.id)).toEqual([]);
});

test('a cited article opens without a reload, keeping the chat and the chosen platform', async ({ page }) => {
  // Opening an article clears a search (?q=), as every article link in the Help Center does; the platform stays.
  for (const start of ['/?platform=mobile', '/?q=restore']) {
    await answer(page, RESTORE);
    await page.goto(start);
    await page.evaluate(() => { (window as unknown as { marker: string }).marker = 'same page'; });
    await launcher(page).click();
    await ask(page, 'How do I restore my wallet?');

    await panel(page).getByRole('link', { name: ARTICLE }).click();
    // By role: while a search is showing, the page also holds the category view's heading, hidden.
    await expect(page.getByRole('heading', { level: 1, name: ARTICLE })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { marker?: string }).marker), start).toBe('same page');
    expect(new URL(page.url()).searchParams.get('platform'), start).toBe(new URL(start, 'http://x').searchParams.get('platform'));
    await expect(panel(page).locator('.help-ask-question')).toHaveCount(1);
    await page.unroute('**/api/ask');
  }
});

test('an arriving answer does not pull focus back from where the reader went', async ({ page }) => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/ask', async route => {
    await gate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...RESTORE, followUpsLeft: 30 }) });
  });
  await page.goto('/');
  await launcher(page).click();
  await field(page).fill('How do I restore my wallet?');
  await field(page).press('Enter');

  const elsewhere = page.locator('#help-center-content a[href^="#"]').first();
  await elsewhere.focus();
  release();
  await expect(panel(page).locator('.help-ask-pending')).toHaveCount(0);
  await expect(elsewhere).toBeFocused();
});

test('the darker focus ring shows on the header, answer links and the send button', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');
  const ring = () => page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineColor);

  await field(page).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(panel(page).getByRole('link', { name: ARTICLE })).toBeFocused();
  expect(await ring()).toBe(DARK_RING);

  await field(page).fill('And on my phone?');
  await page.keyboard.press('Tab');
  await expect(panel(page).getByRole('button', { name: 'Send question' })).toBeFocused();
  expect(await ring()).toBe(DARK_RING);

  await panel(page).getByRole('button', { name: 'End chat' }).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(panel(page).getByRole('button', { name: 'End chat' })).toBeFocused();
  expect(await ring()).toBe(DARK_RING);
});

test('where the panel fills the screen it is modal: Tab stays inside it', async ({ page }) => {
  for (const size of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    await answer(page, RESTORE);
    await page.setViewportSize(size);
    await page.goto('/');
    await launcher(page).click();
    await expect(panel(page)).toHaveAttribute('aria-modal', 'true');
    expect(await panel(page).boundingBox(), JSON.stringify(size)).toMatchObject({ x: 0, y: 0, ...size });

    // The article behind is out of reach: it, or an element around it, is inert.
    expect(await page.evaluate(() => !!document.getElementById('help-center-content')?.closest('[inert]'))).toBe(true);
    await expectTabStaysIn(page, '.help-ask', JSON.stringify(size));
    await page.keyboard.press('Escape');
    await expect(page.locator('[inert]').filter({ hasNot: page.locator('.help-ask') })).toHaveCount(0);
    await page.unroute('**/api/ask');
  }
});

test('on a wide screen the panel is not modal, except while End chat? is asked', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/');
  await launcher(page).click();
  await expect(panel(page)).toHaveAttribute('aria-modal', 'false');
  await ask(page, 'How do I restore my wallet?');

  await panel(page).getByRole('button', { name: 'End chat' }).click();
  await expect(panel(page)).toHaveAttribute('aria-modal', 'true');
  await expectTabStaysIn(page, '.help-ask-confirm', 'End chat?');
});

test('Back to top steps out while the panel is open', async ({ page }) => {
  await answer(page, RESTORE);
  await page.goto('/#security-and-recovery/how-do-i-restore-my-wallet-with-a-recovery-phrase');
  await page.mouse.wheel(0, 4000);
  const toTop = page.locator('.help-center-to-top');
  await expect(toTop).toHaveClass(/is-visible/);
  await launcher(page).click();
  await expect(toTop).toHaveCSS('visibility', 'hidden');
});

test('says busy when the hourly limit for everyone is reached, keeps the question, and links Contact Support', async ({ page }) => {
  await page.route('**/api/ask', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy"}' }));
  await page.goto('/');
  await launcher(page).click();
  await field(page).fill('How do I restore my wallet?');
  await field(page).press('Enter');
  const notice = panel(page).getByRole('alert');
  await expect(notice).toContainText('is busy right now');
  await expect(notice.getByRole('link', { name: /Contact Support/ })).toHaveAttribute('href', '/contact');
  await expect(notice.getByRole('link', { name: /Contact Support/ })).toHaveAttribute('target', '_blank');
  await expect(field(page)).toHaveValue('How do I restore my wallet?');
});

test.describe('the daily limit, read in Tokyo', () => {
  // A zone with no daylight saving, so 00:00 UTC is 9:00 AM on every date.
  test.use({ timezoneId: 'Asia/Tokyo', locale: 'en-US' });

  test('says the assistant is done for today and when it is back, in the reader\'s own time', async ({ page }) => {
    const now = new Date();
    const until = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
    await page.route('**/api/ask', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'busy', until }) }));
    await page.goto('/');
    await launcher(page).click();
    await field(page).fill('How do I restore my wallet?');
    await field(page).press('Enter');
    const notice = panel(page).getByRole('alert');
    await expect(notice).toContainText(/Bread Assistant has answered all the questions it can for today\. It's back at 9:00\sAM\. Until then, search the Help Center or contact support\./);
    await expect(notice.getByRole('link', { name: /Contact Support/ })).toHaveAttribute('href', '/contact');
    await expect(field(page)).toHaveValue('How do I restore my wallet?');
  });

  test('falls back to plain busy when the time is not within the coming day', async ({ page }) => {
    await page.route('**/api/ask', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy","until":"2001-01-01T00:00:00.000Z"}' }));
    await page.goto('/');
    await launcher(page).click();
    await field(page).fill('How do I restore my wallet?');
    await field(page).press('Enter');
    await expect(panel(page).getByRole('alert')).toContainText('is busy right now');
  });
});

test('a conversation the server no longer accepts ends cleanly instead of asking to retry', async ({ page }) => {
  let n = 0;
  await page.route('**/api/ask', route => (n++ === 0
    ? route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...RESTORE, followUpsLeft: 30 }) })
    : route.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"bad conversation"}' })));
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');
  await ask(page, 'And then?');

  await expect(panel(page).getByRole('status')).toContainText("This chat can't continue. End it to start a new one");
  await expect(field(page)).toBeDisabled();
  await expect(panel(page).getByRole('button', { name: 'End chat' })).toBeFocused();
  await expect(panel(page).getByText('Shorten it')).toHaveCount(0);
});

test('at the last follow-up the limit is announced and End chat takes focus', async ({ page }) => {
  await page.route('**/api/ask', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ...RESTORE, followUpsLeft: 0 }) }));
  await page.goto('/');
  await launcher(page).click();
  await ask(page, 'How do I restore my wallet?');

  await expect(panel(page).getByRole('status')).toContainText('That is the limit for this conversation');
  await expect(field(page)).toBeDisabled();
  await expect(panel(page).getByRole('button', { name: 'End chat' })).toBeFocused();

  // Reopened at the limit, focus lands on End chat, not on the disabled field.
  await page.keyboard.press('Escape');
  await launcher(page).click();
  await expect(panel(page).getByRole('button', { name: 'End chat' })).toBeFocused();
});

test('ending the chat stops an answer still on its way', async ({ page }) => {
  const requests: import('@playwright/test').Request[] = [];
  await page.route('**/api/ask', async route => { requests.push(route.request()); /* never answered */ });
  await page.goto('/');
  await launcher(page).click();
  await field(page).fill('How do I restore my wallet?');
  await field(page).press('Enter');
  await expect.poll(() => requests.length).toBe(1);

  const failed = page.waitForEvent('requestfailed', request => request.url().endsWith('/api/ask'));
  await panel(page).getByRole('button', { name: 'End chat' }).click();
  await page.getByRole('alertdialog', { name: 'End chat?' }).getByRole('button', { name: 'Yes' }).click();
  expect((await failed).failure()).not.toBeNull();
});

test('the header search points to the assistant only on pages that have it', async ({ page }) => {
  await page.goto('/topics');
  await page.getByRole('button', { name: 'Search the Help Center' }).click();
  await page.getByRole('combobox').fill('zzqx');
  await expect(page.getByRole('dialog')).toContainText('No articles match “zzqx”. Try another word.');
  await expect(page.getByRole('dialog')).not.toContainText('Bread Assistant');

  await page.goto('/');
  await page.getByRole('button', { name: 'Search the Help Center' }).click();
  await page.getByRole('combobox').fill('zzqx');
  await expect(page.getByRole('dialog')).toContainText('or ask Bread Assistant');
});

test('the question box has an edge you can see, which turns orange while you type', async ({ page }) => {
  await page.goto('/');
  await launcher(page).click();
  const box = panel(page).locator('.help-ask-form');

  await panel(page).getByRole('button', { name: 'End chat' }).focus();
  await expect(box).toHaveCSS('border-top-color', 'rgb(148, 148, 148)');
  await field(page).focus();
  await expect(box).toHaveCSS('border-top-color', DARK_RING);
});
