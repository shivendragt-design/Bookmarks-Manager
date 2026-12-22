# Folio / visual contract

The interface is quiet enough to scan a hundred references. Let the saved object supply the colour. The design gallery at Recent combines a narrow navigation column, inline title and context, compact filter pills and a close masonry rhythm. Its Skills directory keeps that heading and uses divided rows. Carry the same hierarchy between both modes.

## Structure

- f-shell contains f-rail and f-main. Reserve 248 px for navigation including its padding. Use 16 px outer insets. Keep the rail on the canvas with no vertical rule. Group destinations by purpose. A small dot and heavier text mark aria-current="page". Remove the attribute on inactive items.
- f-line aligns related elements at 8 px. Add f-between for opposite edges. Place f-bar below the header. Chips wrap and sorting moves to the trailing edge. Separate major sections by 32 px.
- f-grid flows down columns targeting 228 px with 12 px gaps and 8 px corners. Use f-tile for single-action images. Preserve aspect ratio. For ordered results requiring left-to-right reading, choose rows or a conventional grid instead. Use f-caption over imagery only with the bundled dark scrim. Provide an accessible name.
- f-row has three slots for name, detail and trailing metadata. Fit files, tools, articles and text-only fallbacks here. Use a link for navigation, a button for preview and a plain element for static text.
- At 760 px and below the rail becomes horizontal navigation, the grid uses two columns with 8 px gaps and row details wrap underneath. Below 360 px use one column. Keep active destinations visible. Touch targets are 44 px on coarse pointers and compact screens, 32 px on desktop.

## Type and rhythm

Use the supplied upright Allo Variable, ROND 32, automatic optical sizing and tabular metadata. Avoid artificial italics. The fallback is system sans. All sizes are CSS pixels at default zoom.

| Class | Size / line | Weight | Purpose |
| --- | --- | --- | --- |
| f-title | 18 / 24 | 620 | One page heading |
| f-heading | 16 / 22 | 580 | Section or dialog title |
| f-label | 14 / 20 | 540 | Item name or action |
| f-body | 14 / 20 | 420 | Notes and input |
| f-meta | 13 / 18 | 440 | Count, source or context |

Spacing tokens s1, s2, s3, s4, s6, s8 and s12 are multiples of 4 px. Prefer proximity over extra borders. Use 16 px outline icons with 1.5 px strokes, currentColor and a text alternative.

## Colour and states

Use canvas for the page, surface for subtle grouping, soft for idle controls and hover for pointer feedback. Line is decorative. Use boundary for necessary input outlines. Ink and muted carry primary and secondary text. Invert ink and canvas for primary buttons and selected chips. Focus is reserved for a 2 px outline with 2 px offset. Good and error always accompany explicit status text. Do not invert or dim artwork in dark mode.

| Pattern | Behaviour |
| --- | --- |
| f-btn | Verb label. Add f-primary once per active surface. Use native disabled when unavailable. |
| f-chip | Reflect selection with aria-pressed. For exclusive formats clear the previous choice. All resets. |
| f-field | Visible label. Link error text using aria-describedby and set aria-invalid. Preserve input on retry. |
| f-dialog | Use native showModal, labelled heading, close action and Escape. Restore trigger focus and scroll position. |
| Status | Announce saves through role=status. Keep failures visible with a retry path. |
| Tile | Reveal caption on focus and hover. Keep visible on touch. Open a larger preview on activation. |

Use 140 ms easing for colour and opacity changes. No hover zoom, automatic sound or page entrance animation. Respect reduced motion. Never require hover for a primary interaction.

## Collection patterns

Keep each collection scoped. Default quick capture to Inbox and allow optional filing. Preserve links when previews fail. Reserve media dimensions during loading. Empty collections should offer one useful action. For failed searches retain the query and offer Clear filters. When adapting this system, use the same patterns for projects, folders or catalogues.

## Browser acceptance checks

- At 320, 390, 768 and 1366 px verify no body overflow, accessible navigation, wrapped filters and readable long titles. Repeat at 200% zoom.
- Compare identical content under light, dark and system settings. Confirm the webfont loads locally. Check labels on real images and contrast of at least 4.5 to 1 for regular text and 3 to 1 for controls.
- Tab through filters, open a tile with Enter, dismiss with Escape and confirm focus returns. Try a touch device and reduced motion.
- Save a sample URL to Inbox, repeat it and verify one record. Check invalid input and cancellation. Reload to reset the example.
