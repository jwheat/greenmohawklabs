# Implementation plan

Work in small verified milestones. Do not start frontend until feasibility gate passes. Each phase ends with tests, PROGRESS.md update and a concise handoff. Ask before destructive actions, production deployment or scope expansion. Operator-approved Phase 1 decisions are in `decisions/PHASE_1_DECISIONS.md`; Phase 0 evidence is in `reports/PHASE_0_REVIEW.md`.

## 0 — Reconnaissance (COMPLETE)
Inspect existing project and installed version. Confirm clean working baseline, dev command, schema tooling, native fields, relationships, media, auth, MCP and public API exposure. Identify supported reproducible schema approach. Record findings, exact commands, constraints and proposed mappings. Acceptance met: existing admin and frontend still run; no destructive changes; feasibility risks identified in `reports/PHASE_0_REVIEW.md`.

## 1 — Content model and privacy proof (IN PROGRESS)
Implement version-controlled experiments/entries schema via supported tooling; preserve existing Pages/Posts. Create disposable EXP-000 and standalone/associated entries in disposable local copies. Verify editor, relationship selection, draft/publish, title fallback and taxonomy. Implement shared fail-closed access enforcement (public/private/restricted), association consistency, restricted metadata projection, search/sitemap/preview gating and safe caching. Test every DATA_MODEL truth-table row, direct URL, list, search/suggest, both sitemaps, native anonymous APIs, preview and cache transitions. Acceptance: reproducible initialization on disposable data, non-destructive evolution path, privacy tests pass, documented repeatable D1 path, actual local D1 verified after operator-coordinated application. If blocked, stop and report options before proceeding.

## 2 — Agent publishing proof (COMPLETE, conditional)
Native MCP connected with an operator-created Contributor OAuth credential; draft list/get/create/update verified, publication/schedule/schema/taxonomy calls natively refused, harmless media upload verified, valid-token preview gate and populated isolated runtime fixtures exercised. One genuine private draft was created for EXP-000 and linked in the admin; it remains a draft. Credentials were not committed. Findings: MCP cannot set reference fields (admin fallback required); public project routes and the restricted notice are Phase 3; edge-cache transitions are Phase 4. Evidence and conditions: `reports/PHASE_2_REPORT.md`.

## 3 — Public frontend (COMPLETE)
DESIGN.md tokens, responsive navigation, homepage, experiment/entry indexes and details, Workbench, Releases, About and 404 implemented with the shared fail-closed policy. Native Portable Text renderer and Image component used; empty states and filters included; metadata and sitemaps limited to visible content. Closed two privacy correctness gaps found during implementation: parent edges must be looked up by database ULID (not slug), and anonymous pages must read the scoped DB from `getRequestContext()` (not `locals.emdash.db`). Isolated populated runtime checks and Lighthouse (1.00 accessibility/best-practices/SEO) passed; regressions green. Evidence: `reports/PHASE_3_REPORT.md`.

## 4 — Staging and production (STAGING COMPLETE, PRODUCTION PENDING)
Staging deployed with isolated D1/R2/KV/DO bindings and cron trigger; deployed smoke/privacy/cache checks passed and admin is protected after operator setup. Astro 14 drops `env` blocks from its generated config, so a scripted staging config prevents accidental production binding use. D1 export requires `--compatibility sqlite3_cli_only` because of EmDash FTS5 tables. Still gated: populated edge-cache/stale-copy test, deployed media upload, live cron confirmation, restore drill, production deployment and `greenmohawklabs.com` DNS. Evidence: `reports/PHASE_4_REPORT.md`, `PHASE_4_RUNBOOK.md`.

## Later / not MVP
Custom quick-capture UI only if native editor proves too cumbersome; CLI wrapper, voice/email capture, AI editing, subscriptions, RSS enhancements, automated journals, product marketplace. Record ideas without implementing them prematurely.
