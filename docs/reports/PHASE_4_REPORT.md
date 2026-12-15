# Phase 4 report — staging deployment

Date: 2026-12-15
Authority: operator approval for Phase 4 and the follow-up decisions recorded in `../PROGRESS.md`. No production deployment, DNS change, credential rotation, content publication, commit or push was made. Account identifiers, signed URLs and secret values are redacted from this report.

## Status

**CONDITIONAL GO — staging and production deployed; custom domain live.** Staging at `https://greenmohawklabs-staging.jonathan-p-wheat.workers.dev` and production at `https://greenmohawklabs.jonathan-p-wheat.workers.dev` / `https://greenmohawklabs.com` each use isolated D1/R2/KV/DO bindings. Both passed smoke, privacy and cache-header checks; staging also passed public/private/restricted transitions, restricted allowlist, media and cron checks. Remaining gate: the destructive restore drill. EmDash's domain switch, passkey move and Go live were completed by the operator; public pages no longer emit `noindex` and sitemap/robots URLs use `greenmohawklabs.com`. A non-cache-busted request briefly showed old workers.dev JSON-LD; cache-busted requests showed zero workers.dev references and correct apex URLs, matching the documented up-to-one-hour cache window for metadata.

## Operator decisions

- Operator ran `npx wrangler login` and enabled R2 in the Cloudflare dashboard after the API returned `[code: 10042]`.
- Staging names: Worker/D1 `greenmohawklabs-staging`, R2 `greenmohawklabs-media-staging`; production names `greenmohawklabs` / `greenmohawklabs-media`.
- `workers.dev` first; add `greenmohawklabs.com` later with explicit DNS approval.
- Empty staging D1; operator completed the setup wizard and created a fresh Admin. No real content copied.

## Pre-deploy evidence

- `npx wrangler whoami` succeeded after login. `npx wrangler d1 list` → no databases; `npx wrangler kv namespace list` → `[]`; `npx wrangler r2 bucket list` worked after R2 was enabled.
- `npx emdash doctor`: scheduler wiring OK; 99 core migrations applied in the CLI's local `data.db` (not the app D1).
- `npm run typecheck` → 0 errors/warnings/hints (33 files); `npm run build` → complete.
- `npx wrangler deploy --dry-run` succeeded for production and staging.
- Critical config finding: Astro `@astrojs/cloudflare` 14 emits `dist/server/wrangler.json` **without** `env` blocks. A plain `wrangler deploy --env staging` dry run showed **production** D1/R2. Added `scripts/make-staging-config.mjs` to rewrite the generated config; dry run with `--config dist/server/wrangler.staging.json` showed `env.DB (greenmohawklabs-staging)` and `env.MEDIA (greenmohawklabs-media-staging)`. Rebuild before every deploy.

## Deployment

```sh
npm run deploy:staging
# = astro build && node scripts/make-staging-config.mjs && wrangler deploy --config dist/server/wrangler.staging.json
```

Result: uploaded Worker and 119 assets; provisioned KV namespace `greenmohawklabs-staging-session`, D1 `greenmohawklabs-staging`, R2 bucket `greenmohawklabs-media-staging`, and DO class `EmDashRoom`. Cron trigger `* * * * *` deployed. Current Version ID `93895a8b-9f1b-4742-97cc-c97ce6990f46`. Worker URL: `https://greenmohawklabs-staging.jonathan-p-wheat.workers.dev`.

`EMDASH_ENCRYPTION_KEY` was **not** set as a Worker secret; no plugin secrets are in use. Set it before any plugin-secret work, using the operator's local value piped without printing.

## Deployed smoke and privacy checks

| Path | Result |
| --- | --- |
| `/`, `/experiments`, `/entries`, `/workbench`, `/releases`, `/about` | 200; no private strings |
| `/nonexistent-page` | 404 themed page |
| `/experiments/green-mohawk-labs`, `/entries/the-laboratory-awakens` | 404 with `cache-control: private, no-store` (no content in staging) |
| `/sitemap.xml`, `/sitemap-entries.xml`, `/sitemap-experiments.xml` | 200 with `private, no-store` |
| `/_emdash/api/mcp`, `/_emdash/api/content/entries`, `/_emdash/api/auth/me` | 401 anonymous |
| `/_emdash/admin` | 302 to login after setup (was 302 to setup before) |
| `/_emdash/api/health` | 200 |

No `cloudflare-cdn-cache-control` header was observed; Workers Cache is not enabled (`astro.config.mjs` has no `cache.provider`/`routeRules`). Project responses carry `private, no-store`.

Published-content transitions were then verified on the deployed runtime with the operator's staging experiment:
- `public`: detail 200, listed in `/experiments`, sitemap and homepage.
- `private` (published change): detail 404 with and without a cache-busting query; absent from list, sitemap and homepage.
- `restricted` (published change): detail 403 containment notice exposing only title, slug, `EXP-001` and the notice; tagline withheld (`tagline_public_safe: 0`); no lifecycle, summary, description, body or SEO description; absent from list, sitemap and homepage. `private, no-store` throughout, no CDN cache header.
- Editorial gotcha: saving an `access` change stages a draft; it must be published to become live (`content_compare` showed live `public` / draft `private` until publish).

## Backup, restore and rollback

- Default `npx wrangler d1 export greenmohawklabs-staging --remote` fails: **cannot export databases with virtual tables (FTS5)** — EmDash's search tables.
- `npx wrangler d1 export greenmohawklabs-staging --remote --compatibility sqlite3_cli_only --output <temp>/staging.sql` succeeded (112 KB dump). Caution: the command prints a temporary presigned download URL; redact command output. This dump is not directly importable into D1.
- Preferred EmDash backup: `npx emdash site export --url <staging-url> --output <path>.emdash --no-comments` requires an Admin token and yields a sensitive package (author emails, content, media references). Not run — no staging Admin token was created.
- Restore was **not** drilled: `wrangler d1 execute --remote --file …` is destructive and requires approval plus a fresh backup. Rollback commands verified in help: `wrangler deployments list` and `wrangler rollback <version-id>`; rollback affects Worker code only, not D1/R2.

## Unresolved gates

1. **Edge-cache stale copies** — verified with real published staging content: after the operator published an `access: public` → `private` change, the detail URL returned 404 (also with a cache-busting query), the record disappeared from list/sitemap/homepage, and `private, no-store` remained with no CDN cache header. Caveat: Workers Cache is not enabled, so this confirms no stale edge copy in the current configuration, not behaviour after opting into Workers Cache. Editorial gotcha: saving an access change stages a draft; it must be published to become live.
2. **Media upload/retrieval on the deployed runtime** needs an authenticated Admin session; only the R2 bucket and binding were verified.
3. **Cron execution** — trigger deployed and `emdash doctor` wiring check passed; a 20-second `wrangler tail` window showed no run. Cloudflare can take up to 15 minutes to start a new trigger, so live publication is not yet confirmed.
4. **Secrets** — `EMDASH_ENCRYPTION_KEY` not set on staging; not needed until plugin secrets are used.
5. **Production deployment and custom domain** — done: Worker `greenmohawklabs` at both the workers.dev URL and `https://greenmohawklabs.com`, with its own resources, encryption key, setup and Resend SMTP (operator-verified Send Test). An earlier failed attempt used a mistyped domain and briefly disabled workers.dev; it was restored before the corrected deploy. Passkeys are still bound to the workers.dev host: in Settings → General use **Change domain** to `greenmohawklabs.com`, then **Continue on greenmohawklabs.com** and register a passkey there (or sign in via email link). The "Staging" badge is EmDash's noindex visibility state; **Go live** under Site Status is operator-only and not access control.
6. **Production email** — Resend SMTP configured and tested by the operator in production Settings → Email.

## Files changed

Modified: `wrangler.jsonc`, `package.json`, `docs/PROGRESS.md`, `docs/history/DEVELOPMENT_LOG.md`.
Added: `scripts/make-staging-config.mjs`, `docs/PHASE_4_RUNBOOK.md`, this report.

## Final checks

`npm run typecheck` → 0 diagnostics; `npm run build` → complete. Registered tests unchanged from Phase 3 (access 6/6, privacy fixtures 15/15, loaders 1/1). No live SQLite file was modified while a server ran; no real content was published; no secret was printed or committed.
