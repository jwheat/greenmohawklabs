# Phase 1 approved decisions

Date: 2026-12-10
Source of authority: `../agents/PHASE_1_PROMPT.md` §2 (operator-approved decisions). These decisions supersede conflicting earlier proposals in the planning documents and in `../reports/PHASE_0_REVIEW.md`, which is retained as historical evidence only.

## 1. Schema management

- `seed/seed.json` is the canonical, version-controlled schema source.
- Use supported **additive** seed updates (`emdash seed --on-conflict=update`) for evolution. Explicit, documented migrations are required for removals and incompatible changes; the seed command is not a declarative diff engine (no pruning, no type/unique changes in place).
- `emdash migrate` manages EmDash **core** deployment migrations, not project collections. Do not use it to create `experiments`/`entries`.
- Generated artifacts in `.emdash/` (`schema.json`, `types.ts`) stay out of Git unless explicitly required.

## 2. Application database

- The application database is the **local Cloudflare D1** instance used by the dev server, not the root `data.db` used by CLI defaults.
- Validate all schema changes against **disposable copies** first. Prove initial and repeat application, absence of duplicates, and no unintended data changes.
- Do **not** assume that editing a copied SQLite file changes the running application. Never modify the live SQLite file directly while the server is running.
- A repeatable D1 application path must be established and documented. If applying to the live application requires a server restart, **stop and request operator coordination** rather than restarting unilaterally.

## 3. Media

- All native uploads are treated as **public-safe only**, including uploads attached to drafts, private and restricted entries.
- No confidential media, private storage or authenticated media proxy in MVP.
- This rule must be documented prominently. No test may claim to infer confidentiality from an image or a URL; unpredictability is not authorization.

## 4. Relationships

- `association_type` (`standalone` | `experiment`) is investigated first, with fail-closed parent validation. The native relation remains the canonical relationship.
- Consistency must be enforced on every supported mutation path, or via a reliable server-side authoritative check. A publish guard alone is **insufficient**.
- If neither is possible natively, isolate the minimum internal read in a tested adapter, document the version coupling, and stop if a safe implementation cannot be demonstrated.

## 5. Access control

- Three access values: `public`, `private`, `restricted`. Default **private**. Unknown or missing values **deny**.
- Native draft status is an additional safeguard, not the sole privacy control.
- `private` → 404 for anonymous visitors. `restricted` → safe 403 containment notice for anonymous visitors. Unpublished → 404 outside authorized editorial workflows.
- Restricted responses must expose **only** an explicitly approved metadata allowlist: title, slug, experiment number where applicable, and explicitly public-safe tagline. No body, SEO description, embedded media, hydration data or references. This allowlist is an implementation default for operator review.
- No public login or membership features.

## 6. MCP

- Trusted dedicated Contributor credentials with all-drafts read access are accepted. Phase 2 will test authenticated MCP; **no tokens are created in Phase 1**.
- Manual publishing only; agents must not publish. Operator reviews `visibility`/`access` before publication.

## 7. Content model

- Accept the native field corrections from `../reports/PHASE_0_REVIEW.md`: `datetime` not `date`, native `url` fields, native taxonomies, unique integer `experiment_number` (zero valid), one relation with `maxParentsPerChild: 1` and fields bound on **both** sides, neutral generated titles/slugs for titleless entries, static defaults only with current timestamps handled explicitly.
- Retain `entry_date` for backdated observations. Retain native IDs, status and timestamps. Preserve the lifecycle and entry-type enumerations from `../DATA_MODEL.md`.

## Rationale

Phase 0 confirmed that native publication status and native reference resolution cannot express project privacy, that native media URLs are public, and that Contributor can read all drafts. The decisions therefore favour a project-owned, fail-closed access layer over native fields alone, keep the CMS and admin intact, and defer authenticated media and authenticated MCP proof until they can be scoped safely.
