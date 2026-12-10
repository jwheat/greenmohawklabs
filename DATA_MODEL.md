# Logical content model

This is a proposed logical schema, not a claim about exact EmDash field names or types. Map to native fields where possible; document deviations. Use stable machine values and human labels. Native IDs, slug, publication state, timestamps and revision history should not be duplicated unnecessarily.

## Experiments (experiments)
| Field | Logical type | Required/default |
|---|---|---|
| title | text | required |
| slug | native slug | required, unique |
| experiment_number | nonnegative integer | required, unique; 0 valid; display EXP-000 |
| tagline | text | optional |
| summary | text | required for public release |
| description | rich text | optional |
| cover_image | media | optional |
| lifecycle | enum | spark |
| visibility | enum | private |
| technologies | taxonomy or list | optional |
| repository_url | URL | optional |
| live_url | URL | optional |
| featured | boolean | false |
| started_on | date | default today if supported |

Lifecycle: spark, concept, experimenting, building, released, dormant, failed_successfully. No forced transitions. Number allocation must avoid collisions; manual unique number acceptable initially. Visibility: private/public, independent of native draft/scheduled/published state.

## Entries (entries)
| Field | Logical type | Required/default |
|---|---|---|
| title | text | optional if native permits |
| slug | native slug | unique; generated if possible |
| experiment | relationship | optional; one experiment per entry |
| entry_type | enum | lab_log |
| content | rich text | required for publication |
| summary | text | optional |
| cover_image | media | optional |
| visibility | enum | private |
| tags | native taxonomy | optional |
| featured | boolean | false |
| entry_date | datetime | default now |

Types: lab_log, eureka, concept, tutorial, case_study, architecture, release, retrospective. If title required, use a generated neutral title such as Lab Log — YYYY-MM-DD HH:mm, with unique slug. Capture should require minimal typing; permit incomplete drafts where CMS allows. Store timestamps consistently; display readable local dates. One experiment has many entries. Standalone entries allowed. Prevent dangling relationships; prefer restricting deletion or explicit reassignment rather than silently making children public.

## Public visibility policy
Experiment visible iff native state is published and visibility is public. Entry visible iff native state is published, visibility is public, and either no parent is assigned or parent is publicly visible. A broken reference is not equivalent to no parent. Scheduled items remain hidden until native publication occurs. Unknown values deny access. Featured status never overrides privacy.

| Parent | Entry state | Entry visibility | Public? |
|---|---|---|---|
| none | published | public | yes |
| public + published | published | public | yes |
| private + published | published | public | no |
| public + draft | published | public | no |
| public + published | draft | public | no |
| public + published | published | private | no |
| missing reference | published | public | no |

Changing a parent to public can reveal already-published public children; warn operator and show affected count if feasible, otherwise document manual review before change. Default private prevents accidental exposure. Admin access is distinct from public visibility. Test media and all native endpoints as described in ARCHITECTURE.md.

## Queries
Global feed: visible entries ordered entry_date descending, stable ID tie-breaker. Experiment journal: visible associated entries chronological ascending. Workbench: tutorial, architecture, case_study. Releases: visible released experiments and release entries. Featured: visible featured records only. Paginate as needed. Preserve native Pages for About; default Posts can remain unused until reviewed.
