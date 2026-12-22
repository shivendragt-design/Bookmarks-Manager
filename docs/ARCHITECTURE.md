# Frontend architecture

Use Node 24 and pnpm. Run `pnpm install` and `pnpm dev`. For production use `pnpm build` then `pnpm start`. Install Chromium with `pnpm exec playwright install chromium --only-shell` before running `node check.mjs`.

The App Router layout installs the theme before paint. Folio CSS resolves System with prefers-color-scheme. The server page mounts a client library with local navigation, derived results and native modal dialogs. Native selects and dialogs supply keyboard behaviour. Tailwind utilities handle composition.

src/library/data.ts describes the mock records. Array order represents capture order. WebP assets have dimensions recorded in sizes.json. The browser stores appearance and links on the current origin. Clearing site data removes them.

Introduce stable IDs, timestamps and a repository interface before replacing mock data. Next Route Handlers will authorize requests through Better Auth and scope Drizzle queries to the current user in Neon PostgreSQL. Store media keys in PostgreSQL and bytes in Cloudflare R2. Queue enrichment via Inngest after saving the URL. A WXT client can call the same capture endpoint. None of these services are connected.
