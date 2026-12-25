# Design contract

[Folio](../Folio/DESIGN.md) owns tokens, density and interaction states. Import its CSS once from the root stylesheet and keep the relative font and [licence](../Folio/fonts/OFL.txt) together. Use the supplied 16px heading style for collection titles and mute the count. Align the desktop title with the first grid column when the rail is open. Keep the collapsible 248px desktop rail on the canvas. At 960px and below a left drawer gives the [tablet layout](tablet.png) room for the grid. The mobile grid still changes at 760px. Only the format pills scroll sideways. Narrow screens show the alternative view as a single switch button and keep sorting accessible with the shared picker. Columns follow Folio source order down each column. List view provides linear reading order.

[Recent](https://recent.design/) informed grouped navigation, inline context, compact filters and masonry spacing. No site artwork was reused. Icon-only buttons conserve horizontal space, paired view controls express one selection, and the wider native dialog lets artwork use the viewport. These variants reuse existing tokens. Motion studies are static frames.

## Popups and notifications

Use one canvas surface, line border, 12px radius and restrained shadow for [sort](sort-menu.png), search scope, [collection](collection-menu.png) and card actions. Highlight the item being navigated and mark the selection with a check. Use 32px desktop and 44px touch rows. Keep long lists scrollable inside available space. Pointer menus open from the trigger edge over 140ms. Keyboard and reduced motion paths skip the transition.

Use inverse ink and canvas for hints and [notifications](notification.png). Keep notifications bottom-centred with a status icon, short message and dismiss action. Form errors stay near the field.

## Interaction details

Use the existing field border for input focus and one neutral 1px outline for keyboard navigation. Keep invalid fields red and preserve system highlight in forced colours.

These app-specific variations live in src/app/globals.css. The Folio specimen and token values remain unchanged.

- Use the Bookmarks heading and collapse action in the rail. Use 86% muted text mixed with 14% canvas for group headings in the rail and drawer. Collections and wishlists default to text labels. The [collection editor](collection-editor.png) offers optional Lucide icons. Reveal the row menu on hover or keyboard focus and keep it visible on touch devices. Keep icons on Library and utility destinations and retain the active dot.
- Add uses an outlined plus with a tooltip and accessible name. The filter fill is 28px on desktop and 34px on touch, inside 32px and 44px targets. Fade only the edges with more formats to scroll. Remove the fade for keyboard focus.
- Archive, Trash and Settings stay in view while the rest of the rail or drawer scrolls. On screens 420px high or shorter the entire navigation scrolls so every destination remains reachable.
- Reserve 44px square for each [list thumbnail](list.png). Show uncropped artwork or a local monogram, the title and format or source. Wider screens include image dimensions. Aggregate views include collection names.
- [Empty collections](empty-mobile.png) use their navigation icon, one contextual hint and one filing action. Non-filing destinations offer a return to All Bookmarks. Search misses retain the query and offer Clear filters.
- Search takes the heading slot. Keep its light line border on focus and inset the scope pill by 4px while preserving the full button target. The first tile starts at 120px on a 390px phone. Keep captions legible with the Folio scrim and the smaller metadata style on mobile.
- Reserve the same space for Previous, Next and Close across aspect ratios. Fit [artwork](viewer.png) to the available stage without cropping. Show [details](viewer-dark.png) beside media on wide screens and [below it](viewer-mobile.png) on narrow portrait screens. Keep [web covers](link-desktop.png) and text in the same outer frame. Center text-only entries in a readable column. Let long details scroll independently.
- [Card actions](card-actions.png) appear on hover or focus. The menu button stays visible on touch. Show the original host and a locally derived initial on web covers and the format on desktop samples. Menu controls sit outside the preview button. Keep the media still while the controls fade in.
- Standard keeps 228px CSS columns and 12px gaps on desktop. Compact targets 180px with 8px gaps and Large targets 310px. Through 760px, Compact uses 144px with 4px gaps, Large uses one column and Standard keeps the original responsive columns.
- Web tiles reserve 176px before extraction, after a cover loads and on failure. Use a local monogram and host with a two-line title and description or path until a cover is available. Use the Folio caption over cover thumbnails. The [link viewer](link-preview.png) shows the uncropped image, title, credits, description and destination. Keep refresh controls inside the scrollable region.
- [Editing](edit-bookmark.png) reuses the capture dialog and focuses the title. [Moving](move-bookmark.png) keeps the source visible above the collection picker. Keep duplicate and conflict messages inline. Offer Edit in the [save notification](notification.png).
- Use restrained pointer feedback, coordinated tooltips and short dialog transitions. Keyboard and reduced-motion paths skip decorative transitions. Use native scrolling for the image strip and keep explicit controls available alongside swipes.

[Artwork prompts](ARTWORK.md) document the fictional examples. Source links open local artwork or the saved external URL. Compare [light](light.png), [dark](dark.png) and [mobile light](mobile.png) and [mobile dark](mobile-dark.png).

## Search refinements

[Global search](search-library.png) adds a quiet row of collection and source pickers above the format controls. Show Reset when filters are active. Keep the field and scope pill in the heading slot. [Small screens](search-mobile.png) use short trigger labels and keep the count available to screen readers. Local search preserves the grid position. Keyboard search opens immediately.

## Touch feedback

In the [mobile viewer](viewer-mobile.png), let a fitted image pull the whole dialog down with the finger. Fade slightly with travel. Dismiss past 32% of viewport height or after a downward flick faster than 0.75px/ms with over 48px travel. Short pulls return to rest. Under reduced motion, track the finger and settle immediately on release. Keep zoom, fit, navigation and close buttons available.

## Keyboard and contrast

Reveal Skip to bookmarks on focus. Preserve keyboard focus on the remaining view button when a narrow layout hides its counterpart. Keep keyboard actions immediate, the light pointer search border intact and keyboard field indicators neutral. Use system colours in forced-colours mode. Darken the existing caption overlay behind white text on bright artwork.

## Phases 15 and 16

On fine-pointer desktops, use 28px navigation targets, 20px group spacing and slightly softer inactive collection names. Preserve the active dot and 44px touch targets. Fade only scrollable edges and remove the fade for keyboard focus. The [sticky toolbar](sticky-toolbar.png) uses the canvas and a hairline separator when pinned.

Use a 24px monogram 12px from the bottom left of web cards. [Text-only cards](mobile-sources.png) have a two-line heading, up to two description lines or one path line, and a bottom source row. Show the source initial even when a cover caption is hidden. Keep artwork still, preserve native image proportions and avoid persistent pointer overlays after closing a preview.

## Smart visual previews

Keep [cover controls](custom-cover.png) beside refresh in the viewer and use the existing Folio buttons and muted status text. Keep the [bulk action](missing-covers.png) in Settings. For eligible desktop video tiles, wait 180 ms before playing, fade in over the existing Folio speed and release the clip on exit. Preserve the still on touch, reduced motion and playback failure. Avoid changes to tile geometry.

Use a small play mark for playable tiles. Fit videos inside the viewer without cropping. Only the active slide mounts the player. Keep the optional provider player action in the details panel with a muted disclosure. Replace the media area while the provider player is open and restore it on Close player. Keep native controls and keyboard seeking, start muted and suppress autoplay under reduced motion. Provide play and pause controls for animated images.
