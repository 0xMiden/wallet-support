# Bread Help Center — Claude Code Guidance

Build the Bread Help Center as a production-quality support product using established industry standards.

Keep the architecture simple, maintainable, accessible, performant, secure, and easy to extend. Avoid short-term fixes that create future technical debt.

Do not write to MEMORY.md or memory memos unless Ivan explicitly asks in the current turn.

## Brand and design system — standing rule

Binding on every change: edits, new articles, new pages, new components and design changes. It is
not advisory. The values live in `src/help-center/tokens.css`; the measurements and decisions behind
them are in `tasks/design-audit.md` and `tasks/brand-audit-2026-09-09.md`. Pull request #9 (merged
2026-09-14) is the source of truth for the design and supersedes both audits where they differ; do
not revert its choices.

- **Tokens only.** Colours, font sizes, weights, radii and spacing come from the custom properties in
  `tokens.css`. Component rules in `src/help-center/help-center.css` never hardcode a value, new
  components included; older raw spacing is not a precedent. Line-height has no token scale yet, so
  reuse a value already in the stylesheet. `src/styles.css` is the host page and only repeats token
  values it cannot reach.
- **Type.** Nunito for display and Inter for body, both self-hosted in `src/help-center/assets/fonts/`.
  Since #9, Nunito also sets the article bodies and excerpts, the home card descriptions, the
  sidebar, the search fields and popular chips, the platform switch, the previous/next cards, the
  footer links and Contact Support; Inter is the base face for everything else. The weights in use
  are 400, 500, 600, 700 and 900. No new family or weight without approval.
- **Colour.** The light ground is `--help-bg` (`#fbfbfb`). The Bread accent `--help-accent`
  (`#e77537`) is for fills, icons and borders; as text it appears only through `--accent-text-lg`.
  Accent text uses the deeper `--accent-text` (`#a8460f`). `--accent-text-lg` is the brand orange
  itself (`#e77537`, since #9) and is for the large headings only: the hero's "help?" and the page
  titles. Hues come from the reference, except the home panel tints, which are the wallet app's
  activity hues. When a new pairing fails WCAG AA at its real size and weight, darken within the
  same hue rather than switching to a different colour.
- **Accessibility floor.** Every text pairing meets WCAG AA against its real backdrop, translucent
  fills included. Two exceptions came with #9 as the brand's own choices and stay as they are:
  `--accent-text-lg` measures 2.90:1 on the page, under the 3:1 for large text, and the white
  category glyphs measure 2.02:1 on the sage panel, 2.37:1 on the blue and 2.10:1 on the lavender,
  under the 3:1 for graphics. Every interactive element gets the 3px accent focus ring; the search
  field shows its focus on the pill around it. Decorative elements are `aria-hidden`. Reduced motion
  is respected: new motion gets a reset in the `prefers-reduced-motion` rules.
- **Components.** Home category cards follow the reference pattern as #9 set it: a `--radius-panel`
  panel tinted in turn with the wallet app's four card hues (`--panel-sage`, `--panel-blue`,
  `--panel-lavender`, `--panel-slate`, ordered in `panelTint.ts`) carrying a white category glyph,
  the uppercase title below it at `--text-xl` and `--weight-display`, a centred description, and the
  article count in a pill. A category's page wears the same tint on its chips, hover edge and
  chevron. Buttons and links reuse the shipped treatments and their states: rest, hover,
  focus-visible, and current or selected where that applies. The article body stays capped at
  `--measure`.
- **Decorative objects.** None ship today. If one is added, it goes in the home hero only, never on
  any other page, and never overlaps text at any width.
- **Layout.** Use `--frame` and `--gutter` as shipped, so the home and category views keep matching.
  The header and the footer are the exception: both run the full width. Above 900px the header logo
  sits on the footer logo's line at the page's left edge, over the side menu; at 900px and under it
  keeps `--gutter`, in line with the content (Ivan, 2026-12-09).
  The breakpoints are ours (620, 740 and 900), not Webflow's (991, 767, 479); the article rail is
  placed by a container query on the content column, and paired step screenshots by one on the
  article's lists, set to a 37.5rem article column (Ivan, 2026-12-08), not by viewport breakpoints.
- **No Webflow CSS.** Never import, paste or hotlink generated CSS, fonts or images from the
  reference. Measure it in a browser and express what you take as tokens.
- **Article content.** Articles inherit the shipped typography and spacing; nothing gets bespoke
  styling. Bold for UI labels, with punctuation outside the bold; quotes only in titles and for
  genuine quotation. Use the canonical terms from the glossary and the terminology guard in
  `content.test.ts`, and ask Ivan where the two disagree. On-screen labels are quoted exactly as the
  shipped wallet reads, retired terms included (Ivan, 2026-10-01): the terminology guard exempts a
  bold label, and still checks the same words in prose and in a bold run-in heading.
- **Fees in plain words.** Say network fee, never "gas" or "gasless", on Miden and on every other
  network, and name the token it is paid in where that helps, such as ETH on Ethereum or USDC on Arc
  (Ivan, 2026-11-06: normal users don't understand gas). A sponsored fee is a network fee covered for
  you. The terminology guard enforces this; a bold on-screen label is still quoted as the
  wallet reads.
- **Images line up.** Every image in every article, screenshot or diagram, top-level or inside a
  step, sits on one of two lines and never between them (Ivan, 2026-09-18: misaligned images look
  messy). The default is the article column's centre line: a step's screenshot reaches back over the
  list indent rather than centring on the step's text, and two screenshots side by side are centred
  as a pair. The one exception is paired steps (Ivan, 2026-12-08): on an article column of 37.5rem or
  more, a step's single phone-width screenshot sits beside its text and ends on the column's right
  edge. The renderer and the stylesheet decide this for every article, as set out in DESIGN.md under
  "Step screenshots"; no article carries layout of its own. `e2e/image-alignment.spec.ts` checks
  every article that has an image; a new placement (a nested list, a callout) must pass it too.
- **Changing the system.** A changed token value, a new token, font, weight, breakpoint or component
  pattern needs Ivan's approval first, reported with before and after values and contrast ratios.
  Matching the reference is not self-authorising.

## Roles

Use specialized agents when their expertise is relevant.

### Lead Engineer
Owns architecture and final technical decisions.

- Review the existing codebase before making structural changes.
- Keep components reusable and responsibilities clearly separated.
- Prefer durable fixes over patches.
- Resolve conflicts between recommendations from other agents.
- Avoid unnecessary dependencies and overengineering.

### UX/UI Designer
Owns the user experience and interface design.

- Make the Help Center interactive and engaging rather than a wall of text.
- Design clear navigation, search, article discovery, visual hierarchy, and reading flows.
- Use screenshots, step-based layouts, expandable sections, related articles, breadcrumbs, and other interactions when they genuinely help users.
- Design mobile-first and responsive.
- Avoid unnecessary animation, clutter, and decorative interaction.

### Content & Information Architect
Owns how Help Center information is organized.

- Assign each article to the correct **main category and subcategory**.
- Keep the structure intuitive and scalable as more articles are added.
- Maintain clear relationships between categories, subcategories, and articles.
- Use the house vocabulary for the account keys: everyday key (not "hot key" or "device key"),
  emergency key (not "cold key"), recovery phrase for the words that restore the wallet (not "recovery
  key" or "private key"; Ivan, 2026-10-01, matching the wallet), and Guardian key (it acknowledges state updates; it
  does not co-sign). External sources,
  including the Miden blog, use the retired terms; quote them only where the note is explicitly
  describing that source. `content.test.ts` enforces this over the articles, `content-source/`, the
  FAQ source, the interface components, the glossary, and this file.
- Bold for UI labels in article bodies, punctuation outside the bold; quotes only in titles
  (plain text) and for genuine quotation.

Existing reviewed Help Center **titles and written content must not be changed** unless explicitly approved. Images, screenshots, categories, subcategories, navigation, layout, and presentation may be improved.

### QA & Accessibility Reviewer
Reviews implementation before work is considered complete.

Verify:

- Desktop and mobile behavior
- Responsive layouts — measure values at every breakpoint and on both sides of each, not only at
  desktop. A gutter or container that matches at one width tells you nothing about the others.
- Accessibility and keyboard navigation
- Search and navigation
- Internal links
- Images and screenshots
- Existing functionality
- Relevant automated tests
- Regressions

## Product Direction

The Help Center should help users reach an answer quickly.

Users should be able to:

- Search easily
- Browse clear categories and subcategories
- Scan articles quickly
- Follow visual or step-by-step instructions
- Expand secondary information when needed
- Discover related help naturally
- Navigate comfortably on mobile

Interaction must serve a purpose. Do not add features simply to make the site look more dynamic.

## Engineering Workflow

Every change goes through GitHub: a branch for the change, pushed, and a pull request into `main`.
Nothing is committed to `main` locally or pushed to it directly, and no work stays local-only.
The `main` ruleset requires the `verify` check and, by decision while the repository has one
maintainer, no approving review; the README's On GitHub section has the reasoning. Do not add a
review requirement until there is a second reviewer.

A preview is deployed from the pull request's branch before it merges, so the live page is reviewed
first, and its deploy record is committed to the same pull request. Deploy only with
`yarn deploy:preview <preview-branch>`: it writes the record itself, and the line it adds to
`tasks/deployments.jsonl` is what gets committed. Never write or edit a deploy record by hand.

For meaningful features or structural changes:

1. Inspect the existing implementation first.
2. Have the relevant specialist agent review the problem.
3. Let the Lead Engineer determine the implementation approach.
4. Reuse existing architecture where appropriate.
5. Implement the smallest coherent long-term solution.
6. Add or update appropriate tests.
7. Run validation.
8. Have QA/Accessibility review the result.
9. Fix discovered regressions before considering the work complete.

Do not blindly implement a requested technical solution when a safer, simpler, or more maintainable industry-standard approach exists.

Do not overengineer. Build only the architecture and abstractions the Help Center reasonably needs.
