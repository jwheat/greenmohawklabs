# Project progress — current snapshot

This is the authoritative, current project state. It replaces the older log now kept at `history/DEVELOPMENT_LOG.md`. Current phase: **Phases 1–3 implemented and verified; Phase 4 (staging/production) not started — await operator direction**. All project documentation lives under `docs/`; `docs/` is the default destination for future documentation.

## Where to start

1. `../AGENTS.md` (repository root) — working rules and entry point.
2. This file — current state, risks and next action.
3. `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATA_MODEL.md` — intent and design.
4. `IMPLEMENTATION_PLAN.md` — milestone scope.
5. `decisions/PHASE_1_DECISIONS.md` — operator-approved decisions that supersede earlier proposals.
6. `reports/PHASE_1_REPORT.md`, `reports/PHASE_2_REPORT.md`, `reports/PHASE_3_REPORT.md` — implementation and verification evidence.
7. `reports/PHASE_0_REVIEW.md` — historical independent review; `agents/HANDOFF_PROMPT.md` and `agents/PHASE_1_PROMPT.md` are historical and marked as such.
8. `MEDIA_POLICY.md` — public-safe-only rule for all uploads; `LAB_BACKLOG.md` — editorial backlog.
9. `RELATIONS_CHEATSHEET.md` — one-page rule and admin steps for experiment/entry links and draft-vs-live state.

## Current state

- EmDash `1.7.1` on Astro/Cloudflare with local D1 and R2 bindings. Native admin, schema, content editing and MCP remain intact.
- Phase 0 reconnaissance and independent review: complete, accepted (`reports/PHASE_0_REVIEW.md`).
- Phase 1 schema and privacy implementation: **implemented, reviewed and accepted by the operator**. Schema is `seed/seed.json`; `experiments`/`entries`, one `experiment_entries` relation (`maxParentsPerChild: 1`, both sides bound), native taxonomies, `access` and `association_type` fields. `emdash-env.d.ts` regenerated with `node scripts/generate-types.mjs`.
- Privacy implementation: fail-closed `public`/`private`/`restricted` policy, restricted metadata-only projection, isolated internal parent adapter, public loaders, both sitemap overrides, `LiveSearch` removed, search/preview gates, non-cacheable project responses. Media is public-safe only by policy (`MEDIA_POLICY.md`).
- The operator verified native editorial workflow success: created **Experiment "Green Mohawk Labs" (EXP-000)** and **Entry "The Laboratory Awakens"**, confirming native editorial creation, draft persistence, and bidirectional relationship display in the admin. This closes the editorial workflow item that was previously marked unverified.
- Regression tests (`tests/access.test.mjs`, `tests/privacy-fixtures.mjs`), `npm run typecheck` and `npm run build` have passed. The dev server was restarted with the applied schema and is running locally at `http://localhost:4321`.

## Phase 2 result (2026-12-10)

Authority: `agents/PHASE_2_PROMPT.md`. Full evidence, exact sanitized commands and conditions are in `reports/PHASE_2_REPORT.md`. No Phase 3 work was started.

- Versions `emdash` and `@emdash-cms/cloudflare` pinned to `1.7.1` in `package.json` and `package-lock.json`; upgrade checklist added to `ARCHITECTURE.md`. Baseline and final regressions pass: 6/6 access tests, 15/15 privacy fixtures, `npm run typecheck` 0 diagnostics, `npm run build` complete.
- Native MCP connected as a dedicated Contributor (`assistant@greenmohawglabs.com`, role 20) via operator `/mcps` OAuth sign-in with only `content:read`, `content:write`, `media:read`, `media:write`. Anonymous MCP → 401; discovery works; `opencode mcp list` → `✓ gml-site connected`. Existing docs MCP configs unchanged; no secret in `opencode.json`.
- Authenticated Contributor could list/read all drafts, locate EXP-000 without duplicating, create and update a private draft with explicit title/date, and read taxonomy terms. Native refusal verified: publish, schedule, published-create, schema reads and taxonomy term creation all failed with scope/permission errors; persisted status stayed draft.
- **MCP limitation:** reference fields are storage-less and MCP exposes no relation tool, so the experiment link could not be set through MCP. The operator set it in the admin editor; the draft's link is held in its draft revision `_references`, while the live reference table only reflects published edges. Documented in `MCP_SETUP.md` and `agents/LAB_CAPTURE.md`.
- One genuine private draft created and updated through MCP: **Giving the Laboratory Its First AI Research Assistant**, linked to EXP-000 by the operator, still draft/private. "The Laboratory Awakens" and EXP-000 remain draft/private and otherwise unchanged.
- Harmless 1×1 transparent PNG uploaded via `media_upload`; `media_get` succeeded and the anonymous native media URL returned 200 `image/png` — confirming that native media is public regardless of entry access.
- Isolated disposable runtime on `localhost:4322` with a copied D1 (no change to live data, bindings or server) hosted synthetic fixtures. Populated HTTP checks: sitemaps list only public records; native search/content/preview APIs deny as designed; a valid locally signed preview token returns 404 on project paths and leaks no fixture data; a public→private transition removed the entry from the sitemap with `private, no-store` retained.
- Invitation issue diagnosed: EmDash's dev console email provider logs invites to `.astro/dev.log` instead of delivering them; no pending-invite UI exists. The operator re-invited the correct address and used the locally logged link. Details in `history/DEVELOPMENT_LOG.md`.

Deferred, not failed: public project detail/list routes and the restricted 403 notice are Phase 3 (their 404s are unimplemented routes, not privacy passes); Cloudflare edge caching and deployed access-change transitions are Phase 4.

## Phase 3 result (2026-12-10)

Operator approved Phase 3. Evidence and exact commands: `reports/PHASE_3_REPORT.md`.

- Built the public frontend with `DESIGN.md` tokens and responsive, accessible styling: Lab Entrance, The Lab, Lab Notes, experiment/entry details, Workbench, Releases, About and themed 404. Native admin, starter posts/pages, metadata and sitemap overrides are unchanged.
- All public reads go through the shared fail-closed policy. Detail pages use `decideProjectDetail()`; restricted records return **403** with only the approved metadata allowlist (title, slug, experiment number, explicitly public-safe tagline, notice) and no body, summary, media or SEO data; private/draft/inconsistent/unknown return 404.
- Fixed two correctness gaps discovered while wiring the frontend: parent edges must be resolved with the database ULID from `data.id` (site `entry.id` is the slug), and anonymous pages must use EmDash's public `getRequestContext()` for the scoped DB (`locals.emdash.db` is absent there). Added `tests/loaders.test.mjs`; 2 assertions pass.
- Isolated disposable runtime with synthetic fixtures: public lists/details correct; restricted 403 notice correct with no secret strings; private, draft and inconsistent-with-parent entries 404; forged `_preview` on project path 404; sitemaps list only public records; 8 internal links with 0 broken; Lighthouse `/experiments` → Accessibility 1.00, Best Practices 1.00, SEO 1.00 (heading-order issue fixed with an sr-only `h2`).
- Live routes re-probed: all planned pages 200, missing/draft routes 404, native `/posts/welcome` 200, admin 302, sitemap 200; no private content in public bodies.
- Regressions: `node --test tests/access.test.mjs` 6/6; `node tests/privacy-fixtures.mjs` 15/15; `node --test tests/loaders.test.mjs` 1/1; `npm run typecheck` 0 diagnostics (33 files); `npm run build` complete. No publish, deploy, DNS or commit.

## Outstanding verification requirements

- **Verified in Phase 2:** authenticated preview token behavior (valid signed token cannot bypass project paths); admin editing of the relation (operator-linked draft, draft-side `_references` confirmed); media upload fixture and reachability (harmless public-safe PNG); populated public/private/restricted truth-table over local HTTP in an isolated runtime; public→private transition in that runtime.
- **Verified in Phase 3:** public project detail/list routes, the restricted 403 containment notice with allowlisted metadata, populated local HTTP fixtures, internal links, and accessibility/best-practices/SEO audits. The public frontend now enforces the same policy as the sitemaps and APIs.
- **Deferred to Phase 4:** Cloudflare edge-cache behavior, stale public copies after access changes in a deployed runtime, production email provider, backup/restore and deployment.
- No production deployment, DNS change, paid provisioning or credential creation for production has been performed. The Contributor credential is local and expiring.

## Open risks

1. **Media**: native media URLs are public; only public-safe media may ever be uploaded. Process rule, not a technical gate.
2. **Internal-table coupling**: the parent adapter reads EmDash 1.7.1 internals; re-verify after any EmDash upgrade.
3. **Mutation consistency**: no write-time hook enforces `association_type`; the authoritative read-time check denies inconsistent records. Consider an editor guard or admin guidance later.
4. **Preview**: tokens are unrevocable bearer capabilities. Generation is gated and project paths were tested with a valid local token (404, no data leak); production token handling remains a staging item.
5. **Caches**: project responses use `private, no-store`; edge behavior remains a staging item.
6. **Defaults**: neutral titles/slugs and current timestamps are supplied explicitly; no dynamic field defaults exist.
7. **Draft-side reference staleness (observed and resolved 2026-12-10):** the operator linked the new draft to EXP-000, then removed the Experiment from the child entry; the parent-side draft revision was briefly stale. Read-only re-check after the operator removed the entry from EXP-000's Entries field: child draft revision `_references.experiment: []`, experiment draft revision (version 6, saved 19:43:34) `_references.entries: [01M9GHH9M14PP3CH9VHMTWV7X7]` only, and live `_emdash_content_references` unchanged (original edge only). Resolved; no content was changed by agents and no public exposure occurred. Reminder: verify both sides in admin after draft-side relation edits, and never hand-edit SQLite while the server runs.

## Next action

Phases 0–3 are complete. Await operator direction before **Phase 4 — staging and production**. That phase must verify Cloudflare bindings/migrations/secrets/R2, run staging smoke and privacy tests against a deployed runtime, check edge-cache and stale public copies after access changes, and document backup/restore and rollback. Deploy staging, production, DNS or rotate credentials only with explicit approval. Keep the operator-owned Contributor credential local; agents create drafts only and the operator reviews `access` before publishing. Do not commit or push without explicit approval.

## Verification tooling note

OpenCode Browse is available: `browser.tabs.list` works and the tool set covers tabs, snapshots, clicks, fills, console, network and Lighthouse. Phase 3 used it for the public accessibility/best-practices/SEO audit (1.00 each). It was not used for authenticated editor checks because no admin session exists in it; the operator verified admin views in their own browser.

## Documentation housekeeping validation (2026-12-10)

- All moved tracked files were relocated with `git mv`; historical reports were only edited to repair documentation paths and add historical/superseded notices.
- Reference check across 56 markdown files: 0 missing references (`checkrefs` script run from a temp directory; not part of the project).
- `node --test tests/access.test.mjs` → 6/6 pass; `node tests/privacy-fixtures.mjs` → 15/15 pass; `npm run typecheck` → 0 errors/warnings/hints; `npm run build` → complete.
- Generated artifacts reviewed: `.emdash/schema.json` and `.emdash/types.ts` are tracked generated files; `.emdash/migrations.json`, `.env*`, `.wrangler/`, `data.db*`, `dist/` and `.astro/` are ignored. `.DS_Store` is tracked. Recommendations are reported to the operator; no unfamiliar files were deleted.
