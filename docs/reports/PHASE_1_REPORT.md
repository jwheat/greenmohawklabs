# Phase 1 report — schema and privacy implementation

Date: 2026-12-10
Authority: `../agents/PHASE_1_PROMPT.md`; approved decisions in `../decisions/PHASE_1_DECISIONS.md`. `PHASE_0_REVIEW.md` is retained as historical evidence.

## Status

Implementation is complete. After operator approval, the dev server was stopped gracefully, the seed was applied to the actual local D1, and the server was restarted. Post-restart runtime checks passed. No credentials, tokens or real content were created or published; the only live-database writes were additive schema/fields from the approved seed (`--no-content`). No commit was made.

Phase 1 acceptance is met for all anonymous public surfaces verified so far. Items that require authenticated editorial workflows, a deployed staging environment or real media fixtures remain explicitly unverified and are listed below.

## Schema changes

`seed/seed.json` (preserves all existing pages/posts collections, taxonomies, menus, widget areas and sample content):

- Added `experiments`: `title` (string, required), unique `experiment_number` (integer, required), `tagline`, `tagline_public_safe` (boolean, default false), `summary`, `description` (portableText), `cover_image` (image), `lifecycle` (select, default `spark`), `access` (select `public|private|restricted`, default `private`, indexed), `repository_url`/`live_url` (native `url`), `featured` (boolean), `started_on` (datetime), and a parent-side `entries` reference field. `supports: ["drafts","revisions"]` only — no native `search`, `seo` or `preview`.
- Added `entries`: optional `title`, child-side `experiment` reference, `association_type` (select `standalone|experiment`, default `standalone`), `entry_type` (select, default `lab_log`), `content` (portableText), `summary`, `cover_image`, `access` (same select/default/index), `featured`, `entry_date` (datetime, retained for backdated observations). Same restricted `supports`.
- Added one relation `experiment_entries` (`experiments` → `entries`, `maxParentsPerChild: 1`, `maxChildrenPerParent: null`) with both reference fields bound (verified validation JSON: `relationSide: "parent"` / `"child"`).
- Bound native taxonomy `tag` to `entries` and added native taxonomy `technologies` to `experiments`.
- No dynamic defaults: current timestamps and neutral titles/slugs for titleless entries must be supplied explicitly by the editor/agent.

`emdash-env.d.ts` regenerated from the seed (adds `Entry`, `Experiment`, reference pages and collection registrations).

## Exact D1 workflow

All commands run from the repository root. `$DB` is a **copy** of `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/<hash>.sqlite` plus its `-wal`/`-shm` files in an approved temp directory. The root `data.db` was not used.

```
npx emdash seed --validate
cp .wrangler/state/v3/d1/miniflare-D1DatabaseObject/*.sqlite* "$TMPDIR/"
npx emdash seed --database "$DB" --on-conflict update --no-content
npx emdash seed --database "$DB" --on-conflict update --no-content   # repeat
node scripts/generate-types.mjs
```

Results: first apply created 2 collections, 24 fields, 1 relation, 1 taxonomy; repeat created 0 collections and 0 fields. Disposable DB verification: 4 collections, 10/14 fields on entries/experiments, relation `max_parents_per_child = 1`, both reference fields correctly bound, taxonomies `tag:["posts","entries"]` and `technologies:["experiments"]`, starter `about`/`welcome` content unchanged. Using `--no-content` is essential — without it, `onConflict: update` updated the two sample content rows in the disposable copy.

**Live application (PERFORMED with operator approval):** `emdash seed` has no D1 flag and writes the SQLite file directly; `emdash migrate --d1` applies core migrations via Cloudflare REST and needs a token; `wrangler d1 execute --local` is SQL-only. The dev-only `/_emdash/api/setup/dev-bypass` route writes through the live binding but uses `onConflict: "skip"`, the build-time embedded seed, and also creates/resets a dev admin user and tokens, so it was not used.

Exact sequence:
```
kill -TERM <astro dev pid> <npm run dev pid>     # graceful stop, approved
npx emdash seed --database .wrangler/state/v3/d1/miniflare-D1DatabaseObject/<hash>.sqlite \
  --on-conflict update --no-content
npm run dev                                       # restart, approved
```
Live apply result: 2 collections created, 24 fields created, 6 existing fields updated, 1 taxonomy created; starter content unchanged. Read-only verification of the live D1: collections `entries, experiments, pages, posts`; one relation `experiment_entries` with `max_parents_per_child = 1`; `about`/`welcome` still published; 0 experiment/entry rows. The copied disposable file was never assumed to affect the running app.

## Privacy design

- `src/lib/access.ts` — single fail-closed policy: `public`/`private`/`restricted`, default private, unknown/missing deny; native `published` required; standalone requires no parent; `experiment` association requires a published public parent; featured never bypasses. Restricted projection exposes only title, slug, experiment number and explicitly public-safe tagline (`tagline_public_safe === true`) plus a containment notice — no body, SEO, media, hydration data or references.
- `src/lib/parent-adapter.ts` — the single module that reads internal `_emdash_relations` / `_emdash_content_references` / `ec_*` to detect unpublished, deleted, broken, inconsistent or unresolved parents that native public reference resolution silently drops. Version coupling to EmDash 1.7.1 is documented in-file. No mutation-path hooks are used; the authoritative server-side check is applied on every public read instead of relying on a publish guard.
- `src/lib/public-loaders.ts`, `src/lib/public-content.ts` — public loaders convert native entries to access subjects and apply the policy centrally.
- `src/layouts/Base.astro` — starter `LiveSearch` removed. Project collections omit `search` support, so they have no FTS index and cannot appear in native search/suggestions; middleware additionally rejects explicit `collections=experiments|entries` search requests.
- `src/pages/sitemap.xml.ts` and `src/pages/sitemap-[collection].xml.ts` — local overrides suppressing both native sitemap routes; only policy-approved records are listed; `Cache-Control: private, no-store`.
- `src/middleware.ts` — blocks preview-URL generation and `_preview` use on project paths (preview tokens are unrevocable bearer capabilities), gates search collection parameters, and marks project/sitemap responses non-cacheable.
- `../MEDIA_POLICY.md` — prominent public-safe-only rule for all native uploads; explicitly forbids inferring confidentiality from images or URLs.
- Publication statuses remain native and are an additional safeguard. Native authenticated editorial draft access is outside anonymous policy; it is not treated as public access.

## Test matrix and results

| Check | Method | Result |
|---|---|---|
| Access-value fail-closed, standalone/experiment rules, featured, restricted projection | `node --test tests/access.test.mjs` | 6/6 pass |
| 15 truth-table fixtures against disposable DB with real reference edges, including public/private/restricted × draft/published, valid/broken/deleted/unpublished/private/restricted/unknown parent, inconsistent association, unknown access, featured | `node tests/privacy-fixtures.mjs` | 15/15 pass; repeat seed verified, no duplicates |
| Seed validation | `npx emdash seed --validate` | valid |
| Initial + repeat additive application | CLI against disposable D1 copies | 2/0 collections and 24/0 fields created; starter content unchanged with `--no-content` |
| Relation cardinality and both-side binding | read-only SQLite query on seeded copy | `max_parents_per_child = 1`; both validation JSONs correct |
| Generated types | `node scripts/generate-types.mjs` | `Entry`, `Experiment`, references generated |
| Type safety | `npm run typecheck` | 0 errors, 0 warnings, 0 hints (21 files) |
| Production build | `npm run build` | complete; no errors |
| Native anonymous REST / search / MCP behavior | read-only GET probes (Phase 0 and this phase) | content 401, search 200 published-only, MCP 401 bearer challenge |
| Live D1 schema after application | read-only SQLite | 4 collections, relation with `max_parents_per_child = 1`, starter content unchanged |
| Sitemap overrides after restart | runtime GET | `/sitemap.xml` 200 with `cache-control: private, no-store` listing only project sitemaps; `/sitemap-experiments.xml` and `/sitemap-entries.xml` 200 with `private, no-store`; native `/sitemap-posts.xml` now 404; `robots.txt` points to the project sitemap |
| Search gate after restart | runtime GET | normal search 200 `private, no-store`; `collections=experiments` 404 |
| Preview and direct routes after restart | runtime GET | `/experiments/foo?_preview=…` 404; unauthenticated preview-url requests 401 for both project and starter collections |
| Starter/admin availability after restart | runtime GET | `/`, `/about`, `/posts/welcome` 200; `/_emdash/admin` 302 to login; `/robots.txt` 200 |
| Media reachability with harmless fixture | runtime | **Not run** — no upload performed; public route behavior confirmed by code and 404 probe |
| Admin editing of relation in browser | runtime | **Not run** — no authenticated editorial session; cardinality verified in live D1 |
| Preview with an authenticated token | runtime | **Not run** — no token created (Phase 2 scope); generation route is gated in code |

No sensitive data was uploaded. No MCP token was created and no authenticated MCP call was made. All disposable fixture databases were created in approved temp directories and removed after testing; no user content was deleted.

## Files changed

Modified: `../../AGENTS.md`, `../ARCHITECTURE.md`, `../DATA_MODEL.md`, `../agents/HANDOFF_PROMPT.md`, `../IMPLEMENTATION_PLAN.md`, `../PROGRESS.md`, `emdash-env.d.ts`, `seed/seed.json`, `src/layouts/Base.astro`.
Added: `../decisions/PHASE_1_DECISIONS.md`, `PHASE_1_REPORT.md`, `../MEDIA_POLICY.md`, `src/lib/access.ts`, `src/lib/parent-adapter.ts`, `src/lib/public-content.ts`, `src/lib/public-loaders.ts`, `src/middleware.ts`, `src/pages/sitemap.xml.ts`, `src/pages/sitemap-[collection].xml.ts`, `scripts/generate-types.mjs`, `tests/access.test.mjs`, `tests/privacy-fixtures.mjs`.

Not touched at the time: `.emdash/` (pre-existing generated artifacts), `../LAB_BACKLOG.md` (operator editorial document), `PHASE_0_REVIEW.md` (historical evidence), `../agents/PHASE_1_PROMPT.md`. No commit was made.

## Unresolved risks

1. **Runtime fixtures.** No published experiment/entry rows exist in the live app, so the sitemap/search loaders were exercised with empty collections only. The full truth table was verified against a disposable seeded D1 copy with real reference edges.
2. **Internal-table coupling.** The parent adapter is version-coupled to EmDash 1.7.1 internals; re-verify after any upgrade. It is isolated to one module and tested against real seeded tables.
3. **Mutation consistency.** No hook enforces `association_type` at write time; the authoritative read-time check denies inconsistent records, but editors can still create them. Consider a Phase 2/3 guard or admin guidance.
4. **Preview.** Token generation is gated by code; an authenticated preview token remains a capability. Verified unauthenticated behavior only; authenticated behavior is Phase 2 scope.
5. **Caches.** `private, no-store` is set on project/sitemap responses; Cloudflare edge caching remains a staging item.
6. **Media.** No confidential media may ever be uploaded; this is a process rule, not a technical enforcement.
7. **Neutral title/slug and date defaults** are not automatic; agents/editors must supply them.

## Phase 2 recommendation

**CONDITIONAL GO.** Phase 1 acceptance is met for the anonymous surfaces verified: live schema applied, post-restart sitemap/search/preview/direct-route gates and cache headers checked, disposable truth-table and repeat-seed tests passed, typecheck and build clean. Proceed to Phase 2 with these conditions:

1. Use a dedicated Contributor token created by the operator in Phase 2; never commit it. Agents must not publish, and the operator reviews `access` before publishing.
2. With authenticated access available, verify admin editing and relation cardinality in the UI, and confirm that an authenticated preview token cannot bypass project access.
3. In staging, verify Cloudflare edge-cache behavior and that access changes do not leave stale public copies.
4. If any new privacy check fails, stop and report rather than proceeding.

No production deployment, DNS, credential creation or authenticated MCP work was performed in Phase 1.
