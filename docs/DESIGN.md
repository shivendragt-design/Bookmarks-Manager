# Design contract

[Folio](../Folio/DESIGN.md) owns tokens, density and interaction states. Import its CSS once from the root stylesheet and keep the relative font and [licence](../Folio/fonts/OFL.txt) together. Use the supplied 18px title and muted result count. Keep the collapsible 248px desktop rail on the canvas. At 760px and below a left drawer replaces the horizontal rail. Only the format pills scroll sideways. Narrow screens show the alternative view as a single switch button and keep sorting accessible with a native select. Columns follow Folio source order down each column. List view provides linear reading order.

[Recent](https://recent.design/) informed grouped navigation, inline context, compact filters and masonry spacing. No site artwork was reused. Icon-only buttons conserve horizontal space, paired view controls express one selection, and the wider native dialog lets artwork use the viewport. These variants reuse existing tokens. Motion studies are static frames.

## Interaction details

These app-specific variations live in src/app/globals.css. The Folio specimen and token values remain unchanged.

- Search takes the heading slot. The first tile starts at 120px on a 390px phone. Keep captions legible with the Folio scrim and the smaller metadata style on mobile.
- Reserve the same space for Previous, Next and Close across aspect ratios. Contain the artwork in a fixed stage. Use a smaller frame when the entire result set consists of links. Let long details scroll inside the frame.
- Link tiles use a local monogram and host, a two-line title and optional path detail. Keep the complete title and destination available in the preview.
- Use restrained pointer feedback, coordinated tooltips and short dialog transitions. Keyboard and reduced-motion paths skip decorative transitions. Use native scrolling for the image strip and keep explicit controls available alongside swipes.

[Artwork prompts](ARTWORK.md) document the fictional examples. Source links open local artwork or the saved external URL. Compare [light](light.png), [dark](dark.png) and [mobile light](mobile.png) and [mobile dark](mobile-dark.png).
