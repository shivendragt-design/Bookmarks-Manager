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
