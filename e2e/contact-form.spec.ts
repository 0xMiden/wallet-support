import { expect, test } from '@playwright/test';
import type { Page, Request, Route } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const ENDPOINT = 'https://contact.miden.xyz/';

/** Answers for the contact Worker, which does not exist in the test run. */
async function worker(page: Page, status: number, body: unknown): Promise<Request[]> {
  const requests: Request[] = [];
  await page.route(ENDPOINT, async route => {
    requests.push(route.request());
    await route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
  return requests;
}

/** The token Cloudflare's always-pass test site key issues (playwright.config.ts). */
const TEST_TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const token = (page: Page) => page.locator('.contact-turnstile input[name="cf-turnstile-response"]');

async function fillRequired(page: Page, verified = true) {
  await page.getByLabel('Feedback type').selectOption('bug');
  await page.locator('#contact-title').fill('Send button stays grey');
  await page.getByLabel('Description', { exact: false }).first().fill('After entering an amount the Send button never turns orange.');
  await page.getByLabel('Platform').selectOption('ios');
  await page.getByLabel('Network').selectOption('mainnet');
  await page.locator('#contact-email').fill('user@example.com');
  if (verified) await expect(token(page)).toHaveValue(TEST_TOKEN);
}

for (const width of [1440, 390]) {
  test(`${width}px: the contact form meets WCAG AA and fits the screen`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');
    await expect(page.getByRole('heading', { name: 'Send us your concerns or feedback', level: 1 })).toBeVisible();
    // The widget loaded under the site's CSP: a blocked script or frame would log an error.
    await expect(token(page)).toHaveValue(TEST_TOKEN);
    await page.evaluate(() => document.fonts.ready);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

/*
 * A field's edge is what shows where to click, so it must reach WCAG 2.1's 3:1 for a control's
 * boundary (1.4.11) against both colours it separates: the field's own fill, and whatever the field
 * sits on, the card or the Bug details box. Axe does not measure this. The fields once had an edge
 * of 1.25:1 that disappeared into the card on many screens.
 */
for (const width of [1440, 390]) {
  test(`${width}px: every field's edge stands out at 3:1 from its fill and from what it sits on`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');
    const fields = await page.locator(".contact-form .contact-field :is(input:not([type='file']), select, textarea)").evaluateAll(elements => {
      type Rgba = [number, number, number, number];
      const parse = (value: string): Rgba => {
        const [r = 0, g = 0, b = 0, a = 1] = (value.match(/[\d.]+/g) ?? []).map(Number);
        return [r, g, b, a];
      };
      const over = ([r, g, b, a]: Rgba, [br, bg, bb]: Rgba): Rgba =>
        [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a), 1];
      /** The opaque colour behind an element: its ancestors' backgrounds, laid over the page's white. */
      const behind = (element: Element | null): Rgba => {
        const layers: Rgba[] = [];
        for (let node = element; node; node = node.parentElement) {
          const layer = parse(getComputedStyle(node).backgroundColor);
          if (layer[3] > 0) layers.push(layer);
          if (layer[3] === 1) break;
        }
        return layers.reverse().reduce((base, layer) => over(layer, base), [255, 255, 255, 1] as Rgba);
      };
      const luminance = ([r, g, b]: Rgba) => {
        const linear = (c: number) => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
      };
      const ratio = (x: Rgba, y: Rgba) => {
        const [high, low] = [luminance(x), luminance(y)].sort((p, q) => q - p) as [number, number];
        return Math.round(((high + 0.05) / (low + 0.05)) * 100) / 100;
      };
      return elements.map(element => {
        const style = getComputedStyle(element);
        const backdrop = behind(element.parentElement);
        const edge = over(parse(style.borderTopColor), backdrop);
        const fill = over(parse(style.backgroundColor), backdrop);
        return { id: element.id, width: style.borderTopWidth, againstFill: ratio(edge, fill), againstBackdrop: ratio(edge, backdrop) };
      });
    });
    expect(fields).toHaveLength(11);
    for (const field of fields) {
      expect(field.width, field.id).not.toBe('0px');
      expect(field.againstFill, `${field.id} edge against its fill`).toBeGreaterThanOrEqual(3);
      expect(field.againstBackdrop, `${field.id} edge against what it sits on`).toBeGreaterThanOrEqual(3);
    }
  });
}

test('the form asks the approved questions, in the approved order', async ({ page }) => {
  await page.goto('/contact');
  const labels = await page.locator('.contact-form .contact-field > label').allTextContents();
  expect(labels).toEqual([
    'Title *', 'Feedback type *', 'Platform *', 'Network *', 'Description *',
    'Email *', 'Telegram handle (optional)', 'App version', 'Screenshot or video (optional)',
    'Steps to reproduce', 'Expected result', 'Actual result'
  ]);
  expect(await page.getByLabel('Feedback type').locator('option:not([disabled])').allTextContents()).toEqual(['Bug', 'Feature', 'Suggestion', 'General']);
  expect(await page.getByLabel('Platform').locator('option').allTextContents()).toEqual(['Select platform', 'iOS', 'Android', 'Chrome extension']);
  expect(await page.getByLabel('Network').locator('option').allTextContents()).toEqual(['Select network', 'Mainnet', 'Testnet']);
});

test('a sent report reaches the Worker and the page confirms it', async ({ page }) => {
  const requests = await worker(page, 200, { ok: true });
  await page.goto('/contact');
  await fillRequired(page);
  await page.getByLabel('Platform').selectOption('ios');
  await page.locator('#contact-email').fill('user@example.com');
  await page.getByLabel('Telegram handle (optional)').fill('@bread_user');
  await page.getByLabel('Screenshot or video (optional)').setInputFiles('public/bread-wallet-og.png');
  await page.getByRole('button', { name: 'Submit feedback' }).click();

  const sent = page.getByRole('heading', { name: 'Sent. Thanks for your feedback.' });
  await expect(sent).toBeVisible();
  await expect(sent).toBeFocused();
  await expect(page.getByText("We'll reply to user@example.com.")).toBeVisible();
  await expect(page.getByText("If you don't see our email in your inbox, please check your spam folder.")).toBeVisible();
  await expect(page.getByRole('note')).toHaveText("Never share your recovery phrase or signing keys. We'll never ask for them.");

  expect(requests).toHaveLength(1);
  const body = requests[0]!.postData() ?? '';
  for (const field of ['name="type"\r\n\r\nbug', 'name="platform"\r\n\r\nios', 'name="email"\r\n\r\nuser@example.com', 'name="telegram"\r\n\r\n@bread_user', 'filename="bread-wallet-og.png"', `name="cf-turnstile-response"\r\n\r\n${TEST_TOKEN}`]) {
    expect(body).toContain(field);
  }
  expect(body).toContain('name="website"\r\n\r\n\r\n');

  await page.getByRole('button', { name: 'Send another report' }).click();
  await expect(page.locator('#contact-title')).toHaveValue('');
  await expect(page.locator('#contact-telegram')).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'Send us your concerns or feedback', level: 1 })).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`${width}px: once sent, the confirmation stands alone, centred, as the page's heading`, async ({ page }) => {
    await worker(page, 200, { ok: true });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');
    await fillRequired(page);
    // Long enough to wrap at 390px, where it must not push the page sideways.
    await page.locator('#contact-email').fill('someone.with.a.really.long.mailbox.name@support.example.com');
    await page.getByRole('button', { name: 'Submit feedback' }).click();

    await expect(page.getByRole('heading', { name: 'Sent. Thanks for your feedback.', level: 1 })).toBeFocused();
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.contact-intro')).toHaveCount(0);
    // Sent from the bottom of a long form, the page comes back to the top, clear of the sticky header.
    const view = await page.evaluate(() => ({
      scrollY: window.scrollY,
      headingTop: document.querySelector('.contact-sent h1')!.getBoundingClientRect().top,
      headerBottom: document.querySelector('.public-header')!.getBoundingClientRect().bottom
    }));
    expect(view.scrollY).toBe(0);
    expect(view.headingTop).toBeGreaterThan(view.headerBottom);

    // The heading, the reply and spam-folder lines, the safety note and the button each sit on
    // the page's centre line, text centred.
    const parts = await page.locator('.contact-sent > *').evaluateAll(elements => elements.map(element => {
      const box = element.getBoundingClientRect();
      return {
        tag: element.tagName,
        offCentre: Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2),
        textAlign: getComputedStyle(element).textAlign
      };
    }));
    expect(parts.map(part => part.tag)).toEqual(['H1', 'P', 'P', 'DIV', 'BUTTON']);
    for (const part of parts) {
      expect(part.offCentre, part.tag).toBeLessThanOrEqual(1);
      expect(part.textAlign, part.tag).toBe('center');
    }

    await page.evaluate(() => document.fonts.ready);
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

// /feedback is the form's old address and opens the same form (publicRoute.ts), under its own
// policy (security-headers.ts). A report sent from there must reach the Worker too.
test('a report sent from the old /feedback address reaches the Worker', async ({ page }) => {
  const requests = await worker(page, 200, { ok: true });
  await page.goto('/feedback');
  await fillRequired(page);
  await page.getByRole('button', { name: 'Submit feedback' }).click();

  await expect(page.getByRole('heading', { name: 'Sent. Thanks for your feedback.' })).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]!.postData()).toContain(`name="cf-turnstile-response"\r\n\r\n${TEST_TOKEN}`);
});

test('a refused report keeps what was typed and says what to fix', async ({ page }) => {
  await worker(page, 422, { ok: false, error: 'secret' });
  await page.goto('/contact');
  await fillRequired(page);
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('recovery phrase or key');
  await expect(alert).toBeFocused();
  await expect(page.locator('#contact-title')).toHaveValue('Send button stays grey');
});

test('a failed send says so and nothing is lost', async ({ page }) => {
  await page.route(ENDPOINT, route => route.abort());
  await page.goto('/contact');
  await fillRequired(page);
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  await expect(page.getByRole('alert')).toContainText("Your report wasn't sent.");
  await expect(page.locator('#contact-title')).toHaveValue('Send button stays grey');
});

test('a failed or expired verification keeps the draft, and a retry sends with a fresh token', async ({ page }) => {
  const answers = [{ status: 403, body: { ok: false, error: 'bot_check' } }, { status: 200, body: { ok: true } }];
  const requests: Request[] = [];
  await page.route(ENDPOINT, async route => {
    requests.push(route.request());
    const { status, body } = answers[requests.length - 1]!;
    await route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
  await page.goto('/contact');
  await fillRequired(page);
  const firstWidget = await token(page).getAttribute('id');
  await page.getByRole('button', { name: 'Submit feedback' }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toHaveText("Verification didn't finish. Send again in a moment. What you entered is still here.");
  await expect(alert).toBeFocused();
  await expect(page.locator('#contact-title')).toHaveValue('Send button stays grey');
  // A token works once: the widget was rendered again and issued a new one.
  await expect(token(page)).toHaveValue(TEST_TOKEN);
  expect(await token(page).getAttribute('id')).not.toBe(firstWidget);
  await expect(token(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Submit feedback' }).click();
  await expect(page.getByRole('heading', { name: 'Sent. Thanks for your feedback.' })).toBeVisible();
  expect(requests).toHaveLength(2);
  for (const request of requests) expect(request.postData()).toContain(`name="cf-turnstile-response"\r\n\r\n${TEST_TOKEN}`);
});

test('without a token nothing is sent, and the widget loads again for a retry', async ({ page }) => {
  const requests = await worker(page, 200, { ok: true });
  const blocked = (route: Route) => route.abort();
  await page.route('https://challenges.cloudflare.com/**', blocked);
  await page.goto('/contact');
  await fillRequired(page, false);
  await page.getByRole('button', { name: 'Submit feedback' }).click();

  await expect(page.getByRole('alert')).toContainText("Verification didn't finish.");
  await expect(page.locator('#contact-title')).toHaveValue('Send button stays grey');
  expect(requests).toHaveLength(0);

  await page.unroute('https://challenges.cloudflare.com/**', blocked);
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  await expect(token(page)).toHaveValue(TEST_TOKEN);
  expect(requests).toHaveLength(0);
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  await expect(page.getByRole('heading', { name: 'Sent. Thanks for your feedback.' })).toBeVisible();
  expect(requests).toHaveLength(1);
});

test('the hidden widget leaves the approved spacing above the button', async ({ page }) => {
  await page.goto('/contact');
  await expect(token(page)).toHaveValue(TEST_TOKEN);
  const gaps = await page.evaluate(() => {
    const bug = document.querySelector('.contact-bug')!.getBoundingClientRect();
    const button = document.querySelector('.contact-submit')!.getBoundingClientRect();
    const card = getComputedStyle(document.querySelector('.contact-card')!).rowGap;
    return { between: button.top - bug.bottom, gap: parseFloat(card) };
  });
  expect(gaps.between).toBe(gaps.gap);
});

test('the browser requires the required fields before sending', async ({ page }) => {
  const requests = await worker(page, 200, { ok: true });
  await page.goto('/contact');
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  expect(requests).toHaveLength(0);
  expect(await page.getByLabel('Feedback type').evaluate(el => (el as HTMLSelectElement).validity.valid)).toBe(false);
});

/*
 * Email sits beside the Telegram handle, and App version beside the attachment, in rows of two
 * from 620px; below that every field stacks. Checked on both sides of each of the form's
 * breakpoints (620 and 740), and of 900, where the page's header changes.
 */
for (const width of [1440, 901, 900, 741, 740, 739, 621, 620, 619, 390]) {
  test(`${width}px: Email and Telegram handle share a row, with App version and the attachment below`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/contact');
    const box = await page.evaluate(() => Object.fromEntries(['email', 'telegram', 'version', 'screenshot'].map(name => {
      const field = document.getElementById(`contact-${name}`)!.closest('.contact-field')!.getBoundingClientRect();
      return [name, { top: Math.round(field.top), left: Math.round(field.left), right: Math.round(field.right), bottom: Math.round(field.bottom) }];
    })));
    if (width >= 620) {
      expect(box.telegram.top).toBe(box.email.top);
      expect(box.telegram.left).toBeGreaterThan(box.email.right);
      expect(box.screenshot.top).toBe(box.version.top);
      expect(box.screenshot.left).toBeGreaterThan(box.version.right);
      // The two rows share their columns.
      expect(box.version.left).toBe(box.email.left);
      expect(box.screenshot.left).toBe(box.telegram.left);
      expect(box.version.top).toBeGreaterThan(Math.max(box.email.bottom, box.telegram.bottom));
    } else {
      expect(box.telegram.top).toBeGreaterThan(box.email.bottom);
      expect(box.version.top).toBeGreaterThan(box.telegram.bottom);
      expect(box.screenshot.top).toBeGreaterThan(box.version.bottom);
      for (const name of ['telegram', 'version', 'screenshot'] as const) expect(box[name].left).toBe(box.email.left);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('a Telegram handle the Worker rejects is marked and focused, and the report still sends without one', async ({ page }) => {
  const answers = [{ status: 400, body: { ok: false, error: 'invalid', field: 'telegram' } }, { status: 200, body: { ok: true } }];
  const requests: Request[] = [];
  await page.route(ENDPOINT, async route => {
    requests.push(route.request());
    const { status, body } = answers[requests.length - 1]!;
    await route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
  });
  await page.goto('/contact');
  await fillRequired(page);
  const telegram = page.locator('#contact-telegram');
  await telegram.fill('@abc');
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  await expect(telegram).toBeFocused();
  await expect(telegram).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('alert')).toHaveText('Check Telegram handle and send again.');

  // Optional: cleared, the report goes without it.
  await telegram.fill('');
  await expect(token(page)).toHaveValue(TEST_TOKEN);
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  await expect(page.getByRole('heading', { name: 'Sent. Thanks for your feedback.' })).toBeVisible();
  expect(requests[1]!.postData()).toContain('name="telegram"\r\n\r\n\r\n');
});

test('a field the Worker rejects is marked, described and focused', async ({ page }) => {
  await worker(page, 400, { ok: false, error: 'invalid', field: 'email' });
  await page.goto('/contact');
  await fillRequired(page);
  await page.locator('#contact-email').fill('user@example.com');
  await page.getByRole('button', { name: 'Submit feedback' }).click();
  const email = page.locator('#contact-email');
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAttribute('aria-describedby', 'contact-error');
  await expect(page.getByRole('alert')).toHaveText('Check Email and send again.');
});

test('the header leaves out Send feedback on the contact form itself', async ({ page }) => {
  await page.goto('/contact');
  await expect(page.locator('.public-feedback-link')).toHaveCount(0);
  await page.goto('/topics');
  await expect(page.locator('.public-nav .public-feedback-link')).toBeVisible();
});
