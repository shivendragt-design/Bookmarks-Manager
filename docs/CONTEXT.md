# Bookmarks Manager handoff

Updated 2026-12-24 by Codex

## Current state

The first browsing milestone works locally. Design Inspiration has 27 original concepts, masonry and list views, search, filters, sorting and keyboard previews. Links and theme preferences persist per browser origin. Motion samples are stills. Home and All Bookmarks aggregate records. Favourites, Archive and Trash are navigation only.

New saves sync between tabs without rewriting the legacy array. Unreadable records can be downloaded for recovery. Failed saves remain editable for retry. Use the same checkout in both apps and check Git before switching branches or machines.

Phases 1–14 are implemented. Phases 7–14 form a single frontend milestone with tests, screenshots and shared memory. Wait for the user's next requested fix or change.

Destination URLs restore collections. Add defaults to the current collection. Pasting a web URL opens an Inbox draft. Keep title hints local. Preview fetching is opt-in. Cache public metadata and covers separately in IndexedDB. See D008.

Follow [Folio conventions](DESIGN.md) for the compact rail, drawer through 960px, inset search scope, neutral focus borders and softer group titles. Reuse Picker and feedback.tsx. Keep errors inline. [Card menus](card-actions.png) support ellipsis, right-click, Shift+F10 and long press. UI SDK agent access is test-only.

Use Z to zoom, I for details and Shift + arrows to pan in the [viewer](viewer.png). Settings lists shortcuts and remembers grid density.

Phase 10 adds [Edit](edit-bookmark.png) and [Move to…](move-bookmark.png) for locally saved links. Use N to capture and Cmd/Ctrl+Enter to submit. Edit from a card, the viewer or the save notification. Keep the original snapshot object for stale-edit checks. See D013.

Phase 11 adds [collection editing](collection-editor.png), optional icons, collapsible groups, reordering, bookmark drops and Undo. Deleted collections leave records in All Bookmarks as Unfiled. See D014.

Phase 12 adds [global search refinements](search-library.png). Use / for this destination or Cmd/Ctrl+K for the library. Filter by collection, source and format. Double quotes match phrases. Use Enter to preview or Down to focus the first result. Search stays in memory. See D015.

Phase 13 adds left-gutter drawer opening, double-tap zoom and pull-down dismissal on fitted images. Keep native swipe browsing, zoomed panning and explicit controls. See D016.

Phase 14 adds Skip to bookmarks, optional character shortcuts in Settings, viewer focus, caption contrast and automated accessibility checks. See D017.

## Verification

Lint, type checking, all 24 Node tests, production build, formatting and the full Chromium suite passed. Checks include ten axe-core scans, keyboard focus, shortcut preferences, forced colours, reduced motion and touch gestures. See [run instructions](ARCHITECTURE.md).

## Next handoff

The planned frontend phases are complete. Library management is proposed in the [roadmap](ROADMAP.md). No further scope is approved. Keep backend expansion deferred. Screen reader speech, Safari, physical devices and live social platforms remain unverified. Add quotas and egress controls before deploying previews publicly.

Read [decisions](DECISIONS.md) and [recent changes](CHANGELOG.md) with the [shared workflow](../AGENTS.md).
