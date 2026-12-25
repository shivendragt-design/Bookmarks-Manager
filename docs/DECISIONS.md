# Project decisions

## D001 · Local frontend first · Active

Use Next.js App Router, TypeScript, Tailwind and pnpm. Store captured links and appearance locally so the browsing workflow can be evaluated before introducing accounts or remote storage. Keep the future stack in [architecture](ARCHITECTURE.md). Do not use Supabase.

## D002 · Folio owns the interface · Active

Use the supplied semantic tokens, Allo font and interaction conventions. Recent.design informs layout and density. Keep artwork independent of theme so recognition survives theme changes. See [design](DESIGN.md).

## D003 · Shared repository memory · Active · 2026-12-23

Codex and Buildlog agents working in this checkout maintain the same Markdown handoff. This preserves decisions across providers and fresh conversations without depending on transcript access. The [root instructions](../AGENTS.md) define the workflow. Each agent needs access to those instructions and permission to write files.

## D004 · Independent local writes · Partially superseded by D013 · 2026-12-23

Save one localStorage entry per collection and normalized URL to prevent stale tabs from replacing unrelated saves. Read the original links array in place to avoid a destructive migration. Preserve unreadable entries for recovery. Defer immutable IDs and move semantics to library management.

## D005 · Stable previews and compact navigation · Active · 2026-12-23

Keep preview controls fixed while the artwork changes. Use native scroll snap for swipes so the browser owns finger tracking and momentum. Use Base UI for the left drawer and tooltips to share focus, dismissal and hover timing behaviour. Keep native preview and capture dialogs. The app overrides Folio's mobile rail and wrapping filters to preserve room for content.

## D006 · Local link recognition and paste · Partially superseded by D008 · 2026-12-23

Derive link labels from user titles and URL segments until the media milestone. Avoid remote favicon lookups and preserve original records. Accept a single HTTP or HTTPS link from a user paste outside editable controls and open a draft. Require an explicit save.

## D007 · Destination URLs and filing defaults · Active · 2026-12-23

Resolve the initial destination from a validated collection slug on the server, then use browser history for local navigation. This keeps the selected collection through reload without briefly showing another destination. Settings stays a dialog. Explicit Add actions target the active filing destination. Paste and aggregate views default to Inbox. Always allow manual selection.

## D008 · Optional public previews · Active · 2026-12-23

Phase 6 supersedes the extraction deferral in D006. Keep its paste and fallback rules. Fetch public metadata and static covers through a limited Next.js Route Handler. Require initial opt-in because a saved URL can contain private information. Save locally first and keep previews in a separate disposable IndexedDB cache so failed requests and large images cannot overwrite the bookmark or use its localStorage quota. Keep accounts, managed storage and background jobs deferred.

## D009 · Collection shell · Active · 2026-12-23

Use Folio’s 16px heading style for the compact collection header. Move collapse into the desktop rail to align the heading with the artwork. Keep text labels for collections and wishlists. Use the existing Bookmarks name from the drawer. Switch to drawer navigation through 960px to avoid forcing a 248px rail onto portrait tablets. Preserve the existing masonry, card styling and touch target sizes. Focus on frontend work before expanding backend services.

## D010 · Card actions and density · Active · 2026-12-23

Use UI SDK for the new per-bookmark menus. Keep the existing preview, drawer and tooltip implementations. Offer only working actions for opening and copying. Web source recognition uses the saved host without an extra network lookup. The grid defaults to Standard. Store its density separately from bookmarks so the preference can apply before first paint. Keep agent automation confined to tests.

## D011 · Immersive viewer · Active · 2026-12-23

Extend D005 with one stable frame for artwork, web covers and text. Start with artwork details hidden and link details visible. Let zoom temporarily use the full stage and reset it when changing items. Separate image panning from slide swiping so inspecting a detail cannot accidentally advance the collection. Keep explicit navigation available in both modes. No additional network requests or playback are needed.

## D012 · Shared popup styling · Active · 2026-12-23

Use application-rendered Base UI pickers to keep dropdown appearance consistent across browsers and themes. Preserve native modal dialogs and UI SDK card actions. Share popup styles and give the innermost layer first access to Escape. Use a single custom Sonner notification for transient feedback. Keep recovery and form errors persistent and actionable.

## D013 · Stable local bookmark keys · Active · 2026-12-23

Phase 10 supersedes the ID and move deferral in D004. Keep each physical storage key stable across edits so a move needs one write and a quota failure leaves the original intact. Check uniqueness against current collection and URL. Preserve the original array for recovery. Reject stale edits even when another tab has recreated a matching copy.

## D014 · Collection identity and removal · Active · 2026-12-24

Keep original collection keys and slugs as stable identifiers. Assign new collections a UUID with a c- prefix. Resolve labels at display time so renames preserve history and never rewrite bookmarks. Removing a collection hides its destination and leaves its records visible as Unfiled in aggregate views. This preserves separate copies of a URL without merging them into Inbox. Keep icons optional.

## D015 · Local search refinements · Active · 2026-12-24

Keep query and filter state in memory to avoid retaining private search terms. Search existing records and cached metadata without fetching links. Preserve the chosen sort order, including when Enter previews the first match. Filter by stable collection ID and hostname so renamed collections and different paths on one site behave consistently.

## D016 · Mobile gesture ownership · Active · 2026-12-24

Extend D005 and D011. Keep horizontal swiping and zoomed panning native. Limit pull-down dismissal to the fitted media stage so scrolling details and editing forms stay independent. Use Base UI SwipeArea within the left gutter for navigation. Preserve explicit controls because platform edge gestures can take precedence.

## D017 · Keyboard access and motion · Active · 2026-12-24

Keep character shortcuts optional because they can conflict with voice input. Preserve modifier shortcuts and explicit controls. Let saved links and list buttons derive names from visible content. Keep keyboard actions immediate and use Folio’s neutral boundary for keyboard field focus. Include axe-core in the production browser checks as a development dependency. Automated results cover the scanned states only.

## D018 · Browsing controls and link recognition · Active · 2026-12-24

Keep the existing gallery geometry. Pin only the format toolbar and reveal search there when pinned. Use 28px desktop navigation rows for fine pointers and retain 44px touch targets. Use a host initial computed locally instead of requesting third-party icons. Keep its position stable when a cover arrives. Use focus-visible for keyboard card actions so restoring pointer focus after preview does not leave a second caption open.

## D019 · Public media fallbacks · Partially superseded by D021 · 2026-12-24

X can return a page without post media. Use FxTwitter for direct X post IDs with separate, disclosed opt-in because the provider receives a post identifier. Leave existing bookmarks untouched until a manual fetch. Keep D008's local-first storage, destination validation and time limits. Preserve usable covers on text-only refreshes.

## D020 · Smart visual previews · Partially superseded by D021 · 2026-12-25

Extend D008 and D019 with an explicit missing-cover batch and one in-session retry on opted-in new saves. Keep X consent separate. Render only offline static captures to prevent the browser from making unchecked requests. Cache supported clips locally so hovering never contacts a site. Preserve user-selected covers over later network results and offer a reversible removal action.

## D021 · Playable media · Active · 2026-12-25

A poster alone loses the motion in video references. Keep the poster for browsing and load the actual media for playback. This revises D020's local-only hover rule for streams. Proxy byte ranges through the checked loader so long clips can seek without caching the full file. Keep small clips local. Retain original bounded GIF and animated WebP frames with a static fallback.

D019 still requires separate X consent. Opening a legacy X poster with X fetching enabled can upgrade it once to playable metadata. Leave custom covers, disabled preferences and unopened bookmarks alone. Never migrate the library in the background.

## D022 · Social video sources · Active · 2026-12-25

Prefer direct public media through the D021 playback route. Extend the opted-in legacy poster check to supported social providers. Keep the X preference separate. When public media is unavailable or incomplete, allow an explicit click to load a provider-hosted player. This is a separate direct browser request, so disclose the destination and never preload the frame. Keep public extraction bounded and preserve user-selected covers.
