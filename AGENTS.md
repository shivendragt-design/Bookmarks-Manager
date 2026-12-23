<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Bookmarks Manager

Read docs/PRODUCT.md and docs/ARCHITECTURE.md before changing behaviour. Keep the docs current. Follow Folio/AGENTS.md and read Folio/DESIGN.md, README.md, tokens.json and both stylesheets before UI changes. Keep the specimen separate. Preserve the Allo licence and artwork provenance.

Use pnpm and strict TypeScript. Validate external URLs, render plain text and never inline untrusted markup. Keep storage local. The scoped preview Route Handler is the only server integration in this milestone. Preserve opt-in fetching and validate every destination, including covers and redirects.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Run `node check.mjs` against the production server as described in [architecture](docs/ARCHITECTURE.md) to refresh screenshots and check interactions. Inspect narrow layouts, keyboard focus, dark mode and reduced motion.

## Shared project memory for Codex and Buildlog

Apply this workflow automatically in this checkout, including resumed conversations and switches between agents. Do not wait for a reminder. The same files serve both apps.

### Before working

1. Read [current context](docs/CONTEXT.md), [decisions](docs/DECISIONS.md) and the latest entries in the [changelog](docs/CHANGELOG.md). Read the relevant product, architecture, design and roadmap sections.
2. Check `git status --short --branch`, `git log -3 --oneline`, `git diff` and `git diff --cached`. Inspect relevant untracked files directly. Verify the actual code before relying on a summary.
3. Preserve work from other sessions. If a change conflicts with active work, resolve the overlap before editing. Current user instructions take precedence over older plans.

### Before handing back work

After any meaningful implementation, confirmed decision, scope change or interruption, do the following while the context is fresh, even if nothing was committed.

- Re-read the affected memory files to catch concurrent edits. Merge new information and preserve unrelated work.
- Refresh docs/CONTEXT.md in place. Keep it to one short page with current state, unfinished work, blockers, last checks and next step. Separate approved tasks from proposals.
- Append a dated entry to docs/CHANGELOG.md with the app or agent if known, changes, affected areas and verification or gaps. Add a commit ID only if it exists.
- Append consequential decisions and their rationale to docs/DECISIONS.md. If reversing one, reference the earlier entry and mark it superseded. Keep suggestions out of the decision record.
- Update PRODUCT, ARCHITECTURE, DESIGN or ROADMAP when their facts change. Review the resulting files for consistency and working links.
- Record only durable project facts. Omit credentials, private URLs, user bookmarks, raw chats and personal data. Skip routine Q&A and no-op sessions. If writes are unavailable, provide a short handoff in the response and flag the unsaved update.

These updates do not authorize commits, pushes or edits outside this project.
