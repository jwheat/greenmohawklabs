# Reusable coding-agent handoff

> **Historical document.** This was the Phase 0 entry point. Phase 0 and Phase 1 are complete. For current state and the next task, read `../PROGRESS.md` and `../../AGENTS.md`; do not follow the Phase 0-only instructions below.

You are working on Green Mohawk Labs, an existing EmDash/Astro project. Read ../../AGENTS.md and every document it references, especially ../PROGRESS.md and ../IMPLEMENTATION_PLAN.md. Also read ../reports/PHASE_0_REVIEW.md (verification evidence) and ../decisions/PHASE_1_DECISIONS.md (operator-approved decisions that supersede earlier proposals). Inspect the actual repository and git status before making changes. Continue the next approved task; do not assume another agent's claims are verified. Preserve existing work.

For the first session, perform Phase 0 reconnaissance only. Verify installed versions, configuration, CLI help, schema/seed mechanisms, relationship and field types, publication states, privacy exposure paths, media authorization and MCP authentication/roles. Run safe baseline checks where possible. Do not change schemas, build the frontend, reset data, deploy or publish content yet. Report exact findings, recommended mappings, blockers and the next implementation steps. Update ../PROGRESS.md with evidence and stop for review.

For subsequent sessions, implement only the approved milestone, run relevant tests, document results and update ../PROGRESS.md before handing back control. If a requirement cannot be met natively, explain alternatives rather than silently expanding scope. Never expose secrets or private content. Ask before destructive actions or external deployment.
