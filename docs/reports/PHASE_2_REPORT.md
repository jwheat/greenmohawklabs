# Phase 2 report — native MCP and editorial integration

Date: 2026-12-10
Authority: `../agents/PHASE_2_PROMPT.md`. Phase 1 is implemented and accepted. No Phase 3 work was started. No credential value, bearer token, authorization header or secret appears in this report; all commands are sanitized.

## Status and recommendation

**CONDITIONAL GO.** Native MCP was connected with a dedicated Contributor identity, and the requested draft workflow, publication denial, harmless media test, authenticated preview test and populated runtime fixtures were performed. Conditions carried forward: the experiment link was set in the admin because native MCP cannot set reference fields; public project detail/list routes and the restricted 403 notice are deferred to Phase 3; Cloudflare edge-cache behaviour and deployed access-change transitions remain Phase 4 gates. No content was published, no real content access was changed, no production deployment/DNS/paid resource was touched, and no commit was made.

## 1. Foundation hardening

- Installed and locked versions were verified as `emdash` 1.7.1 and `@emdash-cms/cloudflare` 1.7.1. `package.json` previously used caret ranges (`^1.7.0`); both were pinned to exact `1.7.1` in `package.json` and the root entry of `package-lock.json`. No unrelated dependency was upgraded. `npm ls emdash @emdash-cms/cloudflare --depth=0` → both `1.7.1`.
- `../ARCHITECTURE.md` now contains a mandatory upgrade checklist: pin versions, re-inspect `src/lib/parent-adapter.ts` coupling to 1.7.1 internals, re-run both privacy suites before any other check, re-probe gates, log the result.
- Dev server confirmed at `http://localhost:4321` and D1 target `.wrangler/state/v3/d1/miniflare-D1DatabaseObject/e7352547963de7050bd7d94658afc4fe78b61811b7815da12d90be8e863abf4d.sqlite`. No live SQLite file was modified while the server ran.

Baseline (before credential work): `node --test tests/access.test.mjs` 6/6; `node tests/privacy-fixtures.mjs` 15/15; `npm run typecheck` 0 errors/warnings/hints (21 files); `npm run build` complete. Final re-run after all Phase 2 work produced the same results.

## 2. Agent identity and connection

- Native MCP is `POST /_emdash/api/mcp` (stateless Streamable HTTP, bearer-only). Anonymous `initialize` returned `401 NOT_AUTHENTICATED` with `WWW-Authenticate: Bearer resource_metadata=...`; `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server/_emdash` returned 200 with the live scope list.
- OpenCode v2.2.7 (service API reports 2.3.0) had no `opencode.json`, no MCP servers, and only `service.json` in global config. `gml-site` was added with `opencode mcp add gml-site --url http://localhost:4321/_emdash/api/mcp` and connected after operator `/mcps` OAuth sign-in. No shell `opencode mcp auth` was used.
- The OAuth token was issued with exactly `["content:read","content:write","media:read","media:write"]`, `client_type: mcp`, and belongs to the dedicated Contributor user (`assistant@greenmohawglabs.com`, role 20). `opencode mcp list` → `✓ gml-site connected`.
- Existing docs MCP configuration in `.mcp.json`, `.cursor/mcp.json` and `.vscode/mcp.json` was preserved unchanged. `opencode.json` contains only server type/URL values, no secret.
- Sanitized connection example, least-privilege scope table, revocation/rotation and limitations are in `../MCP_SETUP.md`.

### Invitation investigation (operator interrupt)

- The first invite was created but for `assistant@greenmohawk.com`, not the intended `assistant@greenmohawglabs.com`. It was persisted in `auth_tokens` as one `invite` row (role 20, expiring 2026-12-17); raw token is not recoverable from D1 because only a hash is stored.
- EmDash's `astro dev` console email provider logs mail to `.astro/dev.log` instead of delivering it; the handler replies "Invite sent" when that provider is active. EmDash 1.7.1 has no pending-invitation list API or UI. Server stdout/stderr was redirected to gitignored `.astro/dev.log`, so the link was locally recoverable there. No link value was printed or transmitted.
- The operator re-invited the correct address, used the logged link, created a passkey and completed `/mcps` sign-in. No SMTP/provider was configured; that is a Phase 4 concern.

## 3. Native editorial capabilities (live Contributor session)

| Capability | Result |
| --- | --- |
| `content_list` experiments/entries | 1 experiment, 1 (then 2) entries; draft records visible — Contributor may read all drafts, a trusted role not a per-experiment boundary |
| `content_get` by slug | EXP-000 located (`experiment_number 0`, slug `green-mohawk-labs`, draft, private); no duplicate created |
| `content_create` draft | Created `giving-the-laboratory-its-first-ai-research-assistant`, id `01M9GNHD82J5R323HWVJTD0DM1`, status draft, `access: private`, `entry_type: lab_log`, `association_type: experiment`, explicit `entry_date`, author = Contributor. Markdown was converted to Portable Text by the native tool |
| `content_update` | Updated summary with fresh `_rev`; version 1 → 2, status/access unchanged. Stale `_rev` is rejected |
| `taxonomy_list` / `taxonomy_list_terms` | Readable; `tag` bound to posts+entries, `technologies` to experiments |
| `schema_get_collection` | Denied: `INSUFFICIENT_SCOPE requires schema:read` (Editor+) |
| `taxonomy_create_term` | Denied: `INSUFFICIENT_PERMISSIONS` (Editor role required) |
| Relation via MCP | **Unsupported.** `data.experiment` rejected: `[VALIDATION_ERROR] Reference fields bound to a relation are set through 'references', not 'data': experiment`. MCP exposes no `references` argument and no relation tool. Reference fields are storage-less (`STORAGELESS_FIELD_TYPES`) |
| Admin fallback | Operator selected EXP-000 in the Experiment field and saved. Live `_emdash_content_references` still shows only the published EXP-000 ↔ "The Laboratory Awakens" edge; the new draft's link is stored in its draft revision `_references.experiment = [01M9GHFV728EAKTC0Z1E1VQCWG]` (version 5). The parent admin view lists only published children, which explains the operator's observation |
| Existing content | "The Laboratory Awakens" unchanged (version 1, draft, private); EXP-000 remains draft/private (operator retitled it to "Green Mohawk Labs (EXP-000)") |

`../agents/LAB_CAPTURE.md` was updated with the reference-field limitation and the admin fallback.

## 4. Security boundaries (isolated disposable runtime)

An isolated project copy was created in an approved temp directory with its own D1 snapshot (no changes to the operator's server, bindings or data). It ran on `http://localhost:4322`; a second MCP server `gml-iso` was connected by operator `/mcps` sign-in. Synthetic fixtures were inserted into the isolated D1 only: 6 experiments, 16 entries, 9 reference edges covering public/private/restricted, draft/published, standalone/linked, missing/broken/deleted/unpublished/private/restricted/unknown parent, inconsistent association and unknown access.

| Check | Result |
| --- | --- |
| `content_publish` on a Contributor draft | `[INSUFFICIENT_PERMISSIONS]`; persisted status remained `draft` |
| `content_schedule` | `[INSUFFICIENT_PERMISSIONS]`; status unchanged |
| `content_create` with `status: "published"` | `[INSUFFICIENT_PERMISSIONS] publishing requires content:publish_own`; no record created |
| `taxonomy_create_term` | `[INSUFFICIENT_PERMISSIONS]`; no term created |
| REST anonymous content list/get | 401 with `private, no-store` |
| Sitemap entries | 200 `private, no-store`; listed only `phase2_standalone_none` and `phase2_assoc_public` (both public); all private/restricted/draft/inconsistent/broken-parent/unknown records absent |
| Sitemap experiments | 200 `private, no-store`; listed only `phase2-exp-public` |
| Native search | Normal query 200 with no project results (no FTS index); explicit `collections=entries` and suggest → 404 |
| Preview generation/use | Valid HMAC tokens were generated locally with the isolated `emdash:preview_secret` and verified by `verifyPreviewToken`. Starter `/posts/welcome?_preview=<valid>` → 200. Project paths with a **valid** token (`/entries/...`, `/experiments/...`) → 404 "Not found" with no fixture data in the body. Anonymous preview-url API → 401 |
| Public-to-private transition | Changing `phase2_assoc_public` to `private` removed it from `/sitemap-entries.xml`; response stayed `private, no-store` |
| Direct project URLs | `/entries/<slug>` and `/experiments/<slug>` → 404 (with `private, no-store` on project paths). These routes are **not implemented**; recorded as Phase 3 deferral, not as a privacy pass |
| Restricted 403 containment notice | Not observable over HTTP because no public project detail route exists; the metadata allowlist is covered by unit tests and is deferred to Phase 3 |
| Media | Harmless 1×1 transparent PNG uploaded through `media_upload`; `media_get` succeeded; anonymous GET of its native URL returned 200 `image/png` (70 bytes). Native media URLs are public regardless of entry `access` — public-safe-only policy is confirmed, not technically enforced |

`docs/MEDIA_POLICY.md` remains the authoritative rule; no confidential media was uploaded.

## 5. Capture workflow and first genuine entry

- `../agents/LAB_CAPTURE.md` is an agent-agnostic procedure: identify the experiment read-before-create, ask when ambiguous, separate observed facts from hypotheses, record evidence and dates, create/update a private draft with explicit title/date, avoid duplicates on retry, never publish or include secrets/sensitive media, and fall back to the native admin editor when MCP lacks a capability.
- One real private draft was created and updated through native MCP (details above), then linked to EXP-000 by the operator in admin. It remains a draft with `access: private`; verified by MCP reads and D1 metadata. No backlog import was performed.

## Unresolved risks and deferred gates

1. **MCP relation gap** — native MCP cannot set reference fields; the admin editor is required. Documented in `../MCP_SETUP.md` and `../agents/LAB_CAPTURE.md`. A write-time hook or admin guidance is a separately justified change, not made here.
2. **No public project routes** — detail/list pages and the restricted 403 notice are Phase 3; current 404s are not evidence of privacy enforcement by those surfaces.
3. **Cloudflare edge caching** and deployed transition tests are Phase 4; local `private, no-store` is not proof of edge behaviour.
4. **Media** remains a process rule (public-safe only); unguessable URLs are not authorization.
5. **Internal-table coupling** — the parent adapter reads 1.7.1 internals; re-verify on upgrade per the new checklist.
6. **Preview tokens** are bearer capabilities; the project gate was tested with a valid local token, but production token handling remains a staging item.
7. **Contributor reads all drafts** — trusted editorial role, not a confidentiality boundary between agents; no per-experiment authorization is claimed.
8. **Invite email** — dev console provider only; production email/provider setup is Phase 4.

## Files changed

Modified: `../../package.json`, `../../package-lock.json`, `../ARCHITECTURE.md`, `../MCP_SETUP.md`, `../agents/LAB_CAPTURE.md`, `../PROGRESS.md`, `../history/DEVELOPMENT_LOG.md`, `../../opencode.json` (added `gml-site`, temporarily added/removed `gml-iso`).
Added: `PHASE_2_REPORT.md`.
Untracked and preserved: `../agents/PHASE_2_PROMPT.md` (operator-provided prompt).
No commit or push was made.

## Final regression commands and results

- `node --test tests/access.test.mjs` → 6/6 pass
- `node tests/privacy-fixtures.mjs` → 15/15 pass, repeat seed verified, temp DB removed
- `npm run typecheck` → 0 errors, 0 warnings, 0 hints (21 files)
- `npm run build` → complete

No authentication value, token, secret or real content was published or deleted. The isolated runtime and its fixtures were created in an approved temp directory and distinguished from real content.
