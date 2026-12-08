import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * Every image in the Help Center sits on one of two lines, never anywhere in
 * between (Ivan, 2026-09-18: misaligned images look messy, and the rule holds
 * on every page).
 *
 * The column's centre line is the default. A screenshot inside a step is
 * centred on the column, not on the step's indented text, so it lines up with
 * the screenshots and diagrams around it: centred on the text, a step
 * screenshot sat 11px right of a top-level one of the same width and their
 * edges missed. Two screenshots side by side are centred as a pair.
 *
 * The column's right edge is the other, for paired steps (Ivan, 2026-12-08;
 * DESIGN.md, "Step screenshots"): when a step's one phone-width screenshot sits
 * beside its text, it ends on the column's right edge, starts after the text,
 * meets the text's top, and is drawn at life size. When a pair stacks, on a
 * narrow column, its screenshot is back on the centre line like any other.
 * paired-steps.spec.ts holds when a pair sits side by side.
 *
 * The articles are read from disk, so an image added to any article, on
 * either platform, is checked the day it lands.
 */

const root = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(root, 'src/help-center/content');
const BODY = '.help-center-article-body';

function field(source: string, name: string): string {
  const match = new RegExp(`^${name}:\\s*(.+)$`, 'm').exec(source);
  if (!match) throw new Error(`no ${name} in an article's frontmatter`);
  return match[1].trim();
}

const articles = readdirSync(contentDir)
  .filter(file => file.endsWith('.md'))
  .map(file => readFileSync(join(contentDir, file), 'utf8'))
  .filter(source => source.includes('![') && !/^hidden:\s*true$/m.test(source))
  .map(source => ({
    id: field(source, 'id'),
    subcategory: field(source, 'subcategory'),
    queries: [
      ...(source.includes('extension-desktop') ? [''] : []),
      ...(/^platforms:.*\bmobile\b/m.test(source) ? ['?platform=mobile'] : [])
    ]
  }));

for (const { id, subcategory, queries } of articles) {
  for (const { name, width } of [
    { name: 'desktop', width: 1321 },
    { name: 'phone', width: 390 }
  ]) {
    test(`${id}: every image is on the column's centre line or, beside its step, its right edge (${name})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      let checked = 0;

      for (const query of queries) {
        await page.goto(`/${query}#${subcategory}/${id}`);
        await expect(page.locator(BODY)).toBeVisible();

        for (const image of await page.locator(`${BODY} img`).all()) {
          await image.scrollIntoViewIfNeeded();
          await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete)).toBe(true);

          // Measured in one pass, so every box comes from the same scroll position.
          const at = await image.evaluate((element: HTMLImageElement, body: string) => {
            const box = (node: Element) => node.getBoundingClientRect();
            const column = box(element.closest(body) as Element);
            const picture = box(element);
            const step = element.closest('.help-center-step');
            const shots = step?.querySelector('.help-center-step-shots');
            const measured = {
              alt: element.alt,
              centre: picture.left + picture.width / 2,
              columnCentre: column.left + column.width / 2,
              right: picture.right,
              columnRight: column.right,
              left: picture.left,
              top: picture.top,
              width: picture.width,
              lifeSize: Number(element.getAttribute('width'))
            };
            if (step && getComputedStyle(step).display === 'grid') {
              const text = box(step.querySelector('.help-center-step-text') as Element);
              return { ...measured, line: 'beside' as const, textRight: text.right, textTop: text.top };
            }
            if (shots && getComputedStyle(shots).display === 'flex') {
              // The screenshots on this one's row, so a third that wraps is centred on its own.
              const row = [...shots.querySelectorAll('img')].map(box).filter(b => Math.abs(b.top - picture.top) <= 1);
              const rowCentre = (Math.min(...row.map(b => b.left)) + Math.max(...row.map(b => b.right))) / 2;
              return { ...measured, line: 'pair' as const, centre: rowCentre };
            }
            return { ...measured, line: 'centre' as const };
          }, BODY);
          const label = `${at.alt}${query}`;

          if (at.line === 'beside') {
            expect(Math.abs(at.right - at.columnRight), `${label}: ${at.right - at.columnRight}px off the column's right edge`).toBeLessThanOrEqual(1);
            expect(at.left, `${label}: overlaps its step's text`).toBeGreaterThanOrEqual(at.textRight);
            expect(Math.abs(at.top - at.textTop), `${label}: ${at.top - at.textTop}px from its text's top`).toBeLessThanOrEqual(8);
            expect(Math.abs(at.width - at.lifeSize), `${label}: drawn at ${at.width}px, not ${at.lifeSize}px`).toBeLessThanOrEqual(1);
          } else {
            const offCentre = at.centre - at.columnCentre;
            expect(Math.abs(offCentre), `${label}: ${offCentre}px off the column's centre`).toBeLessThanOrEqual(1);
          }
          checked += 1;
        }
      }

      // The source has an image, so a page that renders none is a fault, not a pass.
      expect(checked, `${id} has an image in its source but none was shown`).toBeGreaterThan(0);
    });
  }
}
