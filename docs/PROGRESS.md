# Project progress — current snapshot

This is the authoritative, current project state. It replaces the older log now kept at `history/DEVELOPMENT_LOG.md`. Current phase: **Phase 1 implemented and accepted; Phase 2 not started**. All project documentation lives under `docs/`; `docs/` is the default destination for future documentation.

## Where to start

1. `../AGENTS.md` (repository root) — working rules and entry point.
2. This file — current state, risks and next action.
3. `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATA_MODEL.md` — intent and design.
4. `IMPLEMENTATION_PLAN.md` — milestone scope.
5. `decisions/PHASE_1_DECISIONS.md` — operator-approved decisions that supersede earlier proposals.
6. `reports/PHASE_1_REPORT.md` — implementation and verification evidence.
7. `reports/PHASE_0_REVIEW.md` — historical independent review; `agents/HANDOFF_PROMPT.md` and `agents/PHASE_1_PROMPT.md` are historical and marked as such.
8. `MEDIA_POLICY.md` — public-safe-only rule for all uploads; `LAB_BACKLOG.md` — editorial backlog.

## Current state

- EmDash `1.7.1` on Astro/Cloudflare with local D1 and R2 bindings. Native admin, schema, content editing and MCP remain intact.
- Phase 0 reconnaissance and independent review: complete, accepted (`reports/PHASE_0_REVIEW.md`).
- Phase 1 schema and privacy implementation: **implemented, reviewed and accepted by the operator**. Schema is `seed/seed.json`; `experiments`/`entries`, one `experiment_entries` relation (`maxParentsPerChild: 1`, both sides bound), native taxonomies, `access` and `association_type` fields. `emdash-env.d.ts` regenerated with `node scripts/generate-types.mjs`.
- Privacy implementation: fail-closed `public`/`private`/`restricted` policy, restricted metadata-only projection, isolated internal parent adapter, public loaders, both sitemap overrides, `LiveSearch` removed, search/preview gates, non-cacheable project responses. Media is public-safe only by policy (`MEDIA_POLICY.md`).
- The operator verified native editorial workflow success: created **Experiment "Green Mohawk Labs" (EXP-000)** and **Entry "The Laboratory Awakens"**, confirming native editorial creation, draft persistence, and bidirectional relationship display in the admin. This closes the editorial workflow item that was previously marked unverified.
- Regression tests (`tests/access.test.mjs`, `tests/privacy-fixtures.mjs`), `npm run typecheck` and `npm run build` have passed. The dev server was restarted with the applied schema and is running locally at `http://localhost:4321`.

## Outstanding verification requirements (retained from Phase 1)

- Authenticated preview token behavior: confirm a signed token cannot bypass project access. No token has been created.
- Authenticated admin editing and relation cardinality in the UI (cardinality verified in the D1 schema; live UI verification is now covered in part by the operator's editorial test).
- Media upload fixture and reachability: no upload performed; public media route behavior confirmed by source inspection and a 404 probe only.
- Cloudflare edge-cache behavior and stale public copies after access changes: staging item.
- Runtime fixtures in the live application: the full truth table was exercised against a disposable seeded D1 copy, not through live HTTP with populated content.
- No production deployment, DNS change, paid provisioning or credential creation has been performed.

## Open risks

1. **Media**: native media URLs are public; only public-safe media may ever be uploaded. Process rule, not a technical gate.
2. **Internal-table coupling**: the parent adapter reads EmDash 1.7.1 internals; re-verify after any EmDash upgrade.
3. **Mutation consistency**: no write-time hook enforces `association_type`; the authoritative read-time check denies inconsistent records. Consider an editor guard or admin guidance later.
4. **Preview**: tokens are unrevocable bearer capabilities; generation is gated in code but authenticated behavior is unverified.
5. **Caches**: project responses use `private, no-store`; edge behavior remains a staging item.
6. **Defaults**: neutral titles/slugs and current timestamps are supplied explicitly; no dynamic field defaults exist.

## Next action

Begin **Phase 2 — native MCP draft proof**, only on operator direction. The operator creates a dedicated Contributor token; no tokens are committed. Agents create drafts only and must not publish; the operator reviews `access` before publishing.

## Verification tooling note

OpenCode Browse is available for browser-assisted verification (in-app browser tools). Its exact capabilities and reliability for authenticated editorial flows have **not** been confirmed; confirm them before relying on it for any acceptance check.

## Documentation housekeeping validation (2026-12-10)

- All moved tracked files were relocated with `git mv`; historical reports were only edited to repair documentation paths and add historical/superseded notices.
- Reference check across 56 markdown files: 0 missing references (`checkrefs` script run from a temp directory; not part of the project).
- `node --test tests/access.test.mjs` → 6/6 pass; `node tests/privacy-fixtures.mjs` → 15/15 pass; `npm run typecheck` → 0 errors/warnings/hints; `npm run build` → complete.
- Generated artifacts reviewed: `.emdash/schema.json` and `.emdash/types.ts` are tracked generated files; `.emdash/migrations.json`, `.env*`, `.wrangler/`, `data.db*`, `dist/` and `.astro/` are ignored. `.DS_Store` is tracked. Recommendations are reported to the operator; no unfamiliar files were deleted.
