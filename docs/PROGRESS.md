# Project progress — current snapshot

This is the authoritative, current project state. It replaces the older log now kept at `history/DEVELOPMENT_LOG.md`. Current phase: **Phases 1–3 implemented and verified; Phase 4 staging deployed and smoke-verified; production/DNS not started — await explicit approval**. All project documentation lives under `docs/`; `docs/` is the default destination for future documentation.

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
10. `PHASE_4_RUNBOOK.md` — staging/production commands, verification, backup/restore and rollback.
11. `reports/PHASE_4_REPORT.md` — staging deployment evidence and remaining gates.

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

## Phase 4 progress (2026-12-15)

Operator approved Phase 4 and chose: Wrangler login by the operator; separate staging names; `workers.dev` first with `greenmohawklabs.com` later; empty staging D1 with a fresh setup. Full runbook: `PHASE_4_RUNBOOK.md`.

- Read-only checks: Wrangler 4.173.0, `@astrojs/cloudflare` 14.4.11; `npx wrangler whoami` → not authenticated, no `CLOUDFLARE_API_TOKEN` in the environment, so no Cloudflare resource could be inspected or provisioned.
- Local wiring verified: `src/worker.ts` exports `EmDashWorker` default plus `EmDashRoom`, `EmDashRoomSite`, `PluginBridge`; `npx emdash doctor` reported scheduler wiring OK and 99 core migrations applied (CLI's `data.db`, not the app D1).
- `npx wrangler deploy --dry-run` succeeded with D1, R2, Sessions KV, Images, Assets and Durable Object bindings.
- Renamed production resources to `greenmohawklabs` / `greenmohawklabs-media`; added a `staging` environment in `wrangler.jsonc`; added `deploy:staging`, `deploy:production` scripts.
- Important: Astro 14's generated `dist/server/wrangler.json` drops `env` blocks — a plain `wrangler deploy --env staging` dry run showed **production** D1/R2. Added `scripts/make-staging-config.mjs`, which rewrites the generated config to staging names; dry-run with `--config dist/server/wrangler.staging.json` confirmed `greenmohawklabs-staging` D1 and `greenmohawklabs-media-staging` R2. Rebuild before every deploy because the generated config is build-time output.
- Operator completed `npx wrangler login`. `npx wrangler whoami` now succeeds with a broad permission set; `npx wrangler d1 list` returns no databases and `npx wrangler kv namespace list` returns none.
- R2 was initially disabled (`[code: 10042]`); the operator enabled it. `npm run deploy:staging` then provisioned KV `greenmohawklabs-staging-session`, D1 `greenmohawklabs-staging`, R2 `greenmohawklabs-media-staging`, DO `EmDashRoom`, and deployed the Worker with cron `* * * * *` at `https://greenmohawklabs-staging.jonathan-p-wheat.workers.dev` (Version `93895a8b-9f1b-4742-97cc-c97ce6990f46`).
- Operator completed the staging setup wizard and created a fresh Admin. Deployed smoke/privacy checks passed: public routes 200, missing/private/draft paths 404 with `private, no-store`, anonymous MCP/REST/auth 401, admin 302 to login, sitemaps 200 `private, no-store`, no `cloudflare-cdn-cache-control` header (Workers Cache not enabled). Details: `reports/PHASE_4_REPORT.md`.
- Backup: default `wrangler d1 export --remote` fails on EmDash FTS5 virtual tables; `--compatibility sqlite3_cli_only` produced a 112 KB SQL dump. Restore was not drilled (destructive). `emdash site export` not run (needs an Admin token). Full report details the rollback commands.
- Added `gml-staging` MCP server in `opencode.json` for `https://greenmohawklabs-staging.jonathan-p-wheat.workers.dev/_emdash/api/mcp`; operator created a staging Contributor and signed in via `/mcps`. Through it I read the operator's new draft experiment **"Multi-agent converation board"** (id `01M9XPRCPAQVCN71CC5SWHSWSB`, experiment_number 1, status draft, `access: public`, created 2026-12-15T20:36:58Z). It is on staging, not local; do not publish without reviewing `access`.
- Operator reported SMTP save failed because `EMDASH_ENCRYPTION_KEY` was missing (it is a Worker secret, not an admin setting). With approval, the existing local key was piped into `npx wrangler secret put EMDASH_ENCRYPTION_KEY --config dist/server/wrangler.staging.json`; `wrangler secret list` confirms the name only, value never printed, Worker health 200. Operator then saved Resend SMTP in staging Settings → Email and successfully used Send Test — staging email provider is active (operator-verified, not independently re-verified by agents).
- Operator published the staging experiment **"Multi-agent converation board"** manually at 2026-12-15T21:20:32Z. Verified via `gml-staging` MCP (status `published`, `access: public`, version 2) and anonymous HTTP: `/experiments` 200 and listed it, `/experiments/multi-agent-converation-board` 200, `/sitemap-experiments.xml` included its slug, homepage showed it. Project paths carried `private, no-store`.
- **Public→private transition verified on the deployed runtime:** the operator changed `access` to `private`, then published that change. `content_compare` confirmed `hasChanges: false`, live `access: private`, version 4. Anonymous HTTP then returned 404 for the detail URL (with and without a cache-busting query), removed it from `/experiments`, `/sitemap-experiments.xml` and the homepage, with `private, no-store` on project paths and no `cf-cache-status`/CDN cache header. No stale public copy was observed. This is staging only; no production publish.
- **Restricted state verified:** operator then changed `access` to `restricted` and published (live `access: restricted`, version 6, `hasChanges: false`). Anonymous detail URL returned **403** with only the allowlist: title, slug, `EXP-001`, containment notice; tagline withheld because `tagline_public_safe: 0`; no lifecycle, summary, description, SEO description or body. List, sitemap and homepage exclude it; `private, no-store` retained, no CDN cache header. Trusted Contributor via MCP can still read full data, as designed.
- **Editorial gotcha discovered:** changing `access` on a published entry in the admin stages a draft revision; the public site keeps serving the live value until the change is published. `content_get` showed the draft (`private`) while `content_list`/HTTP still showed live (`public`) until publish. Operators must publish access changes, not just save them. Documented in `PHASE_4_RUNBOOK.md`.
- **Cron confirmed on deployed Worker:** `wrangler tail greenmohawklabs-staging --format json` showed scheduled invocations with cron `* * * * *`, `outcome: "ok"`, `exceptions: []`, `entrypoint: default`. No scheduled item was due, so no publication message appeared.
- **Deployed media confirmed:** operator uploaded `FSM-20.jpg` (image/jpeg, id `01M9XSV5SK1E17RAE4HM1G9RNR`, storage key `01M9XSV5SKD90T5CWZQ7VDW301…jpg`) to the experiment and published `access: public` (version 9). Anonymous GET of `/_emdash/api/media/file/<storageKey>` → 200 `image/jpeg`, `cache-control: public, max-age=0, must-revalidate`; detail page embeds the storage key. Native media URLs are public, independent of project access — process rule unchanged. No confidential media used.
- **Production deployed (operator-approved):** `npm run deploy:production` uploaded Worker `greenmohawklabs` (Version `599b7a05-0157-4ff9-9bc0-8ef68c11111c`) at `https://greenmohawklabs.jonathan-p-wheat.workers.dev`, provisioning D1 `greenmohawklabs`, R2 `greenmohawklabs-media`, KV `greenmohawklabs-session`, DO `EmDashRoom`, cron `* * * * *`. Production `EMDASH_ENCRYPTION_KEY` set by piping the local value (name only verified, never printed). Operator completed the setup wizard and saved/tested Resend SMTP in production Settings → Email. Verified: public pages 200, admin 302 to login, MCP/content/auth 401 anonymous, sitemaps 200 `private, no-store`, health 200. No content was copied from staging; production D1 is empty apart from setup.
- **#2 custom domain completed:** the earlier failure was my typo (`greenmohawglabs.com` vs correct `greenmohawklabs.com`). Corrected apex route, kept `workers_dev: true`, rebuilt and deployed (Version `1c0b10eb-4edf-4e95-848c-773474dcde6d`). Deploy output lists both `https://greenmohawklabs.jonathan-p-wheat.workers.dev` and `greenmohawklabs.com (custom domain)`. DNS A records `104.21.82.71` / `172.67.197.189`; HTTPS probes on both hosts: homepage 200, `/experiments` 200 `private, no-store`, sitemap 200 `private, no-store`, admin 302, MCP 401. Staging config still has no production route.
- Operator completed the EmDash **Change domain** switch to `greenmohawklabs.com`, added a passkey on the new domain, and selected **Go live** under Site Status. Verified: no `noindex` robots tag on public pages, sitemap/robots URLs use `greenmohawklabs.com`, admin 302, MCP 401, project responses `private, no-store`. Staging badge/noindex state is resolved.
- Still open: **#3** destructive backup/restore drill. No commit or push.

## Outstanding verification requirements

- **Verified in Phase 2:** authenticated preview token behavior (valid signed token cannot bypass project paths); admin editing of the relation (operator-linked draft, draft-side `_references` confirmed); media upload fixture and reachability (harmless public-safe PNG); populated public/private/restricted truth-table over local HTTP in an isolated runtime; public→private transition in that runtime.
- **Verified in Phase 3:** public project detail/list routes, the restricted 403 containment notice with allowlisted metadata, populated local HTTP fixtures, internal links, and accessibility/best-practices/SEO audits. The public frontend now enforces the same policy as the sitemaps and APIs.
- **Phase 4 verified:** deployed staging smoke/privacy/cache headers; R2 binding and bucket; D1 export via compatibility mode; admin protected after setup.
- **Deferred to production or a later approved window:** stale public copies after an access change with populated content, live cron publication confirmation, deployed media upload, destructive restore drill, production email provider, production deployment and custom DNS.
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

Staging is deployed and verified, including public/private/restricted transitions and the restricted 403 allowlist. Remaining Phase 4 choices, each needing explicit approval: (1) deployed media upload/retrieval by the Admin (agent cannot authenticate as Admin); (2) confirm live cron execution from Worker logs; (3) production `npm run deploy:production` with its own secrets/email/setup; (4) add `greenmohawklabs.com` to config and Cloudflare DNS; (5) destructive backup/restore drill. Remember passkeys are domain-bound: set up production on its final host (or set `EMDASH_SITE_URL` before setup), and staging's Resend SMTP/E2E key are not shared with production. Keep the operator-owned Contributor credential local; agents create drafts only and the operator reviews `access` before publishing. Do not commit or push without explicit approval.

## Verification tooling note

OpenCode Browse is available: `browser.tabs.list` works and the tool set covers tabs, snapshots, clicks, fills, console, network and Lighthouse. Phase 3 used it for the public accessibility/best-practices/SEO audit (1.00 each). It was not used for authenticated editor checks because no admin session exists in it; the operator verified admin views in their own browser.

## Documentation housekeeping validation (2026-12-10)

- All moved tracked files were relocated with `git mv`; historical reports were only edited to repair documentation paths and add historical/superseded notices.
- Reference check across 56 markdown files: 0 missing references (`checkrefs` script run from a temp directory; not part of the project).
- `node --test tests/access.test.mjs` → 6/6 pass; `node tests/privacy-fixtures.mjs` → 15/15 pass; `npm run typecheck` → 0 errors/warnings/hints; `npm run build` → complete.
- Generated artifacts reviewed: `.emdash/schema.json` and `.emdash/types.ts` are tracked generated files; `.emdash/migrations.json`, `.env*`, `.wrangler/`, `data.db*`, `dist/` and `.astro/` are ignored. `.DS_Store` is tracked. Recommendations are reported to the operator; no unfamiliar files were deleted.
