# Phase 3 report — public frontend

Date: 2026-12-10
Authority: operator approval for Phase 3; `../IMPLEMENTATION_PLAN.md`, `../DESIGN.md`, `../PRODUCT.md`. `../PROGRESS.md` is the authoritative current state. No production deployment, publish, DNS or credential change was made; no commit or push.

## Status

**COMPLETE (conditional on Phase 4 gates).** All planned public routes are implemented with the shared fail-closed access policy, design tokens and responsive/accessible styling. Native admin, starter pages and sitemap overrides remain intact. Populated isolated-runtime checks confirm public rendering, restricted 403 containment and denial cases; no sensitive fixture content leaked into any public response.

## What was built

- `src/styles/global.css` — tokens (Obsidian/Graphite/Glitch/Patch/Phosphor/Muted/Border), system-font fallbacks for the proposed families, skip link, visible focus, reduced-motion support, responsive grids/navigation, prose/code/image styles, `.sr-only`.
- `src/layouts/Base.astro` — themed header/wordmark/nav with `aria-current`, project navigation (Entrance, Lab, Notes, Workbench, Releases, About), native menu items that are not duplicated, footer "Build. Break. Learn. Repeat.", meta description/canonical/theme-colour, preserved `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd` and cache hints.
- `src/lib/presentation.ts` — pure date/number/title/summary/sort helpers.
- `src/lib/public-detail.ts` — detail-page decisions through `decidePublicEntry`; visible parent experiment and journal helpers.
- `src/components/ExperimentCard.astro`, `EntryCard.astro`, `RestrictedNotice.astro` — reusable cards and a minimal 403 notice that exposes only the approved allowlist.
- Pages: `src/pages/index.astro` (Lab Entrance), `experiments/index.astro` (The Lab, lifecycle/technology filters), `experiments/[slug].astro` (detail + journal), `entries/index.astro` (Lab Notes, type/experiment filters), `entries/[slug].astro` (detail + related experiment), `workbench/index.astro`, `releases/index.astro`, `about.astro` (approved manifesto copy; native Page untouched), `404.astro` ("Something escaped containment.").

## Privacy correctness fixes found during implementation

1. **`entry.id` is a slug, not a database ID.** `src/lib/public-loaders.ts` passed the slug to `resolveParentState()`, which joins on `ec_entries.id` (ULID). Real associated entries would have been treated as parentless, and an inconsistent standalone entry with an edge could have appeared public. Added `nativeDatabaseId()` and used it for parent resolution. Regression: `tests/loaders.test.mjs` (2 assertions on a disposable copy) passes.
2. **Anonymous public pages do not get `locals.emdash.db`.** EmDash 1.7.1 attaches the scoped DB to `getRequestContext()`, not to `locals.emdash`, for anonymous HTML renders. Added `publicRequestDb()` using the public `getRequestContext()` export and used it in all public pages. Sitemap API routes keep using `locals.emdash.db`, which is present there.
3. Every detail page routes through `decideProjectDetail()`; `restricted` sets `Astro.response.status = 403` and renders only the metadata allowlist (title, slug, experiment number, explicitly public-safe tagline, notice) with `description: ""` and no `content` page context. `private`, `deny`, `draft` and missing records rewrite to `/404`. Project paths keep `private, no-store`.

## Verification (isolated disposable runtime on `localhost:4322`)

Fixtures (synthetic, non-sensitive) inserted into a copied D1 only: 2 experiments (public, restricted) and 5 entries (public, restricted, private, draft, inconsistent standalone-with-parent). Entry IDs deliberately differ from slugs.

| Check | Result |
| --- | --- |
| `/experiments`, `/entries` | 200; listed only public fixtures, no secret/private strings |
| `/experiments/phase3-public-exp` | 200; title "Public Experiment", journal shows the linked public entry |
| `/entries/phase3-public-entry` | 200; Portable Text body rendered, related experiment linked |
| `/experiments/phase3-restricted-exp` | 403; only "Restricted Experiment", "Restricted tagline" (public-safe) and `EXP-002`; no summary or body |
| `/entries/phase3-restricted-entry` | 403; allowlist only; no secret summary/body |
| `/entries/phase3-private-entry`, `/entries/phase3-draft-entry` | 404 |
| `/entries/phase3-inconsistent-entry` (standalone with parent edge) | 404 — confirms the loader ULID fix |
| Valid-format `_preview` on project path | 404, no data leaked |
| `/workbench`, `/releases` | 200 with correct empty/public states |
| Sitemaps | Only public fixtures listed; `private, no-store` |
| Internal link crawl (8 unique links) | 0 broken |
| Lighthouse on `/experiments` | Accessibility 1.00, Best Practices 1.00, SEO 1.00 (after adding an sr-only `h2` to fix heading order) |
| Live routes (`localhost:4321`) | All planned routes 200; missing/draft routes 404; native `/posts/welcome` 200; `/_emdash/admin` 302; sitemap 200; no private strings in public bodies |

## Regression commands and results

- `node --test tests/access.test.mjs` → 6/6 pass
- `node tests/privacy-fixtures.mjs` → 15/15 pass, repeat seed verified, temp DB removed
- `node --test tests/loaders.test.mjs` → 1/1 pass (2 assertions)
- `npm run typecheck` → 0 errors, 0 warnings, 0 hints (33 files)
- `npm run build` → complete

## Files changed

Added: `src/styles/global.css`, `src/lib/presentation.ts`, `src/lib/public-detail.ts`, `src/components/{ExperimentCard,EntryCard,RestrictedNotice}.astro`, `src/pages/{experiments,entries,workbench,releases}/index.astro`, `src/pages/experiments/[slug].astro`, `src/pages/entries/[slug].astro`, `src/pages/about.astro`, `tests/loaders.test.mjs`, this report.
Modified: `src/layouts/Base.astro`, `src/pages/index.astro`, `src/pages/404.astro`, `src/lib/public-loaders.ts`.

## Carried forward

- Phase 4: Cloudflare bindings/deployment, edge-cache and stale-copy checks, production email provider, backup/restore, staging smoke tests.
- Media remains public-safe by process policy; native media URLs are public.
- No real content was published; the operator still reviews `access` before publishing. The Contributor draft remains draft/private and unlinked.

The isolated runtime and fixtures were created in an approved temp directory and removed after verification. No live SQLite file was modified while the server ran.
