# Agent instructions

## Entry point

1. Read **`docs/PROGRESS.md`** first — it is the authoritative current state, risks and next action.
2. Read this file, then `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md` and `docs/IMPLEMENTATION_PLAN.md` for intent.
3. Read `docs/decisions/PHASE_1_DECISIONS.md` before changing architecture; these operator-approved decisions supersede earlier proposals.
4. Read `docs/reports/PHASE_1_REPORT.md` and `docs/reports/PHASE_0_REVIEW.md` for evidence. Older prompt/handoff files in `docs/agents/` are historical and marked as such.
5. All new project documentation goes under `docs/`; keep the repository root limited to code/config, `AGENTS.md` and `README.md`.

Work only on the current approved task listed in `docs/PROGRESS.md`; do not restart completed phases. Inspect git status and existing files and preserve user changes. Prefer native EmDash capabilities and minimal dependencies. Do not replace CMS, introduce Forge, rewrite admin or expand scope without approval. Keep code typed, accessible, maintainable and tested. Follow existing project conventions. Never invent CLI commands or APIs; verify help/types/docs first.

Privacy is a release blocker. Apply the shared fail-closed access policy and test native exposure paths, not just frontend filters. Never publish real content, deploy production, change DNS, delete data, rotate credentials or provision paid resources without explicit approval. Do not commit secrets or log tokens. Ask the operator for authentication steps when needed.

At session end update `docs/PROGRESS.md` with current status and next action; put detailed session history in `docs/history/DEVELOPMENT_LOG.md`. Record completed work, files changed, exact verification commands/results, decisions, blockers and manual steps. Mark unrun tests explicitly. Do not claim success without evidence. Offer a concise handoff; do not commit or push unless requested.

OpenCode Browse is available for browser-assisted verification; confirm its capabilities before relying on it for acceptance checks.
