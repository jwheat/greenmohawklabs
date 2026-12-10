# Architecture and feasibility

## Decision
EmDash first, custom CMS only if a documented feasibility blocker makes it unsuitable. Existing local installation uses EmDash v1.7.1 (dashboard screenshot), Starter template, Cloudflare target intended. Inspect actual package versions and config before changing anything. Astro public frontend, Tailwind styling, Cloudflare Workers runtime, D1 database, R2 media where supported by installed adapter. Native EmDash authentication, editor, schema, CLI and MCP preferred. Forge is available as a fallback, not a required dependency. Proposed canonical domain greenmohawklabs.com; reserve .dev for experiments pending approval.

## Investigation first
Read package.json, lockfile, Astro and Wrangler config, existing routes, seed files and installed package docs/types. Verify CLI help and schema export/import commands, actual field types, relationship cardinality, native publication states, preview, authentication, media storage and MCP permissions. Do not assume commands from earlier discussion work. Record exact commands and findings in PROGRESS.md. Keep existing working admin intact. Use local disposable test data; never reset the operator's database without permission.

## Schema and runtime
Keep schema definitions and reproducible initialization in Git using supported EmDash mechanisms. Distinguish first-time seeds from incremental migrations; never rerun destructive seeds in production. Verify idempotence and preserve existing content. Generate types if supported. Prefer native APIs over direct writes to CMS internals. Use native content rendering with safe HTML handling; do not execute arbitrary MDX from CMS input. Public routes use server-side filtering; shared visibility policy must cover every public surface, not merely templates.

## Security gate
Draft and private data must not leak via direct routes, native REST endpoints, search, RSS, sitemap, related content, preview, caches, media URLs or agent access. Investigate whether native APIs can be restricted or disabled. Private media must be served through authorized access or withheld from public storage; unguessable URLs alone are not authorization. Default deny for unknown visibility or missing parent. Preview requires verified native authorization or signed expiring access; never cache private responses publicly. Invalidate public caches on visibility changes; previously public copies cannot be guaranteed erased. If native CMS surfaces cannot enforce privacy, stop before production and propose a supported extension or fallback. Never treat a custom visibility field alone as security.

## Agent integration
Verify native MCP transport, authentication and permissions on installed version. Use least privilege, separate revocable credentials, draft-only contributor access where enforceable. Test unauthorized publish and private reads. If native role cannot enforce desired scope, do not expose agent endpoint publicly; propose a restricted wrapper or manual workflow. Never commit tokens, passkeys, encryption keys, .env or production data. Use placeholders in examples.

## Deployment
Use installed adapter's documented deployment flow; verify bindings, migrations, secrets, local/remote separation, backups and rollback. Preview/staging first; operator approves production and DNS. No paid services or Forge provisioning without approval.

## References to verify against installed version
- https://docs.emdashcms.com/
- https://docs.emdashcms.com/reference/cli/
- https://docs.emdashcms.com/reference/mcp-server/
- https://developers.cloudflare.com/workers/framework-guides/web-apps/emdash/
