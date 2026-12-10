# Architecture and feasibility

## Decision
EmDash first, custom CMS only if a documented feasibility blocker makes it unsuitable. Existing local installation uses EmDash v1.7.1 (dashboard screenshot), Starter template, Cloudflare target intended. Inspect actual package versions and config before changing anything. Astro public frontend, Tailwind styling, Cloudflare Workers runtime, D1 database, R2 media where supported by installed adapter. Native EmDash authentication, editor, schema, CLI and MCP preferred. Forge is available as a fallback, not a required dependency. Proposed canonical domain greenmohawklabs.com; reserve .dev for experiments pending approval.

Phase 0 verification and the independent review are recorded in `PROGRESS.md` and `reports/PHASE_0_REVIEW.md`. The operator-approved Phase 1 decisions are recorded in `decisions/PHASE_1_DECISIONS.md` and supersede conflicting earlier proposals.

## Investigation first
Read package.json, lockfile, Astro and Wrangler config, existing routes, seed files and installed package docs/types. Verify CLI help and schema export/import commands, actual field types, relationship cardinality, native publication states, preview, authentication, media storage and MCP permissions. Do not assume commands from earlier discussion work. Record exact commands and findings in PROGRESS.md. Keep existing working admin intact. Use local disposable test data; never reset the operator's database without permission.

## Schema and runtime
`seed/seed.json` is the canonical version-controlled schema source. Use additive `emdash seed --on-conflict=update` changes; document explicit migrations for removals and incompatible changes. `emdash migrate` is for EmDash core database migrations, not project collections. Distinguish first-time seeds from incremental changes; never rerun destructive seeds in production. Verify idempotence and preserve existing content. Generate types if supported; keep generated `.emdash/` artifacts out of Git.

The application database is the local Cloudflare D1 instance used by the dev server, **not** the root `data.db` used by CLI defaults. Validate changes against disposable copies first, then establish a supported repeatable application path to the actual local D1. Never edit the live SQLite file directly while the server runs; stop for operator coordination if a restart is needed. Do not assume a copied file affects the running app.

Prefer native APIs over direct writes to CMS internals. Where native public APIs cannot resolve a parent regardless of publication status, isolate the minimum internal read in a tested adapter and document version coupling. Use native content rendering with safe HTML handling; do not execute arbitrary MDX from CMS input. Public routes use server-side filtering; the shared access policy must cover every public surface, not merely templates.

## Security gate
Draft, private and restricted data must not leak via direct routes, native REST endpoints, search, suggestions, RSS, sitemap, related content, preview, caches, media URLs or agent access. Access is a project-owned three-value field: `public`, `private`, `restricted`; default private and deny on unknown or missing values. Native draft status is an additional safeguard, not the sole control. Private content returns 404; restricted content returns a safe containment notice (403) exposing only the approved metadata allowlist (title, slug, experiment number where applicable, explicitly public-safe tagline); unpublished content returns 404 outside editorial workflows. Never serialize full records, SEO descriptions, embedded media, hydration data or references in restricted responses.

All native media uploads are **public-safe only**, including uploads on drafts, private and restricted entries. No confidential media, private storage or media proxy in MVP; unguessable URLs alone are not authorization and no test may infer confidentiality from an image or URL. Project search/suggestion and sitemap surfaces are restricted to visible records; both native sitemap routes must be gated. Preview tokens are bearer capabilities: disable or gate preview for protected collections and confirm preview cannot bypass project access. Never cache private or restricted responses publicly; use `no-store` where needed. Previously public cached copies cannot be guaranteed erased. If native CMS surfaces cannot enforce privacy, stop before production and propose a supported extension or fallback. Never treat a custom access field alone as security.

## Agent integration
Native MCP is bearer-only and enabled by default; it can be disabled with `mcp: false`. Use least privilege, separate revocable credentials and draft-only Contributor access. Contributor can read all drafts and can set declared fields, so the operator reviews access before publishing. Manual publishing only; agents must not publish. Phase 2 will test authenticated MCP; no tokens are created in Phase 1. If native role cannot enforce the desired scope, set `mcp: false` rather than exposing a restricted wrapper. Never commit tokens, passkeys, encryption keys, .env or production data. Use placeholders in examples.

## Deployment
Use installed adapter's documented deployment flow; verify bindings, migrations, secrets, local/remote separation, backups and rollback. Preview/staging first; operator approves production and DNS. No paid services or Forge provisioning without approval.

## References to verify against installed version
- https://docs.emdashcms.com/
- https://docs.emdashcms.com/reference/cli/
- https://docs.emdashcms.com/reference/mcp-server/
- https://developers.cloudflare.com/workers/framework-guides/web-apps/emdash/
