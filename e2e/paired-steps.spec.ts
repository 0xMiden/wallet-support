import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * Paired steps, the house layout for step screenshots (Ivan, 2026-12-08;
 * DESIGN.md, "Step screenshots"). A step whose screenshots are all phone-width
 * sits beside its one screenshot, or above its two side by side, when the
 * article column is at least 37.5rem wide, and stacks below that.
 *
 * The switch follows the column, not the window: the column narrows each time
 * the side rail moves beside it and when the navigation takes its own column
 * at 901px, so it crosses 37.5rem several times as the window widens (680,
 * 888, 968, 1176 and 1256px when this was written). So the
 * whole range is swept, as article-column.spec.ts does, plus both sides of
 * every breakpoint the stylesheets declare, and at each width the layout must
 * match the column's own width. image-alignment.spec.ts holds where the
 * screenshots then sit; this holds when they move.
 */

const root = fileURLToPath(new URL('..', import.meta.url));
const FUND_MOBILE = '/?platform=mobile#setup-and-basic-use/how-to-fund-your-bread-wallet';
const PAIRED_FROM = 600; // 37.5rem at the 16px root size

// Every breakpoint the stylesheets declare, and both sides of it: the column jumps there.
const breakpoints = [
  ...new Set(
    ['src/help-center/help-center.css', 'src/help-center/tokens.css', 'src/help-center/shell.css', 'src/help-center/home.css', 'src/styles.css'].flatMap(file =>
      [...readFileSync(join(root, file), 'utf8').matchAll(/@media[^{]*?\((?:min|max)-width:\s*(\d+)px\)/g)].map(
        match => Number(match[1])
      )
    )
  )
];
const sweep = Array.from({ length: (2560 - 320) / 16 + 1 }, (_, index) => 320 + index * 16);
const widths = [...new Set([...sweep, ...breakpoints.flatMap(width => [width - 1, width, width + 1])])].sort(
  (a, b) => a - b
);

async function layout(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const body = document.querySelector('.help-center-article-body') as HTMLElement;
    const one = body.querySelector('.help-center-step[data-screenshots="1"]') as HTMLElement;
    const two = body.querySelector('.help-center-step[data-screenshots="2"] > .help-center-step-shots') as HTMLElement;
    return {
      column: body.getBoundingClientRect().width,
      beside: getComputedStyle(one).display === 'grid',
      row: getComputedStyle(two).display === 'flex',
      // The step number is the list item's marker, drawn only while it is a list item.
      numbered: [...body.querySelectorAll('ol > li')].every(li => getComputedStyle(li).display === 'list-item'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  });
}

test('a step sits beside its screenshot exactly when the article column is 37.5rem or wider', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(FUND_MOBILE);
  await expect(page.locator('.help-center-step').first()).toBeVisible();
  expect(await page.locator('.help-center-step[data-screenshots="2"]').count()).toBeGreaterThan(0);

  const check = async (width: number) => {
    await page.setViewportSize({ width, height: 900 });
    const at = await layout(page);
    const wide = at.column >= PAIRED_FROM;
    expect(at.beside, `${width}px window, ${at.column}px column: one screenshot ${at.beside ? 'beside' : 'under'} its text`).toBe(wide);
    expect(at.row, `${width}px window, ${at.column}px column: two screenshots ${at.row ? 'side by side' : 'stacked'}`).toBe(wide);
    expect(at.numbered, `${width}px window: a step lost its number`).toBe(true);
    expect(at.overflow, `${width}px window: the page scrolls sideways`).toBeLessThanOrEqual(0);
    return wide;
  };

  // Each time the column crosses 37.5rem between two swept widths, the crossing
  // is bisected to the pixel, so the switch is held at the column width where
  // it happens and a threshold a few pixels off fails rather than slipping
  // between the sweep's 16px steps.
  let crossings = 0;
  let previous: { width: number; wide: boolean } | undefined;
  for (const width of widths) {
    const wide = await check(width);
    if (previous && previous.wide !== wide) {
      crossings += 1;
      let [low, high] = [previous.width, width];
      while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if ((await check(middle)) === previous.wide) low = middle;
        else high = middle;
      }
      await check(low);
      await check(high);
    }
    previous = { width, wide };
  }
  // Both layouts were reached, so the sweep tested the switch rather than one side of it.
  expect(crossings).toBeGreaterThan(0);
});

/*
 * The steps' container must not move anything that does not pair. A container
 * is a formatting context, so put on the wrong element it stops a margin
 * merging with the one above it: on the article body it moved every article's
 * text 14.4px down. So with every container turned off the page must lay out
 * exactly as it does with them on, for an article with no screenshots at any
 * width, and for a paired article wherever its column is too narrow to pair.
 */
test('where nothing pairs, the page lays out exactly as it would with no container', async ({ page }) => {
  const boxes = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.help-center-article-body, .help-center-article-body *')].map(element => {
        const box = element.getBoundingClientRect();
        return [box.left, box.top + window.scrollY, box.width, box.height].map(Math.round).join(',');
      })
    );
  const cases = [
    { route: '/#sending-receiving-and-claiming/what-is-recall-height', widths: [320, 390, 700, 900, 1000, 1200, 1280, 1920] },
    { route: FUND_MOBILE, widths: [320, 390, 620, 900, 1200] }
  ];
  for (const { route, widths: sizes } of cases) {
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route);
      await expect(page.locator('.help-center-article-body')).toBeVisible();
      if (route === FUND_MOBILE) expect((await layout(page)).beside, `${width}px: expected a stacked layout`).toBe(false);
      const contained = await boxes();
      // Set through the CSSOM: the page's style-src policy rightly refuses an injected style tag.
      const containers = (on: boolean) =>
        page.evaluate(turnOn => {
          for (const element of document.querySelectorAll<HTMLElement>('.help-center-article-body, .help-center-article-body *')) {
            if (turnOn) element.style.removeProperty('container-type');
            else element.style.setProperty('container-type', 'normal', 'important');
          }
        }, on);
      await containers(false);
      const plain = await boxes();
      await containers(true);
      const moved = contained.findIndex((box, index) => box !== plain[index]);
      expect(moved, `${route} at ${width}px: element ${moved} moves, ${contained[moved]} instead of ${plain[moved]}`).toBe(-1);
    }
  }
});

test('two screenshots side by side are both at life size, top-aligned, under their text', async ({ page }) => {
  await page.setViewportSize({ width: 1321, height: 900 });
  await page.goto(FUND_MOBILE);
  const step = page.locator('.help-center-step[data-screenshots="2"]').first();
  await step.scrollIntoViewIfNeeded();
  const at = await step.evaluate(element => {
    const text = (element.querySelector('.help-center-step-text') as Element).getBoundingClientRect();
    const images = [...element.querySelectorAll('img')];
    return {
      textBottom: text.bottom,
      boxes: images.map(image => {
        const box = image.getBoundingClientRect();
        return { top: box.top, left: box.left, right: box.right, width: box.width, lifeSize: Number(image.getAttribute('width')) };
      })
    };
  });
  const [first, second] = at.boxes as [(typeof at.boxes)[0], (typeof at.boxes)[0]];
  for (const box of at.boxes) {
    expect(Math.abs(box.width - box.lifeSize)).toBeLessThanOrEqual(1);
    expect(box.top).toBeGreaterThan(at.textBottom);
  }
  expect(Math.abs(first.top - second.top)).toBeLessThanOrEqual(1);
  expect(second.left).toBeGreaterThan(first.right);
});
