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

---

## Phase 2 — Native MCP and editorial integration (IN PROGRESS; paused for operator credential)

Authority: `../agents/PHASE_2_PROMPT.md`. No Phase 3 work started.

### Completed (no credential required)
- Inspected installed/locked versions: `emdash` 1.7.1 and `@emdash-cms/cloudflare` 1.7.1 installed; `package.json` used caret `^1.7.0`. Pinned both packages to exact `1.7.1` in `package.json` and the root entry of `package-lock.json`; no unrelated dependency changed. `npm ls emdash @emdash-cms/cloudflare --depth=0` → both 1.7.1.
- Read installed EmDash MCP route/source and official MCP reference/AI-tools/auth guides. Endpoint `POST /_emdash/api/mcp` stateless Streamable HTTP, bearer-only; OAuth discovery endpoints live; `@emdash-cms/auth` permission map confirms Contributor (20) draft read/create/own-edit/upload but no publish (Author 30 minimum); scope ∩ role enforced.
- Anonymous probes (no token): `POST /_emdash/api/mcp` → 401 `NOT_AUTHENTICATED` with `WWW-Authenticate: Bearer resource_metadata=...`; `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server/_emdash` → 200 with scopes. No token or bearer value printed.
- OpenCode v2.2.7 confirmed; `~/.config/opencode/` has only `service.json`; no project/global `opencode.json`; `opencode mcp list` → no servers. `opencode mcp add --help` verified (remote `--url`, `--header`, `--env`, `--global`). Existing docs MCP configs in `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json` unchanged.
- Added `../MCP_SETUP.md` (sanitized connection, least-privilege scope table, OAuth/PAT secret handling, revocation/rotation, limitations) and `../agents/LAB_CAPTURE.md` (agent-agnostic capture: identify experiment read-before-create, observed vs hypothesis, evidence/dates, private draft create/update, no publish, no secrets/sensitive media, retry-safe, manual fallback).
- Added mandatory EmDash-upgrade section to `../ARCHITECTURE.md`: pin versions, re-inspect parent adapter/MCP internals, re-run both privacy suites before anything else, re-probe gates, log results.
- Read-only copy of live D1 (copied `.sqlite`/`-wal`/`-shm` to temp dir, `DatabaseSync` readOnly) confirmed EXP-000 and "The Laboratory Awakens" unchanged drafts/private; `_emdash_api_tokens` and `_emdash_oauth_tokens` counts 0. No live SQLite writes.
- Baseline re-run: `node --test tests/access.test.mjs` 6/6 pass; `node tests/privacy-fixtures.mjs` 15/15 pass (temp DB removed); `npm run typecheck` 0 errors/0 warnings/0 hints (21 files); `npm run build` complete. Dev server at `http://localhost:4321`; D1 target `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/e7352547963de7050bd7d94658afc4fe78b61811b7815da12d90be8e863abf4d.sqlite`.
- Local markdown reference check: 39 md files, 38 local refs, 0 missing attributable to this work (two pre-existing false positives for literal `url` in `.agents/skills/emdash-cli/EDITING-FLOW.md`).

### Not run (explicit)
Authenticated `tools/list`/discovery, Contributor draft create/update/link, publication denial against real content, authenticated preview, media upload/retrieval, isolated runtime publication/destructive tests, populated HTTP truth-table, admin UI verification via Browse, and the genuine Lab Log. No credential, token, secret, publish, schema change, restart or deployment. No Phase 3 frontend work.

### Operator decisions (2026-12-10)
Credential method: OAuth sign-in via OpenCode `/mcps` (not PAT). Approved checks: harmless public-safe media test, isolated disposable runtime fixtures, one real private Lab Log draft, and read-only capability/publication-denial checks. The four selections included the mutually exclusive "read-only checks only" option alongside the three write options; interpreted as performing the full approved verification set, with read-only checks included. This interpretation is recorded in `../PROGRESS.md` and will be repeated in the report.

Added site MCP server locally: `opencode mcp add gml-site --url http://localhost:4321/_emdash/api/mcp` → wrote new untracked `opencode.json` with only `mcp.servers["gml-site"].type = "remote"` and `.url = "http://localhost:4321/_emdash/api/mcp"` (no secret). `opencode mcp list` → `○ gml-site pending`. Existing `emdash-docs` configs in `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json` unchanged. Per OpenCode guidance, no shell `opencode mcp auth` was run; sign-in must use the user-facing `/mcps` UI.

### Blocker / next action
Operator must create the dedicated Contributor user in EmDash admin and complete OAuth sign-in via `/mcps` for `gml-site`, approving only `content:read`, `content:write`, `media:read`, `media:write`. Then verify authenticated discovery and publication denial, run the approved checks, write `../reports/PHASE_2_REPORT.md`, and update `../PROGRESS.md`. Do not commit or push without approval.

### Invitation investigation (read-only, operator interrupt 2026-12-10)
Operator reported: admin said an invite was sent; no pending-invitations section; `assistant@greenmohawglabs.com` absent from Users; dev server terminal output not accessible to them.

Findings (all read-only; copied D1 in temp dir, `DatabaseSync` readOnly; no live writes, no changes made):
- **Invite was generated and persisted.** `auth_tokens` has exactly 1 row: `type=invite`, `role=20` (Contributor), `email=assistant@greenmohawk.com`, `invited_by` = existing admin, `created_at=2026-12-10T18:40:16.002Z`, `expires_at=2026-12-17T18:40:16.002Z`. The token column is `hash` (43 chars), produced by `generateTokenWithHash()`; the raw token exists only in the emailed link, not in D1.
- **Address mismatch:** the persisted invite is for `assistant@greenmohawk.com`, whereas the operator reported expecting `assistant@greenmohawglabs.com`. Await operator decision on the intended identity.
- **Delivery was attempted via the dev console provider, not to an inbox.** `POST /_emdash/api/auth/invite` source: when `emdash.email?.isAvailable()` it sends and replies "Invite sent to …" **without** `inviteUrl`; when no provider is active it replies with `inviteUrl` for manual sharing. `astro.config.mjs` configures no email provider and `.env` contains only `EMDASH_ENCRYPTION_KEY`; `astro dev` auto-activates the built-in console provider, which logs mail to the terminal. Email guide confirms: dev console provider logs messages and does not deliver; no pending-invite list API/UI exists in this version — invites live in `auth_tokens` and the link must be copied manually.
- **Server logs located:** dev server PID 40057 (parent `launchd`, started 12:31) has fd 1 and 2 redirected to `.astro/dev.log` (gitignored). Line 311 contains `📧 [dev-email] Email sent` to `assistant@greenmohawk.com` with one invite URL: path `/_emdash/admin/invite/accept`, `token=` parameter of 43 chars. The raw token was **not** printed, stored or transmitted; `GET /_emdash/api/dev/emails` without a session returned 401, so the local log file is the practical recovery source.
- **Recovery assessment:** the link is recoverable locally from `.astro/dev.log` (gitignored, local only), which is the documented dev workflow ("copy the URL from your terminal output"). It is a bearer capability and must be treated as a secret; it cannot be regenerated from D1 because only a hash is stored. No secure remote delivery occurred.
- **No changes made** as a result of this investigation: no new invite, no SMTP setup, no restart, no token use, no account created.

### Recommendation awaiting operator decision
Simplest supported local workflow: open the existing invite URL from `.astro/dev.log` line 311 directly in a browser to create the Contributor account with a passkey (valid until 2026-12-17); if the intended email is different, create a fresh invite with the correct address and read the new link from the same log. Do **not** use `/_emdash/api/auth/dev-bypass`: it signs in as a dev Admin (role 50) and would invalidate the Contributor publication-denial proof. SMTP/provider setup is a production (Phase 4) concern, not needed for local dev. After the Contributor account exists, `/mcps` OAuth sign-in for `gml-site` can proceed.

### Operator decisions and execution
Operator chose: re-invite `assistant@greenmohawglabs.com`; use the locally logged link; all four Phase 2 check groups approved (read-only capability checks, harmless media, isolated runtime fixtures, one genuine draft). The operator created the Contributor account (role 20, id `01M9GMSW5MY4CHABXC1TTV3ZDZ`) and completed `/mcps` OAuth. After one false "signed in" report (Contributor existed but no OAuth token), `opencode mcp list` confirmed `✓ gml-site connected` and D1 showed 2 OAuth tokens (access + refresh) with exactly `content:read`, `content:write`, `media:read`, `media:write`.

### Authenticated MCP evidence
- Read-only: `content_list` experiments/entries (drafts visible); `content_get` EXP-000 (`01M9GHFV728EAKTC0Z1E1VQCWG`, draft/private, `experiment_number 0`) and "The Laboratory Awakens" (draft/private); `taxonomy_list` (`tag`→posts+entries, `technologies`→experiments); `schema_get_collection` → `INSUFFICIENT_SCOPE requires schema:read`; `media_list` empty.
- Capability probe: `content_create` with `data.experiment` → `[VALIDATION_ERROR] Reference fields bound to a relation are set through 'references', not 'data': experiment` — no record created. MCP has no relation tool; reference fields are storage-less (`STORAGELESS_FIELD_TYPES`). This is a genuine unsupported capability, documented with the admin fallback.
- Real draft: `content_create` with collection `entries`, explicit slug `giving-the-laboratory-its-first-ai-research-assistant`, `status: draft`, `access: private`, `entry_type: lab_log`, `association_type: experiment`, explicit `entry_date: 2026-12-10T19:05:00.000Z`, Markdown `content` converted to Portable Text. ID `01M9GNHD82J5R323HWVJTD0DM1`, author = Contributor. `content_update` with fresh `_rev` (top-level of `content_get`, not `item._rev`) changed the summary, version 1→2, still draft/private.
- Media: `media_upload` of a 1×1 transparent PNG (`gml-phase2-harmless-fixture.png`, 70 bytes); `media_get` succeeded; anonymous GET of `/_emdash/api/media/file/01M9GNJCMDNJ5860BXYQXQV1YV.png` → 200 `image/png` 70 bytes, confirming public exposure regardless of `access`.
- Operator linked the draft to EXP-000 in admin. Live `_emdash_content_references` still has only the original published edge; the new draft's revision `01M9GP96S4CGACH0RNTRAQ725A` has `_references.experiment = ["01M9GHFV728EAKTC0Z1E1VQCWG"]` (draft-side storage), version 5. Parent admin list shows published children only, explaining the operator's observation.

### Isolated runtime and security boundaries
- Built a disposable project copy in `/private/var/folders/q3/.../gml-iso-ihTEcv` with copied config, `.env`, `src`, `scripts`, `seed`, `.wrangler` D1 and a real copy of `node_modules`; ran `npx astro dev --port 4322`. Symlinked `node_modules` caused "exports is not defined"/compile-metadata errors, resolved by copying `node_modules` and removing the stale `.astro` cache. Added `gml-iso` MCP server in `opencode.json`; operator `/mcps` sign-in connected it. No change to the live server, data or bindings.
- Isolated Contributor publication denial: `content_publish` and `content_schedule` → `[INSUFFICIENT_PERMISSIONS]`, status stayed `draft`; `content_create` with `status: "published"` → `[INSUFFICIENT_PERMISSIONS]`, no record; `taxonomy_create_term` (with required `label`) → `[INSUFFICIENT_PERMISSIONS]`.
- Injected 6 experiments, 16 entries and 9 edges via a temp script into the isolated D1 (server stopped for the write, then restarted). HTTP probes: `/sitemap-entries.xml` listed only `phase2_standalone_none` and `phase2_assoc_public`; `/sitemap-experiments.xml` only `phase2-exp-public`; all private/restricted/draft/inconsistent/broken/unknown records absent. Normal search 200 with no project results; `collections=entries` and suggest 404; anonymous content list/get 401 with `private, no-store`; all `private, no-store` on project/sitemap responses. Direct project URLs 404 (routes unimplemented — Phase 3 deferral, not a privacy pass).
- Preview: read `emdash:preview_secret` from the isolated options table, generated HMAC tokens with `generatePreviewToken` and verified them with `verifyPreviewToken` (all `signedVerified: true`, tokens never printed). Valid token on `/posts/welcome` → 200; valid tokens on `/entries/...` and `/experiments/...` → 404 "Not found" with no fixture fields in the body.
- Transition: changed `phase2_assoc_public` to `private` in the isolated D1 (server stopped), restarted, and confirmed it disappeared from `/sitemap-entries.xml` with `cache-control: private, no-store` retained.

### Final verification and handoff
- Final regressions: `node --test tests/access.test.mjs` 6/6; `node tests/privacy-fixtures.mjs` 15/15; `npm run typecheck` 0 errors/warnings/hints (21 files); `npm run build` complete.
- Live MCP re-read: EXP-000 draft/private (operator retitled it to "Green Mohawk Labs (EXP-000)", version 4); "The Laboratory Awakens" untouched (version 1); new draft version 5, draft/private; entries total 2.
- OpenCode Browse loaded and `browser.tabs.list` confirmed it works; no authenticated admin session in it, so it was not used for acceptance — the operator verified admin visibility and linkage in their own browser.
- Report: `../reports/PHASE_2_REPORT.md` created with evidence and **CONDITIONAL GO**. `../PROGRESS.md`, `../IMPLEMENTATION_PLAN.md`, `../ARCHITECTURE.md`, `../MCP_SETUP.md` and `../agents/LAB_CAPTURE.md` reconciled. No commit, push, publish, production deploy, DNS change or secret logging. Next: await operator direction before Phase 3.

### Post-Phase 2 finding: draft-side reference staleness (read-only, 2026-12-10)
Operator reported that after adding the First Research Assistant entry to EXP-000 and then removing the Experiment from the child entry, the entry still appeared under the experiment. Read-only copy of live D1 confirmed:
- Child entry `01M9GNHD82J5R323HWVJTD0DM1`: status draft, version 6, latest draft revision `01M9GQBDB5ARKN9BB7NBX2Z5DK` (autosave 19:37:13) has `_references.experiment: []` and `_referencesBaseline.experiment: []`.
- Experiment `01M9GHFV728EAKTC0Z1E1VQCWG`: status draft, version 5, latest draft revision `01M9GQB4413GWHMB48Q0XW3AS1` (autosave 19:37:04) still has `_references.entries: ["01M9GHH9M14PP3CH9VHMTWV7X7", "01M9GNHD82J5R323HWVJTD0DM1"]` with baseline only the original child.
- `_emdash_content_references` has only the original published edge (`parent_group` EXP-000, `child_group` The Laboratory Awakens); no live edge for the new draft.

Conclusion: draft relationships are stored per record in each draft revision's `_references` (plus `_referencesBaseline`), while published relationships live in `_emdash_content_references`. The parent-side draft revision was autosaved before the child-side removal and was not updated, so the admin parent view showed stale draft state. No project code performed these writes and no public exposure results; the read-time policy would still deny an inconsistent published association. Recommended safe correction: remove the entry from EXP-000's Entries field in admin and save, then re-verify both draft revisions and the live edge table.

Resolution (read-only verification after operator action): the operator removed the entry from EXP-000's Entries field. Latest experiment draft revision `01M9GQQ0XTVD29ZNBMB4GDVWQF` (saved 19:43:34, version 6) has `_references.entries: ["01M9GHH9M14PP3CH9VHMTWV7X7"]` and the same baseline; the child draft revision is unchanged at `01M9GQBDB5ARKN9BB7NBX2Z5DK` with `_references.experiment: []`; `_emdash_content_references` still holds only the original EXP-000 ↔ The Laboratory Awakens edge. Both draft sides are now consistent and no live edge exists for the Research Assistant entry. Risk 7 in `../PROGRESS.md` marked resolved. No agent writes were made.

---

## Phase 3 — Public frontend (COMPLETE, operator-approved)

Authority: explicit operator approval after the Phase 2 handoff. No Phase 4 work was started.

### Implementation
- Added `src/styles/global.css` with the `../DESIGN.md` tokens, system font fallbacks, skip link, visible focus, reduced-motion support, responsive grids/navigation, prose/code/image styles and `.sr-only`.
- Rewrote `src/layouts/Base.astro`: themed header with wordmark, project navigation (`/`, `/experiments`, `/entries`, `/workbench`, `/releases`, `/about`), de-duplicated native menu links, `aria-current`, footer "Build. Break. Learn. Repeat.", description/canonical/theme-colour meta. Preserved site/menu cache hints and `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd`.
- Added `src/lib/presentation.ts` (pure formatting/sorting), `src/lib/public-detail.ts` (`decideProjectDetail`, `visibleParentExperiment`, `visibleJournal`), and components `ExperimentCard`, `EntryCard`, `RestrictedNotice`.
- Added pages: homepage, experiment/entry indexes and details, workbench, releases, about (approved manifesto copy, native Page untouched), themed 404. Portable Text rendered with `emdash/ui` `PortableText`; images with `Image` (object values).
- All detail pages call `decideProjectDetail()`; `restricted` sets `Astro.response.status = 403` and renders only the allowlist with `description: ""` and no `content` page context; private/draft/inconsistent/unknown rewrite to `/404`.

### Correctness gaps found and fixed
- `getEmDashCollection` exposes the slug as `entry.id`; `resolveParentState()` joins on `ec_entries.id` (ULID). The loader was passing the slug, which would hide real associated entries and could let an inconsistent standalone-with-edge entry appear public. Added `nativeDatabaseId()` in `src/lib/public-loaders.ts` and used it. Added `tests/loaders.test.mjs` (disposable D1, 2 assertions) — passes.
- EmDash 1.7.1 attaches the scoped DB to `getRequestContext()` on anonymous HTML renders, not to `locals.emdash.db` (verified with a temporary isolated debug endpoint: `emdashKeys` had no `db`). API routes, including the sitemaps, do have `locals.emdash.db`. Added `publicRequestDb()` using the public `getRequestContext()` export and switched all public pages to it. Sitemaps unchanged.

### Verification
- Isolated disposable runtime on `localhost:4322` with a real copy of `node_modules` (symlinked copy caused module duplication and a missing DB on locals). Initial symlink setup produced 500s and empty lists; rebuilt with real dependencies and fresh `.astro`, then synced updated source.
- Synthetic fixtures: 2 experiments (public, restricted), 5 entries (public, restricted, private, draft, inconsistent standalone-with-parent), with entry IDs deliberately different from slugs. Results: public lists/details 200 with correct content; restricted experiment/entry 403 with only title/slug/public-safe tagline/`EXP-002`; no `SECRET`/`PRIVATE`/`DRAFT`/`INCONSISTENT` strings in any public body; private/draft/inconsistent 404; forged `_preview` on project path 404; sitemaps list only public fixtures; 8 internal links checked, 0 broken.
- OpenCode Browse Lighthouse on `/experiments`: first run Accessibility 0.97 with "heading elements not in sequentially-descending order"; added `.sr-only` `<h2>` to the three index pages; re-run → Accessibility 1.00, Best Practices 1.00, SEO 1.00, no failures. Browse was not used for authenticated editor checks.
- Live routes re-probed: all planned pages 200; missing/draft routes 404; `/posts/welcome` 200; `/_emdash/admin` 302; sitemap 200; no private strings in public bodies.
- Final regressions: access 6/6, privacy fixtures 15/15, loaders 1/1, `npm run typecheck` 0/0/0 (33 files), `npm run build` complete.
- Report: `../reports/PHASE_3_REPORT.md`; `../PROGRESS.md` and `../IMPLEMENTATION_PLAN.md` updated. No publish, deploy, DNS, credential change, commit or push. Isolated runtime and fixtures removed after verification.

---

## Phase 4 — staging and production (IN PROGRESS, paused for Cloudflare login)

Operator approved Phase 4 on 2026-12-15 and chose: operator runs `wrangler login`; separate staging resources; `workers.dev` first, `greenmohawklabs.com` later; empty staging D1 with fresh setup wizard.

### Read-only findings
- `npx wrangler whoami` → not authenticated; `CLOUDFLARE_API_TOKEN` not set. `npx wrangler d1 list` and `npx wrangler r2 bucket list` fail for the same reason. No Cloudflare account state or existing resource was inspected; nothing was created.
- Versions: wrangler 4.173.0, @astrojs/cloudflare 14.4.11, emdash/@emdash-cms/cloudflare 1.7.1.
- `src/worker.ts` exports `EmDashWorker as default`, `EmDashRoom`, `EmDashRoomSite`, `PluginBridge` — matches the installed Cloudflare deployment guide.
- `npx emdash doctor`: 99 core migrations applied, 2 collections in CLI `data.db`, scheduler wiring OK; warning "no users" refers to the CLI default DB, not the app D1.
- `npx wrangler deploy --dry-run` succeeded: bindings DB (D1), MEDIA (R2), SESSION (KV), IMAGES, ASSETS, EMDASH_ROOMS (DO).
- Deployment docs fetched from `https://docs.emdashcms.com/deployment/cloudflare/`: on v14 use `wrangler.jsonc`; first deploy provisions named D1/R2; auto migrations on first request; seed schema applied before setup; cron trigger + scheduled handler required; custom domain must be active in the account; public R2 domains must not expose `backups/`; Workers Cache is opt-in via `cache.provider`/`routeRules`.

### Local changes made (no deployment)
- `wrangler.jsonc`: production names changed from template defaults to `greenmohawklabs` / `greenmohawklabs-media`; added `env.staging` with repeated DB/R2/DO bindings and cron trigger.
- `package.json`: added `deploy:staging`, `deploy:production` scripts.
- Discovered that Astro 14 writes `dist/server/wrangler.json` **without** the `env` block: `wrangler deploy --dry-run --env staging` still showed production D1/R2. Added `scripts/make-staging-config.mjs` to rewrite the generated config's name, D1 name and R2 name into `dist/server/wrangler.staging.json`. Dry run with `--config dist/server/wrangler.staging.json` confirmed staging-only bindings. Rebuild is mandatory before deploy because the generated config is build-time output.
- Added `docs/PHASE_4_RUNBOOK.md` with exact commands, verification, backup/restore and rollback; updated `../PROGRESS.md`. Verified `wrangler rollback --help` and `wrangler deployments list --help` before documenting them.

### Authentication verified, R2 blocker
Operator completed `npx wrangler login`. `npx wrangler whoami` succeeds with a broad permission set (account identifier redacted from logs). `npx wrangler d1 list` returned no databases; `npx wrangler kv namespace list` returned `[]`. `npx wrangler r2 bucket list` failed with `Please enable R2 through the Cloudflare Dashboard [code: 10042]` — the account has R2 disabled. Because `astro.config.mjs` requires the `MEDIA` R2 binding, staging deployment cannot proceed until R2 is enabled. No resource was created and no deploy was attempted.

### Deployment executed (operator-approved)
Operator enabled R2 and approved `npm run deploy:staging`. Dry runs immediately before deploy confirmed production bindings `greenmohawklabs`/`greenmohawklabs-media` and staging bindings `greenmohawklabs-staging`/`greenmohawklabs-media-staging`. Deploy uploaded 119 assets, provisioned KV namespace `greenmohawklabs-staging-session`, D1 `greenmohawklabs-staging`, R2 bucket `greenmohawklabs-media-staging`, created DO class `EmDashRoom`, deployed cron `* * * * *`, and reported Worker URL `https://greenmohawklabs-staging.jonathan-p-wheat.workers.dev`, Version `93895a8b-9f1b-4742-97cc-c97ce6990f46`. R2 creation date 2026-12-15T20:26:19Z.

### Deployed verification
Operator completed the setup wizard; `/_emdash/admin` then 302'd to login, `/_emdash/admin/login` 200, `/_emdash/api/auth/me`, content REST and MCP all 401 anonymous. Public routes and sitemaps 200; project paths and missing paths 404 with `private, no-store`; no `cloudflare-cdn-cache-control` header (Workers Cache not enabled). `emdash doctor` scheduler wiring OK; a 20-second `wrangler tail` window showed no cron run (Cloudflare may take up to 15 minutes to start a new trigger). R2 bucket inventory confirmed only the staging bucket.

### Backup finding
`wrangler d1 export greenmohawklabs-staging --remote` failed: "cannot export databases with virtual tables (like FTS5)". `--compatibility sqlite3_cli_only` succeeded, producing a 112 KB SQL dump (not directly re-importable into D1). The command emitted a temporary presigned URL; future logs must redact such URLs. `emdash site export` was not run (no Admin token). Restore drill not run (destructive). Rollback help verified: `wrangler deployments list`, `wrangler rollback <version-id>` (code only, not D1/R2).

### Staging MCP read of operator draft
Operator created a Contributor on staging after email was enabled and completed `/mcps` sign-in for `gml-staging` (first "signed in" report was premature — `opencode mcp list` still showed needs-auth; a second sign-in exposed the tools). `content_list` on experiments returned one record: `01M9XPRCPAQVCN71CC5SWHSWSB`, slug `multi-agent-converation-board`, title "Multi-agent converation board", `experiment_number: 1`, `status: draft`, `access: public`, `tagline_public_safe: 0`, author `01M9XPCVYNSJ28NFPJ6VHNT3P3`, created 2026-12-15T20:36:58Z. This is staging content only; local MCP still shows only EXP-000. Access is `public` on a draft — native draft status is the only current safeguard, so review before publishing.

### Staging email provider (follow-up)
Operator reported that saving Resend SMTP under staging Settings → Email failed because `EMDASH_ENCRYPTION_KEY` was not set; the key is a Worker secret, not an admin setting. Local key format validated without printing (prefix, total length 57, 43-char body, valid base64url). `wrangler secret list --config dist/server/wrangler.staging.json` initially showed `[]`. With explicit operator approval, the local `.env` value was sourced in a subshell and piped into `npx wrangler secret put EMDASH_ENCRYPTION_KEY --config dist/server/wrangler.staging.json`; output redacted so the value was never printed. `wrangler secret list` then showed only `{name: EMDASH_ENCRYPTION_KEY, type: secret_text}`; health 200. Operator re-entered Resend SMTP and reported "Saved and test sent" — staging email active (operator-verified).

### EmDash domain switch and go-live (operator)
Operator used Settings → General → Change domain to switch the Site URL to `greenmohawklabs.com`, moved/registered a passkey on the new domain, and selected Go live under Site Status. Read-only verification on `https://greenmohawklabs.com`: `/` and `/experiments` 200 with no `noindex` robots tag, sitemap/robots absolute URLs use `greenmohawklabs.com`, `/_emdash/admin` 302, `/_emdash/api/mcp` 401, project paths `private, no-store`. Native `/robots.txt` is `public, max-age=86400` (EmDash route, public data only). The "Staging" badge was EmDash's search-index visibility state, not the Cloudflare staging environment or access control.

### Custom domain completed (after correcting a domain typo)
My earlier config used `greenmohawglabs.com` (wrong); the operator corrected it to `greenmohawklabs.com`. `dig NS` showed Cloudflare nameservers (`ara.ns.cloudflare.com`, `kai.ns.cloudflare.com`) and `wrangler email sending settings greenmohawklabs.com` found the zone (no Email Sending subdomain, expected because Resend SMTP is used). Corrected `wrangler.jsonc` to add `routes: [{pattern: "greenmohawklabs.com", custom_domain: true}]` while keeping `workers_dev: true`; rebuilt, verified generated config had the route and staging config had `routes: undefined`; deployed with `wrangler deploy --config dist/server/wrangler.json` → Version `1c0b10eb-4edf-4e95-848c-773474dcde6d`, listing both workers.dev and `greenmohawklabs.com (custom domain)`. `dig A` returned `104.21.82.71` and `172.67.197.189`. Probes on both hosts: `/` 200, `/experiments` 200 `private, no-store`, `/sitemap.xml` 200 `private, no-store`, `/_emdash/admin` 302, `/_emdash/api/mcp` 401. Documentation domain typos fixed; credential email `assistant@greenmohawglabs.com` left unchanged.

### Custom domain attempt blocked on zone (operator reported zone active)
Operator reported `greenmohawklabs.com` was an active zone in this Cloudflare account and approved apex-only. Added `routes: [{pattern: "greenmohawklabs.com", custom_domain: true}]` to `wrangler.jsonc`, updated `scripts/make-staging-config.mjs` to delete `routes` so staging cannot claim the production domain, rebuilt (generated config contained the route, staging config had none), dry-ran successfully, and deployed. Worker upload succeeded but trigger configuration failed: `[code: 10082] Can't infer zone from route, please specify zone for "greenmohawklabs.com"`; successful changes were not rolled back. The deploy warning said `workers.dev` was disabled by default because a custom-domain route existed; probe confirmed 404. Independent read-only checks: public DNS had no A/NS records; `wrangler email sending settings greenmohawklabs.com` → "Could not find a zone for greenmohawklabs.com. Make sure the domain or its parent zone exists in your account"; `wrangler email sending list` → no domains. Removed the route, added `workers_dev: true`, rebuilt and redeployed (Version `f601552b-657a-4c25-90ec-418048b32476`); workers.dev → 200, admin → 302. Domain work paused pending zone confirmation/zone_id. No DNS record was created by agents.

### Production deployment (operator-approved)
Production dry run confirmed bindings DB `greenmohawklabs`, MEDIA `greenmohawklabs-media`, SESSION KV, IMAGES, ASSETS, EMDASH_ROOMS. `npm run deploy:production` provisioned KV `greenmohawklabs-session`, D1 `greenmohawklabs`, R2 `greenmohawklabs-media`, created DO `EmDashRoom`, deployed cron `* * * * *`, Worker URL `https://greenmohawklabs.jonathan-p-wheat.workers.dev`, Version `599b7a05-0157-4ff9-9bc0-8ef68c11111c`. Encryption key set from local `.env` piped into `wrangler secret put EMDASH_ENCRYPTION_KEY --config dist/server/wrangler.json`; `secret list` showed only the name, value never printed. Operator completed setup and configured/tested Resend SMTP in production admin. Post-setup probes: `/` and `/experiments` 200 with site title "Green Mohawk Labs"; sitemaps 200 `private, no-store`; `/_emdash/api/mcp`, content REST and auth/me 401; `/_emdash/admin` 302 to login; health 200. No content migrated from staging; no DNS or commit. Passkeys bound to workers.dev until custom domain is added.

### Final staging gates: cron and media
`wrangler tail greenmohawklabs-staging --format json --config dist/server/wrangler.staging.json` over ~75s and ~35s windows showed scheduled invocations with cron `* * * * *`, `outcome: "ok"`, `exceptions: []`, `logs: []`, `entrypoint: "default"`, script version `f31bd9ea…`. No scheduled item was due, so no "[scheduled] Published N" message appeared; the handler itself runs without uncaught errors. Operator then uploaded public-safe `FSM-20.jpg` (image/jpeg, 516032 bytes, media id `01M9XSV5SK1E17RAE4HM1G9RNR`) to the experiment, set access back to `public` and published (version 9). MCP `content_get` showed `cover_image` with `meta.storageKey`. Anonymous GET of `https://greenmohawklabs-staging.jonathan-p-wheat.workers.dev/_emdash/api/media/file/<storageKey>` → 200 `image/jpeg` with `cache-control: public, max-age=0, must-revalidate`; the experiment detail page contained the storage key and rendered at 200. Sitemaps/list still exclude only non-public records. This confirms the native media route is public and unauthenticated even when attached to project content; no confidential material was used.

### Restricted state on deployed runtime (operator action)
Operator changed `access` to `restricted` and published. MCP `content_compare` showed `hasChanges: false`, live `access: restricted`, no draft; `content_get` version 6; `content_list` still shows the record to the trusted Contributor (expected — Contributor can read all drafts/records). Anonymous staging HTTP: detail URL 403 (also with cache-busting query) with `cache-control: private, no-store` and no CDN cache header. The 403 body contained only title "Multi-agent converation board", slug, `EXP-001` and the containment notice; it did **not** contain the tagline "because talk is cheap" (`tagline_public_safe: 0`), `spark`/lifecycle, summary, description, body text, or a meta description. `/experiments`, `/sitemap-experiments.xml` and homepage excluded the record. This closes the restricted 403/allowlist gate on a deployed runtime.

### Public→private transition on deployed runtime (operator action)
After the operator changed `access` to `private` in the staging admin, MCP `content_get` showed draft `access: private` (version 3) but `content_list` and anonymous HTTP still showed `public`. `content_compare` clarified: `hasChanges: true`, live `access: public`, draft `access: private`. This is EmDash draft/published semantics, not a policy bypass: public reads correctly used the live value. The operator then published the change; `content_compare` showed `hasChanges: false` with live `access: private`, version 4. Anonymous HTTP then returned 404 for the detail URL both normally and with a cache-busting query; the slug disappeared from `/experiments`, `/sitemap-experiments.xml` and the homepage; `cache-control: private, no-store` remained; no `cf-cache-status` or `cloudflare-cdn-cache-control` header was present. This closes the populated edge-cache/stale-copy gate for local-header observation on staging. Operational rule recorded in `../PHASE_4_RUNBOOK.md`: always publish access changes, never assume save = live.

### First real published content (staging, operator action)
Operator published the draft experiment "Multi-agent converation board" in the staging admin (do not confuse with local EXP-000). `gml-staging` MCP `content_get` then reported `status: published`, `access: public`, `publishedAt: 2026-12-15T21:20:32.528Z`, version 2. Anonymous staging HTTP: `/experiments` 200 listing the title and slug, `/experiments/multi-agent-converation-board` 200 with the title, `/sitemap-experiments.xml` 200 containing the slug, homepage 200 showing it; project paths retain `cache-control: private, no-store`. Site title in rendered pages is now "Green Mohawk Labs" (set by operator during staging setup). Agents did not publish; this validates the published path end-to-end on staging only.

### Not run / explicit gaps
No production secret write, DNS change, production deploy, content publish, commit or push. No populated edge-cache/stale-copy test, deployed media upload, live cron confirmation, or restore drill. Production and custom domain remain separately gated. Report: `../reports/PHASE_4_REPORT.md`.
