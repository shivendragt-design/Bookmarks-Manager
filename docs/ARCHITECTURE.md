# Frontend architecture

Use Node 24 and pnpm. Run `pnpm install` and `pnpm dev`. Run `pnpm test` for local storage, label and preview tests without a server. For production use `pnpm build` then `pnpm start`. Install Chromium with `pnpm exec playwright install chromium --only-shell` before running `node check.mjs`.

For browser checks, start the production build on a free port with `pnpm start -H 127.0.0.1 -p 3496`. In a second terminal run `APP_URL=http://127.0.0.1:3496 node check.mjs`. This avoids interference from the Next.js development overlay. Both tabs in the sync test share a Playwright browser context so they see the same local storage. The touch preview uses an isolated context. The script refreshes the screenshots in docs/.

The App Router layout installs the theme before paint. Folio CSS resolves System with prefers-color-scheme. The server page mounts a client library with local navigation, derived results and native modal dialogs. Picker in src/library/Controls.tsx uses Base UI Select for sort, scope and filing. A fixed positioner portals into the enclosing native dialog when present. Keep shortcut handlers behind the active popup. UI SDK card actions and the pickers share .folio-popup. A single Sonner Toaster lives in the app layout. src/library/feedback.tsx supplies custom content under one stable ID. tests/popups.mjs covers nested dismissal, focus, viewport bounds and notifications. Tailwind utilities handle composition.

The App Router page reads the collection query parameter per request, so the first rendered heading matches a direct link. For example, /?collection=motion-design opens Motion Design. src/library/destinations.ts restricts destinations to the static navigation groups and defaults to Design Inspiration for unknown values. Client navigation uses pushState and restores the destination on popstate. Filters, search text, drafts and saved URLs stay out of routing. Local empty states wait for the first storage read. Changing a collection name will require preserving its slug once names become editable.

Keep the drawer breakpoint in Library.tsx and globals.css aligned at 960px. Controls.tsx observes format widths and scroll position to indicate overflow without changing layout. Base UI supplies the swipe-dismissable navigation drawer and grouped tooltips. Tooltips in native dialogs portal into the open dialog. The viewer in src/library/Preview.tsx uses CSS scroll snap with media rendered only for the current and adjacent slides. Keyboard and button steps scroll instantly. The interaction checks in tests/interactions.mjs run through check.mjs with Chromium touch emulation.

src/library/use-shortcuts.ts handles document shortcuts and paste events. It ignores unrelated pastes and leaves form editing to the browser. src/library/link-label.ts derives display text from local records without remote requests or a storage migration.

src/library/data.ts describes the mock records. Array order represents capture order. WebP assets have dimensions recorded in sizes.json. The browser stores appearance and links on the current origin. Clearing site data removes them.

src/library/bookmark-store.ts reads the original localStorage links array without writing to it. The bookmarks:v1: storage key is a stable local ID. The first save uses the collection and normalized URL. Reusing that address after a move allocates a UUID. Duplicate checks compare current fields. Editing preserves savedAt and replaces one record, overlaying a legacy row on its first edit. Original URLs may remain in keys, the legacy array and cached previews.

Open drafts retain their source key through a WeakMap. Keep the original snapshot object when opening an editor. On submit, re-read storage and compare identity, location and title before writing. Web Locks serialize writes across cooperating tabs where available. Without them, simultaneous writes can still race. New records precede legacy entries, which keep their original order. Reads scan the local records. Revisit storage before scaling to large libraries.

useBookmarks refreshes on storage events and page restoration. Open previews keep their current result set. The recovery download contains only the raw storage entries that failed validation, including the entire original array if any of its rows failed. Treat this file as private. There is no automatic repair or import.

The native Dialog handles dismissal and focus restoration. Preview uses container dimensions and the source aspect ratio for fit and zoom. Inactive slides are inert. During zoom the strip stops accepting horizontal gestures so the media stage owns native touch scrolling. Pointer capture adds mouse dragging without rendering on every movement. Image and web detail preferences last for the viewer session. tests/viewer.mjs covers geometry, input and focus.

## Card interactions

Each Result in src/library/Media.tsx owns a UI SDK menu with a context trigger, a separate ellipsis button and original link. Keep the existing Base UI drawer and tooltips. The grid-density preference is applied by the pre-paint theme script in src/app/layout.tsx. Overlays stay outside column sizing. Clipboard failure leaves the bookmark untouched.

The Chromium suite runs tests/cards.mjs, including an isolated test that bundles Result and the UI SDK agent together with esbuild. The production page has no agent bridge. The optional esbuild install script is disabled in pnpm-workspace.yaml. Install platform-specific optional dependencies for the test binary.

## Public link previews

After local persistence, src/library/use-previews.ts sends opted-in links to POST /api/preview. The browser strips fragments and skips URLs with embedded credentials. No background backfill runs. Manual fetch uses the same path. Store fetch-previews and fetch-x-previews separately in localStorage. Reject text-only refreshes when a cached cover exists. IndexedDB stores preview:v1: records keyed by full URL, shared across collections. BroadcastChannel delivers successful updates to other tabs. A cache write failure leaves the session preview usable. Account for cache eviction and removal when implementing deletion.

The Node Route Handler accepts same-origin JSON with a declared size up to 8 KiB and caps concurrent requests at four per process. src/server/public-http.ts checks each target, including up to three redirects per resource. Only regular HTTP(S) hostnames on default ports with public IPv4 answers are supported. Connections use a checked address and the original TLS and HTTP host. Metadata extraction has an eight-second network budget. Read up to 256 KiB of HTML by default. Allow 2 MiB on supported social domains because public video metadata can appear late in the document. Parse HTML with htmlparser2. Sharp converts supported raster images under 4 MiB and up to 20 megapixels into a static WebP within 960 × 960. Remote HTML never enters the app DOM. Tests use local fixtures and a production route rejection check.

For direct X and Twitter status links, src/preview-source.ts identifies the numeric post ID and media index. Request FxTwitter JSON with a 1.9 second deadline, falling back on request failure to its HTML card with a 3.1 second deadline. Send only the post ID to these fixed endpoints and reject provider redirects. Prefer medium images on pbs.twimg.com. The original page remains a fallback. YouTube thumbnail loading overlaps the page request.

Try up to four distinct public cover URLs within the shared deadline. Sources include social tags, structured data, image links, video posters and likely content images. Treat body image selection as a heuristic. Never execute scripts from fetched markup or inject provider HTML into the app.

src/server/platform.ts handles public Vimeo oEmbed and Reddit post JSON, plus embedded Instagram, Pinterest and Substack images. src/server/snapshot.ts renders the bounded HTML response at a synthetic origin in offline sandboxed Chromium with scripts, service workers and outbound requests blocked. Only one capture runs at once. Install the headless shell with `pnpm exec playwright install chromium --only-shell` for this runtime feature. Missing browser support leaves metadata intact.

For X, select the requested attachment or the first one. Keep the best available video.twimg.com MP4 for the viewer and a lighter variant for grid hover. Read stream tags in the embed fallback. Remember the media check in the cached metadata. Keep old covers when no new poster is available.

POST /api/preview can issue an opaque playback handle for a public URL. GET on the same route accepts same-origin video requests with a valid handle and a single optional byte range. The in-process store holds up to 256 handles for one hour. Validate every hop through the shared pinned connection, restrict playback to MP4 and WebM and bound each response to 512 MiB and two minutes. Limit active streams to eight. Before distributed deployment replace the process-local handles and enforce authenticated quotas.

Direct and embedded MP4 and WebM clips below 4 MiB can use the local cache. Larger videos stream. Animated GIF and WebP resources under 4 MiB and up to 150 million cumulative pixels retain their encoded animation alongside the still. Static image pixel checks remain in force. The client derives a still when necessary and stores the clip separately under clip:v1: in IndexedDB. Only load a clip into the tile on eligible hover. Local raster uploads up to 10 MiB use a canvas capped at 1440px on the longest side and reject images over 20 megapixels. An atomic IndexedDB update preserves a custom cover during concurrent refresh. The preview cache now holds user-selected covers, so preserve it during migrations and cleanup.

A failed or imageless automatic new save schedules one retry after five seconds. Recheck the saved URL and preference first. Settings processes unique missing URLs serially with separate X consent, without changing save defaults. No persistent jobs. tests/visuals.mjs exercises the offline browser, retry, hover playback, reduced motion, upload races, persistence and bulk consent.

This is a local milestone. Before public deployment add authenticated quotas and network egress restrictions. Browser origin checks and per-process limits alone cannot prevent abuse by direct clients.

## Future services

Map local IDs to server IDs during opt-in import. Next Route Handlers will authorize requests through Better Auth and scope Drizzle queries to the current user in Neon PostgreSQL. Store media keys in PostgreSQL and bytes in Cloudflare R2. Queue enrichment via Inngest after saving the URL. A WXT client can call the same capture endpoint. None of these services are connected.

## Local collections

src/library/collections.ts uses useSyncExternalStore with a default server snapshot and the folio:collections:v1 localStorage entry. A same-tab event and browser storage events refresh labels, order and folded groups. Custom labels resolve after hydration. Unknown or removed custom destinations fall back to All Bookmarks. Local collection writes compare the previous snapshot before replacing it. They are not transactional across tabs. Undo for deletion checks that no later collection change would be overwritten. Bookmark drops use the existing edit path and retain the original save time. See D014 and tests/collections.mjs.

## Search

Library.tsx combines search scope, format, collection and source before sorting. search.ts parses the query once per render and matches normalized fields without modifying bookmark objects. SearchFilters.tsx derives options from the whole library, grouping removed collections as Unfiled. Hosts drop a leading www. and retain other subdomains. Artwork has a separate source. No search requests or query persistence. The scan is linear in library size for a fixed query. Revisit indexing before scaling. See tests/search.test.mjs and tests/search.mjs.

## Mobile gestures

Navigation.tsx uses Drawer.SwipeArea on coarse pointers through 960px. Keep the gutter’s click handler to prevent Chromium from retargeting touch input to adjacent cards. The drawer still owns movement and release.

use-viewer-touch.ts tracks one touch on the image stage. CSS allows native horizontal swipes and pinch zoom when fitted. The hook translates the dialog directly during a downward pull. Release uses a critically damped response driven by the last measured velocity. A new touch can interrupt it. Cancellation restores the stage. Double taps pass a normalized image coordinate to MediaStage before layout so zoom can center that point within scroll bounds. tests/gestures.mjs runs through check.mjs with Chromium touch input.

Preview.tsx observes strip width and realigns the selected slide when the viewport changes. Ignore scroll events during a width mismatch to avoid selecting a neighbour from the old pixel offset.

## Accessibility checks

check.mjs runs tests/accessibility.mjs using the local axe-core development dependency against the production server. The ten scans cover grid, global search, capture, a saved link, Settings, narrow grid and list, viewer, viewer details and drawer. The suite also checks keyboard navigation, shortcut persistence, reduced motion and forced colours. Verify screen reader speech and actual device input separately.

Library.tsx stores the single-keys preference on this origin and listens for storage changes. Header hints, the shortcut guide, document handlers and viewer actions reflect it. tests/link-button.mjs locates saved bookmark buttons by visible content because their names can include source and collection metadata.

## Browsing controls

Controls.tsx uses CSS sticky positioning with a one-pixel negative inset. IntersectionObserver toggles the separator and search action without continuous scroll measurement. Library.tsx checks the pinned position on search dismissal because immediate Escape can precede an observer callback. Navigation.tsx observes the scroll area and groups so overflow indicators follow folding, resizing and reordering.

Media.tsx shares SourceMark across plain and covered links. Source recognition requires no extra requests. Dismissed notifications become inert and subsequent feedback uses a new Sonner ID so an exit callback cannot remove a newer Undo. tests/browsing.mjs and tests/previews.mjs check focus, scrolling and card geometry.

## Social video playback

src/server/platform.ts finds direct CDN streams in Instagram, Pinterest, TikTok and Substack metadata. Reddit uses public post JSON, including crossposts and videos without covers. When needed, match the post ID in the Reddit embed document, keep its lightweight preview for hover and select the highest numeric local video rendition up to 1080p from the DASH manifest. Reddit video-only tracks may omit audio. Use the existing checked playback route. The client can derive a poster from the video when no usable cover exists.

src/preview-source.ts builds player URLs from recognised hosts and validated IDs. Short links can use the public destination returned after redirects. On explicit request the active viewer mounts a sandboxed cross-origin frame with a strict-origin referrer. No source HTML or arbitrary iframe URL is accepted. Closing the player or changing slides unmounts it. This player contacts the provider directly. Refresh preview to renew expired CDN links. See tests/platform.test.mjs and tests/visuals.mjs.
