# Logical content model

This is the logical content model mapped to EmDash v1.7.1 native fields, reconciled with the operator-approved Phase 1 decisions in `decisions/PHASE_1_DECISIONS.md`. Native IDs, slug, publication state, timestamps and revision history are not duplicated. `access` and `association_type` are project-owned fields because native publication status and native reference resolution cannot express project privacy. The canonical schema source is `seed/seed.json`.

## Experiments (`experiments`)

| Field | Native type | Required / default |
|---|---|---|
| title | `string` | required |
| slug | native slug | unique; generated from title |
| experiment_number | `integer` | required, unique; 0 valid; display `EXP-000` |
| tagline | `string` | optional; used in restricted metadata only if explicitly public-safe |
| summary | `text` | required for public release |
| description | `portableText` | optional |
| cover_image | `image` | optional; public-safe media only |
| lifecycle | `select` | `spark` |
| access | `select` | `public` / `private` / `restricted`; default `private`, indexed |
| technologies | native taxonomy bound to `experiments` | optional |
| repository_url, live_url | `url` | optional |
| featured | `boolean` | default false |
| started_on | `datetime` | no dynamic default; set explicitly (static default only) |

Lifecycle values: `spark`, `concept`, `experimenting`, `building`, `released`, `dormant`, `failed_successfully`. No forced transitions. Number allocation avoids collisions; manual unique number is acceptable initially.

## Entries (`entries`)

| Field | Native type | Required / default |
|---|---|---|
| title | `string` | optional in draft; a neutral `Lab Log — YYYY-MM-DD HH:mm` title/slug is generated before publishing a titleless observation |
| slug | native slug | unique; generated from title or neutral fallback |
| experiment | native `reference` bound to the `experiment_entries` relation, child side | optional; `maxParentsPerChild: 1` |
| association_type | `select` | `standalone` / `experiment`; default `standalone` |
| entry_type | `select` | `lab_log`, `eureka`, `concept`, `tutorial`, `case_study`, `architecture`, `release`, `retrospective` |
| content | `portableText` | required for public publication |
| summary | `text` | optional |
| cover_image | `image` | optional; public-safe media only |
| access | `select` | `public` / `private` / `restricted`; default `private`, indexed |
| tags | native taxonomy bound to `entries` | optional |
| featured | `boolean` | default false |
| entry_date | `datetime` | retained for backdated observations; no dynamic default, set explicitly |

The single native relation `experiment_entries` joins `experiments` (parent) to `entries` (child) with `maxParentsPerChild: 1` and unlimited children. Both sides are bound: `experiment` on entries (child side, one parent) and `entries` on experiments (parent side, many children). Native IDs, status and timestamps are used directly; no duplicated project copies.

Draft-state note (EmDash 1.7.1): while records are drafts, each record's draft revision keeps its own `_references` snapshot, so the two sides are temporarily stored twice. The published/live state is a single authoritative edge row in `_emdash_content_references`. An admin edit on one side normally updates both snapshots, but a removal on the child was observed **not** to propagate to the parent draft revision; verify the opposite side after any draft-side relation edit and reconcile in the admin before publishing. Native MCP cannot set relation fields at all, so agents must use the admin fallback. See `reports/PHASE_2_REPORT.md`.

## Access and relationship policy

Native `draft` / `scheduled` / `published` status is an **additional** safeguard, not the privacy control. Project access is `public`, `private` or `restricted`; default private, unknown or missing values deny.

- **Public** entry: native `published`, `access === "public"`, and a consistent association — either `standalone` with no parent link, or `experiment` with a valid published public parent. Broken, deleted, unpublished, private, restricted, inconsistent or unresolved parents deny.
- **Private** entry: 404 for anonymous visitors.
- **Restricted** entry: safe 403 containment notice for anonymous visitors. The only exposed metadata is title, slug, experiment number where applicable, and explicitly public-safe tagline. Never expose body, SEO description, embedded media, hydration data, references or child entries.
- Unpublished entries: 404 outside authorized editorial workflows.
- Featured never overrides access.

Restricted metadata allowlist is an implementation default for operator review.

| Association | Parent | Entry status | Entry access | Public? |
|---|---|---|---|---|
| standalone | none | published | public | yes |
| experiment | published + public | published | public | yes |
| experiment | published + private | published | public | no |
| experiment | published + restricted | published | public | no |
| experiment | draft / scheduled | published | public | no |
| experiment | missing / deleted / broken / unresolved | published | public | no |
| standalone | parent link present (inconsistent) | published | public | no |
| experiment | no parent link (inconsistent) | published | public | no |
| any | any | draft / scheduled | public | no |
| any | any | published | private | no (404) |
| any | any | published | restricted | no (403 notice only) |
| any | any | published | unknown / missing | no (deny) |

A parent becoming public can reveal already-public children; the operator must review affected children before the change. Public caches must not retain responses that predate an access change; use `no-store` where needed.

## Queries

Global feed: visible entries ordered `entry_date` descending with stable ID tie-breaker. Experiment journal: visible associated entries chronological ascending. Workbench: `tutorial`, `architecture`, `case_study`. Releases: visible released experiments and release entries. Featured: visible featured records only. Paginate as needed. Preserve native Pages for About; default Posts remain unused until reviewed. Experiments and entries are excluded from native search/suggestion indexing and from the native sitemap; project routes enforce the access policy.
