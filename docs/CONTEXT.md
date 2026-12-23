# Bookmarks Manager handoff

Updated 2026-12-23 by Codex

## Current state

The first browsing milestone works locally. Design Inspiration has 27 original concepts, masonry and list views, search, filters, sorting and keyboard previews. Links and theme preferences persist per browser origin. Motion samples are stills. Home and All Bookmarks aggregate records. Favourites, Archive and Trash are navigation only.

New saves sync between tabs without rewriting the legacy array. Unreadable records can be downloaded for recovery. Failed saves remain editable for retry. Use the same checkout in both apps and check Git before switching branches or machines.

The first six interaction phases are implemented in this checkout. Mobile uses a navigation drawer, one scrollable format row and stable swipe previews. Search replaces the heading. Use / for the current destination or Cmd/Ctrl+K for the library. Settings lists shortcuts. Pasting a single web URL outside a field opens a draft. URL labels and monograms are computed locally.

Destination URLs and history restore collections. Add preselects the current collection. Paste targets Inbox. Archive, Trash and Settings remain visible on normal-height screens.

Phase 6 adds optional rich link previews. Enable Fetch preview on save in Add bookmark to remember the preference. Existing links support individual fetch, refresh and retry. Bookmarks stay in localStorage. Public text and covers are cached separately in IndexedDB. See [mobile preview](link-preview.png) and [D008](DECISIONS.md).

## Verification

Lint, type checking, all 17 Node tests, the production build and full Chromium suite passed. Coverage includes delayed media geometry, reload, search, custom titles, retries, opt-out, keyboard navigation, touch emulation, themes and storage recovery. Live title and cover checks passed on example.com and the Next.js GitHub repository respectively. See [run instructions](ARCHITECTURE.md).

## Next handoff

No active blocker. Safari, physical phones and live social sources remain untested. Previews rely on public metadata or direct images. The local route needs quotas and egress controls before public deployment. Accounts and media jobs remain deferred. Library management is the next proposed [roadmap](ROADMAP.md) milestone.

Read [decisions](DECISIONS.md) and [recent changes](CHANGELOG.md) with the [shared workflow](../AGENTS.md).
