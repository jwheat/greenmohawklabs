# Phase 2: Native MCP and editorial integration

## Mission

Prove that Green Mohawk Labs can accept useful agent-authored drafts through native EmDash MCP, without weakening Phase 1 privacy or requiring custom infrastructure.

## Orientation

Read root `AGENTS.md` first, then `docs/PROGRESS.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/MEDIA_POLICY.md`, and Phase 1 decisions and report under `docs/decisions/` and `docs/reports/`. Inspect the actual repository and working tree. Historical reports are evidence, not current instructions. Reconcile discrepancies before implementation. Preserve operator content and unrelated changes.

Phase 1 is implemented and accepted. The operator verified native creation, draft persistence and reverse relationship display using EXP-000 (Green Mohawk Labs) and its entry The Laboratory Awakens. Documentation housekeeping is complete. Verify actual repository state rather than assuming it.

## 1. Harden the foundation

- Inspect installed and locked EmDash packages. Pin EmDash and directly used EmDash integration packages to their verified compatible installed versions (expected 1.7.1); do not upgrade unrelated dependencies. If versions differ, report before changing them.
- Document the internal parent adapter dependency and mandatory privacy regression tests for upgrades.
- Run baseline tests, typecheck and build. Confirm local dev server and D1 target. Do not modify live SQLite directly while the server is running.

## 2. Establish agent identity

- Inspect native MCP discovery, authentication, tools and permissions against the installed version. Confirm actual OpenCode configuration and secret handling rather than assuming a plugin or config syntax.
- Ask the operator to create a dedicated, expiring Contributor credential with the narrowest supported scopes needed for draft work. Use a dedicated Contributor identity where supported. Never request an Admin credential for routine agent authoring.
- Pause for operator participation if needed. The operator supplies the credential locally through an appropriate secret mechanism, not in chat, tracked configuration, command history or documentation. Never print tokens, authorization headers or secret-bearing responses. Verify ignore rules and tracked config without exposing values.
- Preserve existing documentation MCP configuration. Document a sanitized connection example and revocation/rotation procedure. No production credentials or deployment.
- Confirm unauthenticated requests are denied and authenticated discovery works. Explicitly document that Contributor may read all drafts; it is a trusted editorial role, not a confidentiality boundary between agents. Do not claim per-experiment authorization unless proven.

## 3. Prove native editorial capabilities

Discover and test actual supported operations using MCP, not direct SQL or a REST substitute masquerading as MCP:

- List and read experiments, including locating existing EXP-000 without creating a duplicate.
- Create a private draft entry, update its content, and associate it with EXP-000 using the native relation.
- Verify entry type, association_type, access, entry_date, title/slug and supported taxonomy operations. Verify the result through the admin interface or supported read API.
- Verify relationship cardinality and behavior on inconsistent associations. Preserve fail-closed read enforcement. Report unsupported operations and consider write validation only as a separately justified change.
- Use neutral generated titles/slugs for titleless notes where required and explicit dates; preserve backdated observations.
- Verify harmless media upload and retrieval if supported and operator-approved. Native media is public-safe only; never upload confidential material or imply private entries protect attachments.
- Confirm OpenCode Browse capabilities before relying on it. Use it for local UI verification if available, without exposing credentials or using the operator's session for Contributor permission tests.

## 4. Verify security boundaries

Use an isolated disposable runtime/database with synthetic, non-sensitive fixtures for publication and destructive tests. Do not publish or change access on the operator's real EXP-000 or existing entry. Obtain approval before creating persistent test content, changing runtime bindings, or restarting the operator's server. Keep backups and distinguish fixture data from real content.

- Test actual Contributor attempts to publish/schedule or otherwise bypass publication restrictions using supported interfaces; verify resulting persisted status, not just response codes. No real content publication. Confirm relevant REST permissions as well as MCP.
- Test authenticated preview generation and use, including valid signed tokens if safely obtainable in the isolated environment. Project preview routes must not bypass policy. If a valid token cannot be tested, report the gap rather than claiming a pass.
- Exercise populated HTTP runtime fixtures for public/private/restricted, draft/published, standalone/linked, missing/broken/unpublished/private/restricted parent, inconsistent association and unknown access. Check direct URLs where implemented, lists, native search, sitemap, REST, preview, response bodies, metadata and cache headers. Verify public-to-private transitions and restricted metadata allowlisting, including explicitly safe tagline only.
- Public project detail/list routes may not exist yet. Record unimplemented surfaces as deferred to Phase 3, not successful 404 privacy tests. Do not build the frontend in this phase merely to satisfy a test.
- Verify media reachability with a harmless fixture and document the public exposure. Do not treat the media process policy as technical enforcement.
- Keep Cloudflare edge caching and deployed transition tests as Phase 4 gates. Local no-store headers are not proof of edge behavior.
- Stop and report any privacy bypass or privilege escalation. Do not work around a failed check by weakening access controls.

## 5. Establish the capture workflow

Create `docs/agents/LAB_CAPTURE.md`, a reusable, agent-agnostic instruction suitable for other projects. It should explain how to identify the correct experiment, capture a Spark or development log, distinguish observed facts from hypotheses, record useful evidence and dates, and create/update a private draft through native MCP. Never publish, never include secrets or sensitive media, never invent results, and ask when experiment identity is ambiguous. Support standalone entries and short observations without requiring a full article. Avoid duplicate entries on retries; use stable identifiers or read-before-create where supported. Report unsupported capabilities and provide a manual editorial fallback rather than building a custom service.

## 6. First genuine agent-authored entry

After permission and capability checks pass, create one real private draft Lab Log under existing EXP-000 via native MCP, with operator approval. Suggested title: Giving the Laboratory Its First AI Research Assistant. Describe verified Phase 2 findings, limitations and actual discoveries. Preserve The Laboratory Awakens unchanged. Verify the new entry is visible in admin, correctly linked and still a draft. Do not import the entire backlog yet.

## Acceptance and handoff

- Native MCP connection and actual tool capabilities documented, including limitations.
- Dedicated Contributor draft creation/update/relationship proof and publication denial verified.
- Authenticated preview and populated runtime checks performed where applicable; remaining gaps explicitly assigned to Phase 3 or 4, or identified as blockers.
- Harmless media test performed or explicitly blocked with reason.
- Existing regression suites pass: `node --test tests/access.test.mjs`, `node tests/privacy-fixtures.mjs`, `npm run typecheck`, `npm run build` (verify current scripts first).
- Reusable capture instructions and one genuine private draft verified.
- Update `docs/PROGRESS.md` as authoritative current state; append historical details to `docs/history/DEVELOPMENT_LOG.md`; reconcile architecture, data model and implementation plan only where findings require it. Create `docs/reports/PHASE_2_REPORT.md` with exact sanitized commands, evidence, test outcomes, files changed, unresolved risks and GO/CONDITIONAL GO/NO-GO recommendation. Record new architectural decisions under `docs/decisions/` only if needed.
- Keep documentation out of the root except AGENTS.md and README.md. Update active references and verify them.
- Subagents may investigate independent areas; avoid overlapping writes, uncontrolled delegation and credential sharing.
- No frontend styling, custom MCP server, production deployment, DNS, paid resources, real content publishing, or bulk backlog import. Do not commit or push without explicit operator approval.

If blocked by operator credentials, unsupported MCP operations or a privacy failure, report precisely what is needed and leave a resumable handoff. Never substitute a simulated success for an authenticated test.
