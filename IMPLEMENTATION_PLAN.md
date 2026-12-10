# Implementation plan

Work in small verified milestones. Do not start frontend until feasibility gate passes. Each phase ends with tests, PROGRESS.md update and a concise handoff. Ask before destructive actions, production deployment or scope expansion.

## 0 — Reconnaissance (first assignment)
Inspect existing project and installed version. Confirm clean working baseline, dev command, schema tooling, native fields, relationships, media, auth, MCP and public API exposure. Identify supported reproducible schema approach. Record findings, exact commands, constraints and proposed mappings. Acceptance: existing admin and frontend still run; no destructive changes; feasibility risks identified.

## 1 — Content model and privacy proof
Implement version-controlled experiments/entries schema via supported tooling; preserve existing Pages/Posts. Create disposable EXP-000 and standalone/associated entries in local environment. Verify editor, relationship selection, draft/publish, title fallback and taxonomy. Implement shared server-side visibility enforcement and address native API/media exposure. Test every DATA_MODEL truth-table row, direct URL, list, search, sitemap/feed if present, preview, API, media and cache transitions. Acceptance: reproducible initialization, non-destructive evolution path, privacy tests pass. If blocked, stop and report options before proceeding.

## 2 — Agent publishing proof
Configure native MCP locally with operator participation for credentials. Verify list/create/update draft, association and media if supported. Verify agent cannot publish or access unauthorized content. Create a draft lab log for EXP-000. Acceptance: agent-created draft appears in admin, operator can edit/publish, credentials not committed. If native permissions inadequate, document restricted alternative; no public exposure.

## 3 — Public frontend
Implement DESIGN.md tokens, responsive navigation, homepage, experiment index/detail, entry index/detail, Workbench, Releases, About and 404. Reuse shared queries and safe native renderer. Include code blocks, images, empty states, pagination where needed. Add metadata and sitemap only for visible content. Acceptance: mobile/desktop, keyboard and contrast checks; no broken links; privacy regression tests pass; native admin unchanged.

## 4 — Staging and production
Verify Cloudflare bindings, migrations, secrets, R2 access policy, auth, backup/restore and deployment commands. Deploy staging only with approval; run smoke and privacy tests against deployed runtime. Review sample content and remove throwaway posts only with approval. Obtain explicit approval for production and DNS. Acceptance: public site works, admin protected, draft MCP works, private content inaccessible, rollback documented.

## Later / not MVP
Custom quick-capture UI only if native editor proves too cumbersome; CLI wrapper, voice/email capture, AI editing, subscriptions, RSS enhancements, automated journals, product marketplace. Record ideas without implementing them prematurely.
