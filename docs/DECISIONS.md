# Project decisions

## D001 · Local frontend first · Active

Use Next.js App Router, TypeScript, Tailwind and pnpm. Store captured links and appearance locally so the browsing workflow can be evaluated before introducing accounts or remote storage. Keep the future stack in [architecture](ARCHITECTURE.md). Do not use Supabase.

## D002 · Folio owns the interface · Active

Use the supplied semantic tokens, Allo font and interaction conventions. Recent.design informs layout and density. Keep artwork independent of theme so recognition survives theme changes. See [design](DESIGN.md).

## D003 · Shared repository memory · Active · 2026-12-23

Codex and Buildlog agents working in this checkout maintain the same Markdown handoff. This preserves decisions across providers and fresh conversations without depending on transcript access. The [root instructions](../AGENTS.md) define the workflow. Each agent needs access to those instructions and permission to write files.

## D004 · Independent local writes · Active · 2026-12-23

Save one localStorage entry per collection and normalized URL to prevent stale tabs from replacing unrelated saves. Read the original links array in place to avoid a destructive migration. Preserve unreadable entries for recovery. Defer immutable IDs and move semantics to library management.

## D005 · Stable previews and compact navigation · Active · 2026-12-23

Keep preview controls fixed while the artwork changes. Use native scroll snap for swipes so the browser owns finger tracking and momentum. Use Base UI for the left drawer and tooltips to share focus, dismissal and hover timing behaviour. Keep native preview and capture dialogs. The app overrides Folio's mobile rail and wrapping filters to preserve room for content.

## D006 · Local link recognition and paste · Partially superseded by D008 · 2026-12-23

Derive link labels from user titles and URL segments until the media milestone. Avoid remote favicon lookups and preserve original records. Accept a single HTTP or HTTPS link from a user paste outside editable controls and open a draft. Require an explicit save.

## D007 · Destination URLs and filing defaults · Active · 2026-12-23

Resolve the initial destination from a validated collection slug on the server, then use browser history for local navigation. This keeps the selected collection through reload without briefly showing another destination. Settings stays a dialog. Explicit Add actions target the active filing destination. Paste and aggregate views default to Inbox. Always allow manual selection.

## D008 · Optional public previews · Active · 2026-12-23

Phase 6 supersedes the extraction deferral in D006. Keep its paste and fallback rules. Fetch public metadata and static covers through a limited Next.js Route Handler. Require initial opt-in because a saved URL can contain private information. Save locally first and keep previews in a separate disposable IndexedDB cache so failed requests and large images cannot overwrite the bookmark or use its localStorage quota. Keep accounts, managed storage and background jobs deferred.
