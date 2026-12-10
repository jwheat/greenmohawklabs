# Native EmDash MCP — local setup and credential handling

Status: connection pattern documented; authenticated draft proof requires an operator-created Contributor credential (Phase 2). No credential, token or secret is stored in this repository. All examples use placeholders.

## Verified facts (installed EmDash 1.7.1, 2026-12-10)

- `emdash` and `@emdash-cms/cloudflare` are installed and pinned at `1.7.1` in `package.json` and `package-lock.json`.
- The site MCP server is native, enabled by default, and mounted at `POST /_emdash/api/mcp` (stateless Streamable HTTP; `GET`/`DELETE` return 405). It is disabled only with `mcp: false` in the Astro integration, which is **not** set here.
- Authentication is Bearer-only. Session cookies do not authenticate MCP. Supported flows: OAuth 2.1 Authorization Code with PKCE (interactive), personal access tokens (`ec_pat_` prefix, created in the admin), and OAuth 2.0 Device Authorization (`emdash login`).
- Anonymous probe of `POST /_emdash/api/mcp` returned `401` `NOT_AUTHENTICATED` with `WWW-Authenticate: Bearer resource_metadata="http://localhost:4321/.well-known/oauth-protected-resource"`. Discovery at `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server/_emdash` returned 200 with the live scope list.
- Role permissions come from `@emdash-cms/auth`: Contributor (20) has `content:read_drafts`, `content:create`, `content:edit_own_drafts` and `media:upload`; publishing (`content:publish_own`) starts at Author (30). **A Contributor cannot publish through MCP or REST.** This is native enforcement, not a project convention.
- The live local D1 contained zero API tokens and zero OAuth tokens at the time of verification.
- Scope and role are both checked: a scope never grants a permission the user's role lacks. `tools/list` is authoritative for input schemas; call it before building tool requests.

## Least-privilege credential requested from the operator

A dedicated, expiring **Contributor** identity (never an Admin credential for routine authoring), scoped only to what draft work needs:

| Scope | Why |
| --- | --- |
| `content:read` | Locate and read experiments/entries (including drafts via the Contributor role) |
| `content:write` | Create and update owned drafts |
| `media:read`, `media:write` | Only if the harmless media test is approved; omit otherwise |

Do **not** request `admin`, `schema:*`, `settings:*`, `taxonomies:manage`, `menus:manage` or `transfer:*`. Draft reading of **all** drafts is inherent to the trusted Contributor role; it is not a per-experiment confidentiality boundary. No per-experiment authorization is claimed.

## Sanitized connection example

OpenCode v2.2.7 is installed. Global config holds only `service.json`; there is no `opencode.json` and `opencode mcp list` reported no servers. Add the site server locally (no secret in the command):

```sh
opencode mcp add gml-site --url http://localhost:4321/_emdash/api/mcp
opencode mcp list
```

Remote MCP uses OAuth by default. If the connection reports that sign-in is needed, the operator signs in from the user-facing MCP interface (`/mcps`, select `gml-site`), choosing the Contributor identity and clearing unneeded scopes before approving. OAuth credentials are stored outside the OpenCode config, so nothing secret enters a tracked file.

If a personal access token is used instead (only when OAuth is unavailable or explicitly required), use an environment substitution rather than a literal value:

```sh
# placeholder only — operator exports the real value locally, outside git and chat
export EMDASH_SITE_MCP_TOKEN='<operator-supplied-token>'
opencode mcp add gml-site --url http://localhost:4321/_emdash/api/mcp \
  --header 'Authorization=Bearer {env:EMDASH_SITE_MCP_TOKEN}'
```

Never paste a token into chat, a tracked config, a seed, a doc, or a shell history entry. `.env`, `.env.*`, `.dev.vars*` and `uploads/` are ignored; verify with `git ls-files` before and after. Print only key names or redacted lengths when inspecting config.

## Existing documentation MCP configuration — preserve

The documentation MCP server is already configured and must not be removed or altered:

- `.mcp.json` → `mcpServers["emdash-docs"]`, `type: http`, `url: https://docs.emdashcms.com/mcp`
- `.cursor/mcp.json` → same server under `mcpServers`
- `.vscode/mcp.json` → same server under `servers`

The site MCP server (`gml-site`) is a separate, additional entry.

## Revocation and rotation

1. Revoke in EmDash admin (Settings → API tokens / OAuth connections) or disable the dedicated Contributor user; existing sessions/tokens stop working immediately on the next request.
2. Remove the client registration: `opencode mcp remove gml-site` (or edit only the `gml-site` entry, preserving `emdash-docs`).
3. Clear any local environment variable used for a header-based token; rotate the operator-side value rather than reusing it.
4. Re-check `git status` and `git ls-files` so no secret-bearing file is staged.
5. Record the rotation date in `docs/history/DEVELOPMENT_LOG.md`; never record the secret itself.

## Scope and limitations

- No production credentials, deployment or DNS changes are in scope for Phase 2.
- Native media is public-safe only; a private/restricted entry does not protect its attachments. See `MEDIA_POLICY.md`.
- Preview tokens are unrevocable bearer capabilities and are gated in project code; authenticated preview behavior is still unverified.
- `content_*` tools accept IDs or slugs; use `content_get` first to obtain the opaque `_rev` before `content_update`, since a stale `_rev` conflicts.
- A Contributor cannot publish, schedule, change schema/settings, manage taxonomies/menus, or export/import the site. Attempts fail with `INSUFFICIENT_SCOPE` or `INSUFFICIENT_PERMISSIONS`; verify persisted status, not just a response code. Verified in Phase 2 on an isolated copy.
- **No relation tool.** Reference fields are storage-less; `content_create`/`content_update` reject `experiment` in `data` and expose no `references` argument. Linking an entry to an experiment must be done in the native admin editor. Draft links live in the draft revision's `_references`; the live reference table only reflects published edges.
- `schema_get_collection` requires `schema:read` (Editor+) and `taxonomy_create_term` requires the Editor role, so neither is available to a Contributor.
- In local dev, the built-in console email provider logs invitations to `.astro/dev.log` instead of delivering mail; EmDash 1.7.1 has no pending-invitation list UI. The logged link is a bearer secret: read it locally, never paste it into chat or docs.

## Reference

- MCP Server Reference: https://docs.emdashcms.com/reference/mcp-server/
- AI Tools (roles/permissions): https://docs.emdashcms.com/guides/ai-tools/
- Authentication (roles): https://docs.emdashcms.com/guides/authentication/
- OpenCode MCP configuration: https://opencode.ai/docs/mcp-servers/
