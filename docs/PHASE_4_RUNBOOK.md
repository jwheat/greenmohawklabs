# Phase 4 runbook — staging and production

Status: prepared locally; **not executed**. No Cloudflare resource has been inspected, created or changed. All deployment, DNS, secret-setting and data-import actions require explicit operator approval at the time.

## Operator decisions recorded

- Authentication: operator will run `npx wrangler login` (no token in chat, repo or shell history) and confirm before deployment.
- Names: staging Worker/D1 `greenmohawklabs-staging`, staging R2 `greenmohawklabs-media-staging`; production Worker/D1 `greenmohawklabs`, production R2 `greenmohawklabs-media`.
- Address: first deploy uses `workers.dev` only; custom domain `greenmohawklabs.com` later, after staging verification and separate DNS approval.
- Staging data: empty D1, schema from seed; operator completes the setup wizard and creates a fresh staging Admin. No real content copied.

## Why a separate staging config is required

`@astrojs/cloudflare` 14 generates `dist/server/wrangler.json` from `wrangler.jsonc` but **drops the `env` block**. A plain `wrangler deploy --env staging` therefore reports production bindings (verified by dry run). `scripts/make-staging-config.mjs` rewrites the generated config into `dist/server/wrangler.staging.json` with staging names only; `npm run deploy:staging` uses `--config` with that file.

Dry-run evidence after `npm run build`:
- Production config → `env.DB (greenmohawklabs)`, `env.MEDIA (greenmohawklabs-media)`
- Staging config → `env.DB (greenmohawklabs-staging)`, `env.MEDIA (greenmohawklabs-media-staging)`
- Both: `EMDASH_ROOMS` DO, `SESSION` KV, `IMAGES`, `ASSETS`

## Prerequisites and read-only verification

```sh
npx wrangler whoami                         # operator-run login first
npx wrangler d1 list
npx wrangler r2 bucket list
npx emdash doctor                           # local: scheduler wiring OK, 99 core migrations applied
npm run typecheck
npm run build
npx wrangler deploy --dry-run --outdir /tmp/<approved-temp>
node scripts/make-staging-config.mjs
npx wrangler deploy --dry-run --config dist/server/wrangler.staging.json --outdir /tmp/<approved-temp>
```

Do not proceed if `whoami` is not authenticated, if dry runs fail, or if the staging dry run shows any production resource name.

## Staging deployment (requires explicit approval)

```sh
npm run deploy:staging
```

The first deploy provisions the named D1 database, R2 bucket, Sessions KV namespace and Durable Object. Note the printed `workers.dev` URL. EmDash applies pending core migrations on first request and the seed schema before setup.

Secrets (operator supplies values; commands must not print them):

```sh
npx wrangler secret put EMDASH_ENCRYPTION_KEY --config dist/server/wrangler.staging.json
```

Use the existing local key from `.env`, piped from a local shell variable — never paste it into chat, a config file or command history. Confirm before running.

## Staging setup and smoke checks

1. Open the staging `workers.dev` URL, complete the EmDash setup wizard, create a fresh Admin passkey. This is a public URL: finish setup promptly.
2. Verify (read-only HTTP): homepage/`/experiments`/`/entries`/`/workbench`/`/releases`/`/about` → 200; unknown paths → 404; `/_emdash/admin` → login redirect; anonymous `/_emdash/api/mcp` → 401; anonymous content REST → 401; `/sitemap*.xml` → 200 with `cache-control: private, no-store`.
3. Verify no real content exists in staging (empty index views). Create no published content without approval.
4. Confirm Cron Trigger and scheduled handler: `npx wrangler tail --name greenmohawklabs-staging` (or `cf observability tail`) while waiting for a scheduled run; Cloudflare can take up to 15 minutes to start a new trigger.
5. Edge-cache check: inspect response headers on the deployed URL. Workers Cache is **not** enabled in `astro.config.mjs` (no `cache.provider`/`routeRules`), and project responses carry `private, no-store`; verify no `public, max-age` or CDN cache hit appears. A stale public copy after an access change can only be tested with approved fixture content on staging.

## Access-change workflow (verified on staging)

Changing `access` on a **published** entry in the admin stages a draft revision. The public site keeps serving the live value until that change is published. Verified sequence:

1. Edit `access` → `private`, save. `content_get` shows the draft `private`, but `content_list` and anonymous HTTP still show `public`.
2. `content_compare` reports `hasChanges: true`, live `access: public`, draft `access: private`.
3. **Publish the change** in the admin. Only then does `content_compare` report `hasChanges: false` with live `access: private`.

After publishing, verify: detail URL → 404 (also with a cache-busting query), absent from list and sitemap, `cache-control: private, no-store`, no `cf-cache-status`/CDN cache header. Do not assume a saved access change is live.

## Backup and restore (destructive steps need approval)

```sh
npx wrangler d1 export greenmohawklabs-staging --remote --output <approved-backup-path>/staging.sql
npx emdash site export --url <staging-url> --output <approved-backup-path>/staging.emdash --no-comments
```

`site export` needs an Admin token and its package contains author/comment email addresses — treat it as sensitive. Automatic JSON backups use the `backups/` prefix in the media bucket; never expose that prefix publicly.

Restore is destructive and only after approval and a fresh backup:

```sh
npx wrangler d1 execute greenmohawklabs-staging --remote --file <backup>.sql
```

## Rollback (application code only)

```sh
npx wrangler deployments list --name greenmohawklabs-staging --json
npx wrangler rollback <version-id> --name greenmohawklabs-staging --message "reason"
```

This rolls back Worker code, **not** D1/R2 data. Data recovery uses the backup above. Verify these commands' help again before use.

## Production and DNS (separate approval, not in this phase's scope)

- `npm run deploy:production` deploys the top-level config.
- Set production Worker secrets the same way as staging.
- Complete setup on the production address. Passkeys are domain-bound; decide `EMDASH_SITE_URL` before setup if the final host is known.
- Add `greenmohawklabs.com` only after staging verification: configure the custom domain in Wrangler config and point DNS in Cloudflare with explicit approval; keep `workers.dev` available while testing.
- Production email (SMTP or Cloudflare Email Sending with a verified sender) is still unresolved; until then invites/magic links/recovery are unavailable in production.

## Acceptance gates still open

- Deployed staging smoke and privacy tests (not yet run).
- Edge-cache/stale-copy behavior against the deployed runtime (not yet run).
- Backup/restore drill (not yet run).
- Production deployment and DNS (explicit approval required).
