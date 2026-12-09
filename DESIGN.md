# Bread Wallet support design

## Direction

Crisp and left-aligned, following the current wallet design system. A practical help surface with a prominent search, direct links to common tasks, compact topic rows, a quiet persistent navigation column, and a readable article column. No decorative product mockups or unsupported release claims.

## Colors

Copy the wallet's light theme semantic roles exactly: page #FFFFFF, fill #F3F0EC, fill-pressed #E9E5E0, ink #3F3F3F, muted #6B6B6B, accent #E77537, accent-tint #FDEEE5, accent-tint-ink #A84A18. Hairlines use ink at 10%. Primary orange buttons use 19px/800 white labels; smaller text actions use accent-tint-ink.

Topic glyphs use the current light-mode card palette: slate #777386, blue #607C92, green #778C72, purple #847595. These are small accents, with ink headings on white, rather than full decorative panels.

## Typography

Self-host the exact wallet Latin variable fonts. Nunito for headings, row titles and action labels at 700/800; Inter for article prose, descriptions, inputs and captions at 400/600. No 900 display weight. Body 16px, 1.65 line-height for long articles, maximum 68ch. Headings use a restrained hierarchy with normal sentence case and modest tracking.

## Components and layout

Authentic wallet SVG brand assets. Pill buttons and search; 16px contained surfaces; hairline row dividers. A 76rem home frame, shared gutter, asymmetric hero with task shortcuts beside the search, compact two-column topic directory, and a neutral network readiness notice. Articles retain their existing IDs, platform switch, image alignment, table of contents, copy-link and previous/next navigation.

Mobile collapses the hero and directory to one column. The article navigation opens in the existing accessible drawer. Header, content, and footer share a consistent brand treatment.

The header and the footer run the full width on every page. Above 900px, where topic pages have the side menu, the header logo starts on the footer logo's line at the page's left edge, over the side menu, 1.5rem in (`--space-5`). PR #9 had it there; it moved into the centred frame on 2026-10-14 and came back on 2026-12-09 (Ivan). At 900px and under there is no side menu, and the header keeps `--gutter`, so the logo lines up with the content under it. The page content keeps `--frame` and `--gutter`. `e2e/navigation.spec.ts` checks both lines on every page at every breakpoint.

## Step screenshots

The house standard for every screenshot in a step, on every article (Ivan, 2026-12-08: paired steps, chosen over a vertical stack, two or three screenshots per row, and a selective show-screenshot disclosure). The renderer (`markdown.ts`) and the stylesheet (`help-center.css`) decide it for all articles at once. An article carries no layout of its own, and nothing is fixed page by page.

- **Which steps pair.** A numbered step whose only content under its text is phone-width screenshots: a narrow capture drawn at 300px or less (`PAIRED_SCREENSHOT_MAX_WIDTH`), which is a phone screen or the extension's side panel, 265 to 288px today. Anything else under the step (a wider capture such as Chrome's own dialogs at 411 to 435px or a cropped browser tab, a paragraph, a nested list) keeps the plain layout, screenshot under its text and centred on the column. Numbered sub-steps follow the same rule.
- **Wide column, 37.5rem and up.** The switch follows the article column, not the window: each top-level list is a container, with its threshold set so the switch falls at a 37.5rem column. One screenshot sits beside its step: text on the left in the remaining width, screenshot on the right, its right edge on the column's right edge and its top level with the text's first line, `--space-5` apart. Two sit side by side under the text, centred on the column as a pair, `--space-4` apart.
- **Narrow column, under 37.5rem.** Everything stacks as before: the text, then each screenshot centred on the article column. That is every window under 680px, phones included, and two bands where the side rail or the navigation column takes width from the article: 888 to 967px and 1176 to 1255px (a 520 to 599px column). At a 600px column the text beside a phone screenshot (270px) gets about 285px, and beside the widest side-panel capture (288px) about 265px; at 520px it would get about 205px, too narrow to read. No layout scrolls sideways at any width from 320px.
- **At most two per row.** Three phone screenshots at life size need 842px and the column is 680px at most, so a third wraps onto its own row rather than shrinking.
- **Size.** Always life size: a narrow capture is drawn at half its 2x file. A screenshot is never scaled down to fit a row, and never stretched.
- **Spacing.** On a wide column a paired step sits `--space-6` from the steps before and after it, so each instruction reads with its own screen. Below 37.5rem, and between steps that don't pair, steps keep their 0.4rem.
- **Numbering and reading order.** The step number is the list's own marker and survives every layout. The text comes first in the page, then its screenshots, so a screen reader reads the instruction before the image, and so does anyone reading the stack on a phone.
- **When to include a screenshot.** Add one when it shows where a specific button or setting is, when the text alone is hard to follow, or when the reader needs to confirm they are on the right screen. Otherwise the step is text only. The screenshots already in the articles stay, none hidden behind a button and none removed, because they help readers new to the wallet or to crypto (Ivan, 2026-12-08). Adding or removing a screenshot in a reviewed article goes through the review cards like any content change.
- **Accessibility and readability.** Alt text is required (the renderer refuses an image without it) and describes what the step needs from the screen. Every screenshot is a link to the file at full size in a new tab, named "Open screenshot full size: <alt>", with the visible label repeating the start of that name and the house focus ring. Nothing moves, so there is no motion to reduce.
- **Checked by.** `markdown.test.ts` (which steps pair), `e2e/paired-steps.spec.ts` (the switch, swept across window widths, at the column's width), `e2e/image-alignment.spec.ts` (every image on the column's centre line, or beside its step on the column's right edge) and `e2e/step-screenshots.spec.ts` (life size and the full-size link).

## Motion and states

Short color and surface transitions; visible focus on controls and links. Reduced motion removes travel. No decorative entrance animations, blur effects, or animated numbers.

## Source and authorization

Wallet main f4879e099b41f6b5b06b6933dbfdd61c20946ddf: design-system.md, main.css, canonical Button, wallet fonts and public/misc/brand assets. Brian requested a major UI update and matching Bread Wallet colors/fonts. This direction supersedes older support presentation tokens in this private local branch; publishing remains separately permissioned.
