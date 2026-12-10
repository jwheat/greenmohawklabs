# Development log (historical)

This file is the original progress log retained verbatim as historical evidence. It records Phase 0 reconnaissance, the independent review and Phase 1 implementation. References to the previous progress-log filename in the text below refer to this log as it existed at the time; the current authoritative snapshot is `../PROGRESS.md`.

## Baseline — 2026-12-10
Operator reports EmDash installed locally; public Starter frontend unstyled; admin works and resembles WordPress. Actual repository, configuration, CLI, schema and runtime have now been inspected. Repo was clean on `main` at commit `98972af` ("first commit with EmDash and agent docs") with no uncommitted changes before this report. No schema, frontend or admin files were modified during Phase 0.

## Phase 0 — Reconnaissance (COMPLETE, awaiting operator review)
Status: findings recorded below. No implementation started. Existing admin, routes and sample content were not changed.

### Environment verified
- Node project `greenmohawklabs` v0.0.3, ESM, EmDash label `Starter`, seed `seed/seed.json`.
- Installed: `emdash@1.7.1` (declared `^1.7.0`), `astro@^7.3.2`, `@astrojs/cloudflare@^14.3.1`, `@emdash-cms/cloudflare@^1.7.0`, `react@19.2.4`, `wrangler@^4.125.0`.
- `astro.config.mjs`: `output: "server"`, Cloudflare adapter, EmDash integration with `database: d1({ binding: "DB", session: "auto", coalesce: true })` and `storage: r2({ binding: "MEDIA" })`.
- `wrangler.jsonc`: D1 `DB` / `my-emdash-site`, R2 `MEDIA` / `my-emdash-media`, Durable Object `EMDASH_ROOMS` (`EmDashRoom`, sqlite), cron `* * * * *`. Sandboxed plugin Worker Loader is commented out (paid plan).
- Local D1 state exists under `.wrangler/state/v3/d1/...`; a read-only copy was used for inspection.
- Live local DB contains only `pages` and `posts` collections, one sample `about` page and one `welcome` post, two Admin users, and no API/OAuth tokens.
- `emdash-env.d.ts` is generated on dev-server start and currently exposes only `Page` and `Post`; schema changes need a dev restart/regeneration.

### CLI capability verified (v1.7.1)
`emdash --help` commands: `init | types | doctor | seed | migrate | export-seed | import | secrets | login | logout | whoami | content | schema | media | search | taxonomy | menu | site`.
- Schema: `schema list|get|create|delete|add-field|remove-field`.
- Content: `content list|get|create|update|delete|publish|unpublish` (names to re-confirm from `--help` before use).
- Reproducibility: `seed`, `migrate` (check/apply deployment-managed migrations), `export-seed`, `site export|import`.
- Note: `npx emdash schema list` returned `ERROR fetch failed` when no dev server/instance was running. The CLI talks to a running EmDash instance; it is not an offline schema editor. This confirms the migration path must target a live instance or a local D1 copy.

### Field types and relationships verified
- Supported field kinds include text, rich text (`portableText`), integer, boolean, datetime/date, select/enum, media/image, reference/relation and taxonomy.
- Native relation fields are the correct parent link for editor pickers. Relation values are not stored in `entry.data`; read via `getEmDashEntry(..., { references: { field: true } })` -> `entry.references.field.entries`.
- Public reference resolution passes `publishedOnly: !serveDrafts`, so an unpublished/deleted parent target disappears. Public code therefore cannot distinguish "no parent" from "broken/private parent" via the normal reference API alone — this is a privacy ambiguity, not just a UX issue.
- `getEmDashCollection` defaults to `status: "published"`; public detail lookups only return published entries.
- Native publication statuses settable through normal flows: `draft`, `scheduled`, `published`. `private`/`archived` are filter values, not native per-entry privacy. Public/private must be a separate project-owned field, enforced server-side.

### Public surface verification
- Native content REST APIs require authentication.
- Native search is public but returns only published content. Current `Base.astro` uses `LiveSearch` across `posts` and `pages`; it would expose private-but-published records if those collections are used for private content. Must be replaced/limited.
- Native sitemap includes all published non-`noindex` entries; it does not know our `visibility` field. Must be overridden with project routes (`src/pages/sitemap.xml.ts`, `sitemap-[collection].xml.ts`).
- Preview uses HMAC-signed `_preview` tokens with expiry and per-entry matching. This is acceptable temporary access, but tokens must not be cached publicly and must be checked against authorization.
- Media file route `/_emdash/api/media/file/[...key]` is public/unauthenticated. R2 has no private mode in this setup; `publicUrl` only makes files more directly reachable. **Unpredictable URLs are not authorization.** This is the main unresolved privacy blocker.
- MCP endpoint `/_emdash/api/mcp` is enabled by default (no `mcp: false` in config). Auth supports Bearer/OAuth/device/PAT, with RBAC and scopes. Session cookies do not authenticate MCP. Contributor can create drafts but not publish; `content:read_drafts` requires Contributor and Contributor can read all drafts (not only owned/private ones).

### Proposed schema mapping (Phase 1, not yet created)
Prefer native fields; document deviations. Do not duplicate native id/slug/status/timestamps/revisions.

`experiments`:
| Logical | Native mapping |
|---|---|
| title | `text` (required) |
| slug | native slug (unique) |
| experiment_number | `integer` (required, unique, 0 valid; display `EXP-000`) |
| tagline, summary | `text` |
| description | `portableText` |
| cover_image | `image` |
| lifecycle | `select` (spark, concept, experimenting, building, released, dormant, failed_successfully) |
| visibility | `select` (private/public; indexed, default private) |
| technologies | taxonomy (preferred) or `text` list |
| repository_url, live_url | `text` URL fields |
| featured | `boolean` (default false) |
| started_on | `date` (default today if supported) |

`entries`:
| Logical | Native mapping |
|---|---|
| title | `text` (optional; fallback `Lab Log — YYYY-MM-DD HH:mm` with unique slug if required) |
| slug | native slug (unique, generated if possible) |
| experiment | native relation -> `experiments` (optional, one parent) |
| entry_type | `select` (lab_log, eureka, concept, tutorial, case_study, architecture, release, retrospective) |
| content | `portableText` (required for publication) |
| summary | `text` |
| cover_image | `image` |
| visibility | `select` (private/public; indexed, default private) |
| tags | taxonomy |
| featured | `boolean` |
| entry_date | `datetime` (default now) |

Index `visibility` and `lifecycle`. Add a child-side relation field on `experiments` if the editor needs to see its entries. Keep native Pages for About; leave default Posts unused until reviewed.

### Reproducible init and migration approach
- Seed only bootstraps an empty database. Never rerun a destructive seed against a live/production DB.
- Evolve schema through `emdash schema`/admin against a running local instance; then export a seed for cold starts and commit it.
- Open question: there is no direct `export-seed --d1`. Proposed plan is local D1 dump -> local SQLite -> `emdash export-seed`, then commit the result. Requires operator confirmation before Phase 1.

### Privacy enforcement plan (Phase 1)
Shared server-side visibility helper is the single source of truth:
- Experiment visible iff native state `published` AND `visibility === "public"`.
- Entry visible iff native `published` AND `visibility === "public"` AND (no parent OR parent publicly visible).
- Broken/missing parent reference denies access, same as a private parent. Unknown values deny.
- Featured never overrides privacy.
- Lists use `where: { visibility: "public" }` plus native published filter; detail routes perform the same check and 404 on deny; parent visibility is re-checked for entries.
- Override native sitemap; replace/limit native `LiveSearch`; verify RSS/feed surfaces if added.
- Enforce in shared helpers/loaders, not templates alone. Add regression tests for every DATA_MODEL truth-table row, direct URLs, lists, search, sitemap, preview, API and cache transitions.
- Parent made public can reveal already-public children: warn operator and show affected count (or document manual review) before the change.
- Media is handled separately (see blocker).

### Media blocker
Native media URLs are public. There is no supported per-entry media privacy in this setup. Options for operator decision:
1. MVP policy: no sensitive media; only publish media intended to be public even if the entry is private. Simplest, lowest risk.
2. Authorized media proxy / signed access in front of storage. More work; must cover every URL form.
3. Separate private storage for private media. Scope expansion; needs approval.
Recommendation: option 1 for MVP, with a documented rule and a test that private entries do not contain non-public media URLs. Do not rely on unguessable keys.

### Broken-parent detection
Native public reference queries cannot distinguish deleted/unpublished parent from standalone entry. Proposed mitigation: an internal server helper reading `_emdash_content_references` by `translation_group` + relation, and/or a publish/unpublish guard that blocks publishing a public child under a non-public parent. Choose in Phase 1 after confirming the internal table shape; do not depend on undocumented internals long-term without a fallback test.

### MCP plan (Phase 2)
- Create a dedicated Contributor API token in admin (operator participates; never commit it).
- Verify via `/_emdash/api/mcp`: list/create/update drafts, associate entry to experiment, media if supported.
- Verify agent cannot publish and cannot read unauthorized/private content beyond documented Contributor draft scope.
- Create one draft lab log for `EXP-000`; confirm it appears in admin and operator can edit/publish.
- Document that Contributor can read all drafts; acceptable for a single-operator site but must be stated.

### Deferred / out of scope
- No custom CMS or Forge unless a documented blocker appears.
- No frontend styling, schema creation, deployment, DNS, credential rotation, paid resources or publishing in Phase 0.
- Custom quick-capture UI, CLI wrapper, voice/email capture, AI editing, subscriptions, RSS enhancements, automated journals and marketplace remain post-MVP.

## Completed
- Product direction, brand tagline, visual direction and logical content model agreed.
- EmDash selected for feasibility-first approach; custom CMS fallback.
- Private experiments requested; inheritance policy proposed.
- Initial planning documents prepared.
- Phase 0 repository reconnaissance and exact capability verification (this report).

## Pending
- [x] Phase 0 repository reconnaissance and exact capability verification.
- [ ] Phase 1 schema and privacy proof (blocked on operator decisions below).
- [ ] Phase 2 native MCP draft proof.
- [ ] Phase 3 public frontend.
- [ ] Phase 4 staging and approved production deployment.

## Current next action
Operator review of Phase 0. On approval, start Phase 1 by creating the `experiments`/`entries` schema against the local instance and committing an exported seed. Do not start frontend. Confirm the media policy, schema export path and broken-parent approach first.

## Open decisions / blockers
1. **Media privacy (release blocker):** choose MVP "no sensitive media", authorized media proxy, or separate private storage.
2. **Schema export for D1:** confirm local D1 dump -> SQLite -> `emdash export-seed` and commit strategy.
3. **Broken-parent detection:** approve `_emdash_content_references` helper and/or publish guard.
4. **Cloudflare target:** confirm canonical `.com` and experimental `.dev`; no DNS/paid provisioning without approval.
5. **MCP drafts:** operator to create Contributor token in Phase 2 and confirm draft-only scope is acceptable given all-draft read access.

## Commands run and results (Phase 0, read-only)
- `git status --short` -> clean; `git log --oneline -3` -> `98972af first commit with EmDash and agent docs`.
- `npx emdash --version` -> `1.7.1`.
- `npx emdash --help` -> command list above.
- `npx emdash schema list` (no dev server) -> `ERROR fetch failed` (confirms live-instance dependency).
- Inspected `package.json`, `astro.config.mjs`, `wrangler.jsonc`, `src/layouts/Base.astro`, `src/pages/[slug].astro`, `seed/seed.json`, planning docs, and installed `emdash` source for MCP, references, search, sitemap and media routes.
- No schema, content, admin, frontend or credential changes. No tests/builds were required for Phase 0; none were run beyond the CLI probes above.

## Files changed
- This file (the former progress log, now `DEVELOPMENT_LOG.md`). No other files modified.

## Session log
Date / agent / phase: 2026-12-10 / reconnaissance agent / Phase 0
- Completed: verified environment, CLI, field types, relations, publication states, MCP, search, sitemap, preview, media and public surfaces; drafted mapping, privacy plan and blockers.
- Files changed: this file (the former progress log).
- Commands and results: see "Commands run and results".
- Decisions and rationale: EmDash stays; native relations for parent link; shared server-side visibility helper; custom sitemap; native media is public and must be addressed before any private media.
- Blockers / unverified items: media privacy, D1 seed export path, broken-parent detection, MCP draft scope, exact `content` subcommand names.
- Next action: operator review; then Phase 1 schema + privacy proof.

---

## Independent Phase 0 review — 2026-12-10 (COMPLETE, awaiting operator review)

An independent reviewer re-validated all six Phase 0 focus areas against installed `emdash@1.7.1` / `@emdash-cms/cloudflare@1.7.1` source and read-only runtime probes. Full evidence, corrections, decisions, risks and Phase 1 sequence are in **`../reports/PHASE_0_REVIEW.md`**. No application, database, schema, credential or frontend changes were made; the dev server was not restarted.

### Completed
- Verified schema management: `seed/seed.json` is the version-controlled schema source; `emdash seed --on-conflict=skip|update|error` is the idempotent apply path; `emdash migrate` manages EmDash **core** deployment migrations only (D1 executor needs `CLOUDFLARE_API_TOKEN`); `emdash schema` uses the live remote API; `export-seed`/`seed` accept a local SQLite `--database` path directly (no `--d1`). `.emdash/schema.json` and `.emdash/types.ts` are generated by `emdash types`, not authoritative. Current `.emdash/` is untracked.
- Verified content model: native `url` type exists; no `date` type (only `datetime`); no dynamic defaults; `unique`/`indexed` supported; `maxParentsPerChild: 1` must be set explicitly (one relation can bind both sides); slug auto-generation needs a title source; `private`/`archived` are list-filter values only.
- Verified media: `/_emdash/api/media/file/[...key]` is explicitly public/unauthenticated with direct storage download; keys are ULIDs (not guessable, but disclosed in output); uploads require Contributor+ with MIME/size limits; no private R2 download or signed URL; no config disables the file route; a lightweight middleware overlay is feasible but not native and must also cover `/_image`.
- Verified MCP: `/_emdash/api/mcp` enabled by default but disableable with `mcp: false`; bearer-only (session cookies never used); Contributor can create drafts, cannot publish, can read all drafts, and can set a declared `visibility` field; tokens are admin-managed with expiry.
- Verified relationship privacy: `references/resolve.ts` passes `publishedOnly: !serveDrafts`; no supported API resolves parents regardless of status or distinguishes broken from absent; internal `_emdash_content_references` has no FKs.
- Verified public exposure: search is public but published-only for anonymous, ignores `noindex`, accepts arbitrary collections; sitemap/per-collection routes are public-cached 1h and ignore custom visibility; REST content APIs are auth-gated; preview tokens are HMAC-signed, expiring, item-scoped, `private, no-store`, but unrevocable; no RSS/feed routes; no global `api`/`preview`/`sitemap`/`search` disable flags.
- Confirmed DeepSeek's baseline (pages/posts only, one sample each, 2 role-50 users, 0 tokens/relations) via read-only SQLite copy; confirmed exact `content` subcommands.

### Files changed
- `../reports/PHASE_0_REVIEW.md` (new).
- This file (the former progress log, now `DEVELOPMENT_LOG.md`).

### Verification commands / results
- `git status --short` → `?? .emdash/`, `?? ../reports/PHASE_0_REVIEW.md`; HEAD `9549638` (Phase 0 report commit).
- `npx emdash --version` → `1.7.1`; help inspected for root/content/schema/types/migrate/seed/site/doctor.
- Read-only GET probes on `http://localhost:4321`: sitemap 200 (`public, max-age=3600`), search public 200, content API 401, MCP 401 with `WWW-Authenticate: Bearer`, media file 404 no auth challenge, media list 401, feeds 404.
- Read-only `node:sqlite` queries on a temp copy of the miniflare D1 SQLite: 2 collections, one published `about`/`welcome`, 2 users (role 50), 0 tokens, 0 relations.
- CLI source-map extraction for original command implementations.

### Decisions / recommendation
- **CONDITIONAL GO** to Phase 1. Adopt seed-as-schema-as-code; add `url` fields, `datetime` with explicit values, one `maxParentsPerChild: 1` relation, native taxonomies, fail-closed shared visibility helper; override both sitemap routes and replace `LiveSearch`; adopt MVP "public-safe media only"; Contributor draft-only MCP with operator review of `visibility` before publishing.

### Blockers / open decisions (unchanged, refined)
1. Media privacy policy (MVP public-safe vs overlay).
2. Canonical local DB target: root `data.db` vs miniflare D1 file.
3. Broken-parent detection approach (publish guard + fail-closed check; internal table only as fallback).
4. MCP draft scope (all-drafts read; `mcp: false` fallback).

### Not run (explicit)
No seed/schema/migrate apply/content write commands, no dev restart, no tokens created, no MCP JSON-RPC POST, no signed preview generation, no route overrides created, no upload success path, no build/tests, no deploy/DNS/credential changes. See `../reports/PHASE_0_REVIEW.md` for the full list.

### Next action (superseded)
Operator review of `../reports/PHASE_0_REVIEW.md` and the four decisions; on approval, begin Phase 1 as sequenced there. Await operator approval before any write.

---

## Phase 1 — Schema and privacy implementation (IN PROGRESS)

Phase 0 was accepted and the conditional GO decisions were approved. Authority for this phase: `../agents/PHASE_1_PROMPT.md`; approved decisions recorded in `../decisions/PHASE_1_DECISIONS.md`. `../reports/PHASE_0_REVIEW.md` is retained as historical evidence.

### Completed
- Reconciled documentation before implementation: `../ARCHITECTURE.md`, `../DATA_MODEL.md`, `../IMPLEMENTATION_PLAN.md`, `../../AGENTS.md`, `../agents/HANDOFF_PROMPT.md`, `../decisions/PHASE_1_DECISIONS.md`, `../MEDIA_POLICY.md` and this file.
- Implemented `experiments`/`entries`, one `experiment_entries` relation (`maxParentsPerChild: 1`, both sides bound), native taxonomies and access/association fields in `seed/seed.json`; preserved starter data. Regenerated `emdash-env.d.ts` with `node scripts/generate-types.mjs`.
- Implemented fail-closed access policy, restricted metadata projection, isolated internal parent adapter, public loaders, sitemap overrides, `LiveSearch` removal, preview/search gates and non-cacheable project responses.
- Tests: `node --test tests/access.test.mjs` 6/6 pass; `node tests/privacy-fixtures.mjs` 15/15 pass against a disposable seeded D1 copy (real reference edges, broken/deleted/unpublished/private/restricted parents, inconsistent association, unknown access, restricted projection, repeat seed with no duplicates). `npm run typecheck` 0 errors; `npm run build` complete.
- Disposable initial/repeat seed application verified: 2/0 collections and 24/0 fields created; starter content unchanged with `--no-content`. No live DB writes.

### Files changed
See `../reports/PHASE_1_REPORT.md` for the full list. Untracked `.emdash/` and `../LAB_BACKLOG.md` were pre-existing/operator files and were not modified. No commit was made.

### Live application and runtime verification (operator-approved)
- Dev server stopped gracefully, seed applied to the actual local D1 with `npx emdash seed --database .wrangler/.../<hash>.sqlite --on-conflict update --no-content`, then restarted with `npm run dev`.
- Live D1 verified read-only: collections `entries, experiments, pages, posts`; relation `experiment_entries` with `max_parents_per_child = 1`; `about`/`welcome` unchanged; 0 experiment/entry rows.
- Post-restart runtime GET probes: `/sitemap.xml` 200 `private, no-store` listing project sitemaps; `/sitemap-experiments.xml`/`/sitemap-entries.xml` 200 `private, no-store`; native `/sitemap-posts.xml` 404; `robots.txt` points to project sitemap; `collections=experiments` search 404 while normal search 200 `private, no-store`; `/experiments/foo?_preview=…` 404; content API and MCP 401; starter pages 200; admin 302 to login.
- Post-restart `npm run typecheck` 0 errors; both test suites pass.

### Not run / unverified (explicit)
Authenticated admin editing/cardinality and authenticated preview tokens; media upload fixture; runtime fixtures in the live app (full truth table was verified on a disposable seeded copy); Cloudflare edge caching; authenticated MCP. No credentials, tokens or real content were created or published.

### Decisions / recommendation
**CONDITIONAL GO** for Phase 2. Phase 1 acceptance is met for all anonymous surfaces verified. See `../reports/PHASE_1_REPORT.md` for conditions (operator-created Contributor token, no publishing, authenticated preview and admin checks, staging cache checks).

### Current next action
Await operator direction to begin Phase 2 MCP draft proof with an operator-created Contributor token. Do not commit or push unless explicitly requested.
