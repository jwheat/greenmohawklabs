# Agent instructions

Read PRODUCT.md, DESIGN.md, ARCHITECTURE.md, DATA_MODEL.md, IMPLEMENTATION_PLAN.md and PROGRESS.md before work. HANDOFF_PROMPT.md is the reusable session entry point. Phase 0 evidence is in PHASE_0_REVIEW.md; operator-approved Phase 1 decisions are in PHASE_1_DECISIONS.md (these supersede conflicting earlier proposals). Treat installed code and version-specific docs as technical evidence; planning docs describe intent, not guaranteed APIs.

Start with Phase 0 unless PROGRESS.md establishes a later approved task. Inspect git status and existing files; preserve user changes. Prefer native EmDash capabilities and minimal dependencies. Do not replace CMS, introduce Forge, rewrite admin or expand scope without approval. Keep code typed, accessible, maintainable and tested. Follow existing project conventions. Never invent CLI commands or APIs; verify help/types/docs first.

Privacy is a release blocker. Apply shared fail-closed visibility policy and test native exposure paths, not just frontend filters. Never publish real content, deploy production, change DNS, delete data, rotate credentials or provision paid resources without explicit approval. Do not commit secrets or log tokens. Ask operator for authentication steps when needed.

At session end update PROGRESS.md with completed work, files changed, exact verification commands/results, decisions, blockers, next task and any manual steps. Mark unrun tests explicitly. Do not claim success without evidence. Keep documentation synchronized with approved decisions. Offer a concise handoff; do not commit or push unless requested.
