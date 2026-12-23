# Frontend architecture

Use Node 24 and pnpm. Run `pnpm install` and `pnpm dev`. Run `pnpm test` for local storage, label and preview tests without a server. For production use `pnpm build` then `pnpm start`. Install Chromium with `pnpm exec playwright install chromium --only-shell` before running `node check.mjs`.

For browser checks, start the production build on a free port with `pnpm start -H 127.0.0.1 -p 3496`. In a second terminal run `APP_URL=http://127.0.0.1:3496 node check.mjs`. This avoids interference from the Next.js development overlay. Both tabs in the sync test share a Playwright browser context so they see the same local storage. The touch preview uses an isolated context. The script refreshes the screenshots in docs/.

The App Router layout installs the theme before paint. Folio CSS resolves System with prefers-color-scheme. The server page mounts a client library with local navigation, derived results and native modal dialogs. Native selects and dialogs supply keyboard behaviour. Tailwind utilities handle composition.

The App Router page reads the collection query parameter per request, so the first rendered heading matches a direct link. For example, /?collection=motion-design opens Motion Design. src/library/destinations.ts restricts destinations to the static navigation groups and defaults to Design Inspiration for unknown values. Client navigation uses pushState and restores the destination on popstate. Filters, search text, drafts and saved URLs stay out of routing. Local empty states wait for the first storage read. Changing a collection name will require preserving its slug once names become editable.

Base UI supplies the swipe-dismissable navigation drawer and grouped tooltips. Tooltips in native dialogs portal into the open dialog. The preview strip uses CSS scroll snap with media rendered only for the current and adjacent slides. Keyboard and button steps scroll instantly. The interaction checks in tests/interactions.mjs run through check.mjs with Chromium touch emulation.

src/library/use-shortcuts.ts handles document shortcuts and paste events. It ignores unrelated pastes and leaves form editing to the browser. src/library/link-label.ts derives display text from local records without remote requests or a storage migration.

src/library/data.ts describes the mock records. Array order represents capture order. WebP assets have dimensions recorded in sizes.json. The browser stores appearance and links on the current origin. Clearing site data removes them.

src/library/bookmark-store.ts reads the original localStorage links array without writing to it. Each new record has a savedAt timestamp and its own bookmarks:v1: key derived from collection and normalized URL. A single write cannot replace other keys. Simultaneous saves of the same URL in the same collection target one key, so the last concurrent write can determine its title. New records precede legacy entries, which keep their original order. Reads scan the local records. Revisit storage before scaling to large libraries.

useBookmarks refreshes on storage events and page restoration. Open previews keep their current result set. The recovery download contains only the raw storage entries that failed validation, including the entire original array if any of its rows failed. Treat this file as private. There is no automatic repair or import.

## Public link previews

After local persistence, src/library/use-previews.ts sends opted-in links to POST /api/preview. The browser strips fragments and skips URLs with embedded credentials. No background backfill runs. Manual fetch uses the same path. The fetch-previews preference lives in localStorage. IndexedDB stores disposable preview:v1: records keyed by full URL, shared across collections. BroadcastChannel delivers successful updates to other tabs. A cache write failure leaves the session preview usable. Account for cache eviction and removal when implementing deletion.

The Node Route Handler accepts same-origin JSON with a declared size up to 8 KiB and caps concurrent requests at four per process. src/server/preview.ts checks each target, including up to three redirects per resource. Only regular HTTP(S) hostnames on default ports with public IPv4 answers are supported. Connections use a checked address and the original TLS and HTTP host. The network budget is eight seconds. Parse up to 256 KiB of HTML with htmlparser2. Sharp converts supported raster images under 4 MiB and up to 20 megapixels into a static WebP within 960 × 960. No remote HTML is rendered. Tests use local fixtures and a production route rejection check.

This is a local milestone. Before public deployment add authenticated quotas and network egress restrictions. Browser origin checks and per-process limits alone cannot prevent abuse by direct clients.

## Future services

Introduce stable IDs and a migration path before supporting renames or moves. Next Route Handlers will authorize requests through Better Auth and scope Drizzle queries to the current user in Neon PostgreSQL. Store media keys in PostgreSQL and bytes in Cloudflare R2. Queue enrichment via Inngest after saving the URL. A WXT client can call the same capture endpoint. None of these services are connected.
