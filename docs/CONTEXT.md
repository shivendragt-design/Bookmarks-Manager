# Bookmarks Manager handoff

Updated 2026-12-25 by Codex

## Current state

The first browsing milestone works locally. Design Inspiration has 27 original concepts, masonry and list views, search, filters, sorting and keyboard previews. Links and theme preferences persist per browser origin. Motion samples are stills. Home and All Bookmarks aggregate records. Favourites, Archive and Trash are navigation only.

New saves sync between tabs without rewriting the legacy array. Unreadable records can be downloaded for recovery. Failed saves remain editable for retry. Use the same checkout in both apps and check Git before switching branches or machines.

Phases 1–16 are implemented. Phases 7–14 are on main in cece07e. Phases 15–16, smart visual previews and social video playback are grouped in the next main branch commit after cece07e.

Destination URLs restore collections. Add defaults to the current collection. Pasting a web URL opens an Inbox draft. Keep title hints local. Preview fetching is opt-in. Cache public metadata and covers separately in IndexedDB. Direct X posts have a separate opt-in for FxTwitter. Use Settings for missing covers or the viewer for local uploads. New opted-in saves retry once. Static captures require Chromium. Keep the IndexedDB cache intact because it includes custom covers. See D008 and D019–D021. X videos stream through the preview route. Opening an older X poster can upgrade it with the X preference enabled. Preserve reduced motion, seeking and animation data.

Follow [Folio conventions](DESIGN.md) for the compact rail, drawer through 960px, inset search scope, neutral focus borders and softer group titles. Reuse Picker and feedback.tsx. Keep errors inline. [Card menus](card-actions.png) support ellipsis, right-click, Shift+F10 and long press. UI SDK agent access is test-only.

Use Z to zoom, I for details and Shift + arrows to pan in the [viewer](viewer.png). Settings lists shortcuts and remembers grid density.

Phase 10 adds [Edit](edit-bookmark.png) and [Move to…](move-bookmark.png) for locally saved links. Use N to capture and Cmd/Ctrl+Enter to submit. Edit from a card, the viewer or the save notification. Keep the original snapshot object for stale-edit checks. See D013.

Phase 11 adds [collection editing](collection-editor.png), optional icons, collapsible groups, reordering, bookmark drops and Undo. Deleted collections leave records in All Bookmarks as Unfiled. See D014.

Phase 12 adds [global search refinements](search-library.png). Use / for this destination or Cmd/Ctrl+K for the library. Filter by collection, source and format. Double quotes match phrases. Use Enter to preview or Down to focus the first result. Search stays in memory. See D015.

Phase 13 adds left-gutter drawer opening, double-tap zoom and pull-down dismissal on fitted images. Keep native swipe browsing, zoomed panning and explicit controls. See D016.

Phase 14 adds Skip to bookmarks, optional character shortcuts in Settings, viewer focus, caption contrast and automated accessibility checks. See D017.

Phases 15–16 add the [sticky toolbar](sticky-toolbar.png), denser desktop rail, edge fades and [source initials](mobile-sources.png). Preserve pointer and keyboard distinctions on card overlays. See D018.

## Verification

Lint, type checking, all 45 Node tests, production build, formatting and the full Chromium suite passed. Checks include ten axe-core scans, sticky search focus, rail overflow, card overlays, stable source marks, rapid Undo and touch gestures. See [run instructions](ARCHITECTURE.md).

## Next handoff

Phase 17 search simplification is proposed in the [roadmap](ROADMAP.md). No further scope is approved. Keep backend expansion deferred. Verified a public X video on desktop and emulated mobile Chromium including seeking. YouTube, GitHub, Vimeo and Substack samples returned covers. A static page capture worked. Live Instagram Reel, Pinterest and Reddit post samples played on hover and in the viewer. Provider frames load on explicit click. See D022. Direct links can expire and Reddit streams can lack audio. Safari, physical devices and screen reader speech remain unverified. Add quotas and egress controls before deploying previews publicly.

Read [decisions](DECISIONS.md) and [recent changes](CHANGELOG.md) with the [shared workflow](../AGENTS.md).
