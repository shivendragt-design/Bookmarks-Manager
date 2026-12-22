# Project decisions

## D001 · Local frontend first · Active

Use Next.js App Router, TypeScript, Tailwind and pnpm. Store captured links and appearance locally so the browsing workflow can be evaluated before introducing accounts or remote storage. Keep the future stack in [architecture](ARCHITECTURE.md). Do not use Supabase.

## D002 · Folio owns the interface · Active

Use the supplied semantic tokens, Allo font and interaction conventions. Recent.design informs layout and density. Keep artwork independent of theme so recognition survives theme changes. See [design](DESIGN.md).

## D003 · Shared repository memory · Active · 2026-12-23

Codex and Buildlog agents working in this checkout maintain the same Markdown handoff. This preserves decisions across providers and fresh conversations without depending on transcript access. The [root instructions](../AGENTS.md) define the workflow. Each agent needs access to those instructions and permission to write files.

## D004 · Independent local writes · Active · 2026-12-23

Save one localStorage entry per collection and normalized URL to prevent stale tabs from replacing unrelated saves. Read the original links array in place to avoid a destructive migration. Preserve unreadable entries for recovery. Defer immutable IDs and move semantics to library management.
