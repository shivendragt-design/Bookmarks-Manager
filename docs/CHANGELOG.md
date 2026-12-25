# Project changes

Entries are chronological. The latest handoff lives in [CONTEXT.md](CONTEXT.md).

## 2026-12-23 · Codex · Initial baseline recorded

- Extracted Folio into the repository in bbb9c2e. Built the local browsing milestone in src/ with 27 samples in public/art/, browser checks in check.mjs and project documentation in docs/.
- The initial app passed lint, type checking, production build and Chromium checks. The app was still uncommitted at this baseline.

## 2026-12-23 · Codex · Shared memory

- Added the startup and handoff workflow to AGENTS.md, with CLAUDE.md and GEMINI.md pointing to it for other agents. Initialized context, decision history and this changelog.
- Checked local references and instruction entry points. Live Buildlog execution remains unverified.

## 2026-12-23 · Codex · Repository baseline

- Included the application, configuration, lockfile, artwork, screenshots, checks, agent instructions and shared memory in the same commit. Local dependencies, environment files and build output remain ignored.
- Rechecked lint and TypeScript successfully before committing.

## 2026-12-23 · Codex · Safer local capture

- Separated bookmark storage from the library UI. New saves use independent records and sync across tabs. Preserved legacy data, added a recovery download and kept failed saves open for retry.
- Added nine passing Node tests and extended check.mjs with cross-tab, preview, retry and recovery checks. A simulated form submission confirmed error feedback and successful retry. Lint, type checking and pnpm build --webpack passed.
- Chromium launch and Turbopack port binding were blocked by sandbox permissions. Live browser verification is pending.

## 2026-12-23 · Codex · Verified Buildlog's local capture changes

- Fixed the two-tab Playwright run by opening both pages in one explicit browser context. Added error monitoring for the second tab and touch page, and checked the downloaded recovery file against the damaged test record.
- Lint, TypeScript, all nine Node tests and the full Chromium suite passed. The default production build passed after moving aside the old Turbopack cache. Browser checks ran against that fresh build.

## 2026-12-23 · Codex · Interaction review phases 1–4

- Fixed preview control movement across aspect ratios. Added native swipe browsing, compact text-only previews, distinct URL labels, focus restoration and long-title handling.
- Added a mobile navigation drawer, scrollable filters, in-place search with a library scope, sidebar and search shortcuts, paste-to-draft, tooltip timing, pointer feedback and reduced-motion handling. Refreshed desktop and mobile screenshots.
- Added link-label tests and Chromium coverage for shortcuts, focus, touch gestures, repeated taps, search layout and realistic links. Lint, type checking, all 12 Node tests, production build and the full Chromium suite passed. Touch was emulated. Physical devices and Safari remain unverified.

## 2026-12-23 · Codex · Interaction review phase 5

- Kept utility destinations visible while browsing the sidebar and drawer. Added collection-specific empty states, direct filing, destination URLs and browser history restoration.
- Added thumbnail rows with source details, responsive metadata and new list and empty-state screenshots.
- Lint, type checking, 12 Node tests, production build, expanded Chromium suite and formatting passed. Cold-cache Tools reloads at 390px and 1440px opened the requested destination with no unexpected layout shifts observed. No device or Safari run.

## 2026-12-23 · Codex · Interaction review phase 6

- Added optional, remembered preview fetching after local save and manual fetch, refresh and retry for existing links. Integrated covers and metadata into grid, list, viewer, search and title sorting.
- Added the Next.js preview route, bounded public HTML and raster image extraction, IndexedDB caching and tab updates. Updated AGENTS.md and the product, design, architecture, decision and roadmap documents.
- Lint, type checking, all 17 Node tests, production build and the Chromium suite passed. Verified a live example.com title and a cover from the public Next.js repository. Checked delayed tile dimensions and mobile refresh visibility. See [mobile preview](link-preview.png). Social platforms and physical phones remain unverified.

## 2026-12-23 · Codex · Frontend phase 7

- Moved collapse into the Bookmarks rail, simplified collection and wishlist navigation, aligned the compact desktop heading with the grid and refined Add, filters, sort and view controls. The drawer now covers tablets through 960px. Card and masonry styles are unchanged.
- Fixed a keyboard focus race when opening search immediately after toggling navigation. Extended Chromium checks for focus, alignment, edge fades, tap targets and tablet navigation. Updated screenshots, including [tablet](tablet.png).
- Lint, type checking, 17 Node tests, production build, full Chromium suite and formatting passed. Before and after cold loads of Design Inspiration under Slow 4G showed no unexpected layout shifts at 390px and 1440px. Safari and physical devices remain untested.

## 2026-12-23 · Codex · Frontend phase 8

- Added UI SDK menus to grid and list, direct desktop source links, host and format captions, copy feedback and three persistent grid densities. See the [light](card-actions.png) and [dark](card-actions-dark.png) menus.
- Handled Shift+F10 explicitly on macOS Chromium. Moved search focus restoration to the layout update so it cannot steal focus from a new preview. Kept the agent test isolated from the shipped app.
- Lint, type checking, 17 Node tests, production build, expanded Chromium suite, formatting and locked installation passed. Repeated rapid search-to-preview navigation ten times successfully. Touch was emulated. Physical phones and Safari remain unverified.

## 2026-12-23 · Codex · Frontend phase 9

- Extracted the viewer into src/library/Preview.tsx. Added fitted artwork, optional details, split and stacked web covers, text-only reading, zoom, mouse drag, touch pan and keyboard controls. Updated the shortcut guide and screenshots.
- Extended Chromium tests for media sizing, stationary controls, zoom reset, panning versus swiping, responsive details, text-only links and focus restoration.
- Lint, type checking, 17 Node tests, production build, full Chromium suite, formatting and diff checks passed. Inspected light, dark and mobile screenshots. Touch was emulated. Safari and physical devices remain unverified.

## 2026-12-23 · Codex · Dropdowns and feedback

- Replaced browser select menus with Folio-styled Base UI pickers for sort, scope and filing. Shared menu styling with bookmark actions and refined dialog, drawer and tooltip surfaces. Added custom Sonner feedback for saves, duplicates and clipboard results.
- Fixed the collection popup exceeding available height. Added keyboard, mobile tap, Escape, focus, selection, notification dismissal and expiry checks with screenshots in tests/popups.mjs.
- Lint, type checking, 17 Node tests, production build, full Chromium suite, formatting and diff checks passed. Verified light and dark appearances. Mobile input was emulated.

## 2026-12-23 · Codex · Sidebar hierarchy

- Softened Library, Collections and Wishlist headings in the rail and drawer while preserving destination colours. Reviewed both themes. Lint, type checking, all 17 unit tests, production build, Chromium and CSS formatting passed.

## 2026-12-23 · Codex · Focus styling

- Replaced blue rings with neutral field borders and thin keyboard outlines. Verified Search and Add bookmark in both themes. Lint, type checking, 17 unit tests, production build and Chromium passed.

## 2026-12-23 · Codex · Inset search scope

- Kept the search outline light on focus and inset the scope pill 4px without shrinking the target. Reviewed both themes and narrow layouts. Lint, type checking, all 17 unit tests, build, Chromium and formatting passed.

## 2026-12-23 · Codex · Phase 10

- Added capture shortcuts and local title hints, Edit from notifications, menus and the viewer, and a compact Move to… dialog. Preserved opt-in preview fetching.
- Kept local record IDs and capture order stable. Added tests for legacy overlays, address reuse, conflicts, retry safety and two-tab edits. Browser checks wait for saves to finish before reopening capture.
- Lint, type checking, 21 unit tests, production build, Chromium and formatting passed. Safari and physical devices remain unverified.

## 2026-12-24 · Codex · Phase 11

- Added collection creation, renaming, optional icons, folding, reordering, confirmed removal and bookmark drops. Preserved destination IDs across renames and added Undo for removal and drag moves.
- Updated filing, search, aggregate labels and shared memory. Added tests/collections.mjs and refreshed screenshots.
- Lint, type checking, 21 Node tests, production build, full Chromium suite, changed source formatting and local documentation links passed. Safari and physical devices remain unverified.

## 2026-12-24 · Codex · Phase 12

- Added library-wide collection and source filters, result counts, phrase and Latin accent matching, keyboard preview, broader search from empty results and scroll restoration. Kept searches local and ephemeral.
- Added three unit tests, production browser coverage and desktop and mobile screenshots. Shortened narrow filter labels after inspecting the 320px layout.
- Lint, type checking, all 24 Node tests, production build, full Chromium suite and changed source formatting passed. Safari and physical devices remain unverified.

## 2026-12-24 · Codex · Phase 13

- Added left-gutter drawer opening, double-tap zoom near the touched point and downward dismissal for fitted media. Preserved native swiping and panning. Realigned the selected viewer slide after viewport changes.
- Added tests/gestures.mjs and strengthened the viewer resize check. Verified gesture cancellation, short pulls, full dismissal, zoom, drawer opening, light and dark themes and reduced motion in Chromium.
- Lint, type checking, all 24 Node tests, production build, changed source formatting and full Chromium checks passed. Safari and physical phone gestures remain unverified.

## 2026-12-24 · Codex · Phase 14

- Added keyboard skip navigation, optional single-key shortcuts, persistent mobile switcher focus, accessible viewer regions and improved saved-link and list labels. Strengthened image caption contrast and forced-colour styles. Removed keyboard press scaling.
- Added ten axe-core scans, keyboard checks and motion assertions to the browser suite. Updated bookmark locators for visible source metadata.
- Lint, type checking, all 24 Node tests, production build, changed source formatting and full Chromium checks passed. No violations reported in the ten scanned states. Physical devices, Safari and screen reader speech remain unverified.

## 2026-12-24 · Codex · Frontend handoff

- Grouped phases 7–14, browser tests, screenshots and shared project memory for one commit on main. The Phase 14 verification above covers the combined frontend. Further changes await user direction.

## 2026-12-24 · Codex · Phases 15–16

- Tightened desktop navigation, added scroll hints and pinned the toolbar with contextual search. Restored search focus at the original scroll position.
- Anchored local source initials on web cards, improved title and path hierarchy and fixed lingering pointer overlays. Isolated exiting notifications after a rapid Undo regression surfaced.
- Verified lint, type checking, 24 Node tests, production build, changed source formatting, full Chromium checks including ten axe scans, and local documentation links. Reviewed desktop and mobile screenshots. Safari and physical devices remain unverified.

## 2026-12-24 · Codex · Public bookmark covers

- Added separate opt-in for X post lookups through FxTwitter, parallel YouTube thumbnails and multiple bounded public image candidates. Preserved cached images on text-only refreshes.
- Verified lint, type checking, 30 Node tests, formatting, production build and full Chromium checks. Used the local Node CLI for the build after the pnpm launcher blocked a worker port. Repeated successfully after Turbopack cleared its cache.
- A public X sample rendered in isolated mobile Chromium in about 2.9 seconds. YouTube and GitHub samples returned covers. Actual availability and latency depend on the source. Existing bookmarks need a manual refresh.

## 2026-12-25 · Codex · Smart visual previews

- Extended public media extraction for Instagram, Pinterest, Reddit, Vimeo and Substack. Added offline static captures, a single automatic retry, cancellable missing-cover refresh, local cover uploads and muted hover playback for small compatible clips.
- Updated the viewer, Settings, preview cache, Playwright runtime dependency and shared guides. Kept separate X consent and protected custom covers against delayed responses.
- Passed lint, type checking, 34 Node tests, production build, formatting, local documentation links and full production Chromium checks including ten axe scans. Verified retry, upload validation, reload, late responses, hover, reduced motion, batch consent and stopping a batch.
- Live Vimeo and Substack covers and a static site capture worked. A Reddit listing returned text only. Instagram, Pinterest and Reddit post parsing used fixtures. Safari, physical devices and login-only content remain unverified.

## 2026-12-25 · Codex · X playback and animated previews

- Preserved X MP4 variants and embed stream tags, added bounded same-origin range playback for larger clips, and retained animated GIF and WebP data. Added viewer controls, tile indicators, reduced-motion support and a consent-aware upgrade for legacy X posters.
- Revised D019 and D020 in D021. Updated product, architecture, design, roadmap and context. Kept earlier local changes and the review server running.
- Passed 40 Node tests, lint, type checking, formatting, production build and the full Chromium suite. Verified hover, active viewer playback and seeking to 90 seconds on a public 205-second X video, also tested at 390px with touch emulation. Tested migration and animated media with isolated fixtures. The user's specific post, Safari and physical devices remain unverified.

## 2026-12-25 · Codex · Social video playback

- Added public social video extraction, separate hover and viewer qualities, Reddit post and manifest fallbacks, and explicit provider players for recognised URLs. Extended the opted-in legacy poster check. See D022.
- Verified live hover and viewer playback in isolated Chromium sessions for an Instagram Reel, a Pinterest video and a Reddit post. The Reddit viewer selected a higher resolution than hover. Other providers and embedded playback used fixtures or URL checks. Private media, physical devices and Safari remain unverified.
- Fixed a browser test race by waiting for decoded video before playing. Passed all 45 Node tests, lint, type checking, formatting, production build, local documentation links and full production Chromium suite including ten axe scans. Kept the review server running.

## 2026-12-25 · Codex · Shared handoff

- Grouped phases 15–16, smart previews, social video playback, regression tests, screenshots and shared project memory for the GitHub handoff. The preceding verification covers this implementation.
