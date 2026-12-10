# Green Mohawk Labs | Editorial Backlog

> Serious engineering. Unreasonable curiosity.

**Started:** 2026-12-10  
**Status:** Living document  
**Primary experiment:** EXP-000 — Green Mohawk Labs

## Purpose

Capture ideas while they are fresh, without requiring a finished article. A seed can become a short Lab Log, a longer Architecture entry, a Case Study, or a standalone observation. This is an editorial queue, not a publication commitment.

Keep observed facts separate from hypotheses. Preserve useful evidence, avoid publishing credentials or confidential material, and review all entries before publication.

## Entry backlog

### NOTE-001 — The Disposable Developer: Building Software Without Model Loyalty
- **Type:** Architecture
- **Status:** Seed
- **Angle:** Decouple project continuity from any particular coding model. Git preserves implementation state, Markdown preserves project knowledge, acceptance criteria preserve objectives, and humans retain architectural oversight.
- **Evidence:** Green Mohawk Labs agent handoffs; Dinner Dammit handoff workflow.
- **Question:** How much rework does a well-documented handoff actually eliminate?

### NOTE-002 — My AI Just Hired Five Employees
- **Type:** Lab Log
- **Status:** Seed
- **Angle:** Flint spontaneously delegated an independent technical review to five subagents before exhausting its free usage. Hy4 Flash subsequently delegated to three.
- **Evidence:** Operator observations from December 10, 2026; capture screenshots or transcripts if available.
- **Question:** What drives delegation decisions: the model, the harness, the prompt, or some combination?

### NOTE-003 — The Economics of Agentic Development
- **Type:** Case Study
- **Status:** Seed
- **Angle:** Measure the cost of reaching a verified engineering milestone rather than judging models solely by token price or benchmark scores.
- **Possible metrics:** elapsed time, usage cost, interruptions, handoffs, rework, human intervention, verification quality.
- **Caveat:** Actual token counts and costs have not yet been collected.

### NOTE-004 — When AI Reviews AI: The EmDash Experiment
- **Type:** Case Study
- **Status:** Seed
- **Angle:** DeepSeek performed reconnaissance; Hy4 independently reviewed the installed source and running application, identifying 14 corrections and clarifications before implementation.
- **Evidence:** `PROGRESS.md`, `reports/PHASE_0_REVIEW.md`.
- **Follow-up:** Compare the review's recommendations against Phase 1 implementation results. Distinguish source inspection, runtime probes, and untested assumptions.

### NOTE-005 — Beyond Personality: The Agent Operational Matrix
- **Type:** Concept
- **Status:** Seed
- **Related project:** CastOS
- **Angle:** Personality determines who an agent is; operational configuration determines how it works.
- **Candidate attributes:** delegation propensity, maximum concurrent subagents, token budget, autonomy, verification thoroughness, delegated model selection, escalation threshold.
- **Caveat:** Concept only; no implementation implied.

### NOTE-006 — From Norton Commander to Multi-Agent Mission Control
- **Type:** Lab Log
- **Status:** Seed
- **Angle:** The contrast between OpenCode's text-based console and its desktop interface, where individual subagents can be observed in separate tabs. Modern AI meets vintage computing sensibilities.
- **Question:** Which interface works best for focused coding versus orchestration?

### NOTE-007 — Markdown as Model-Independent Memory
- **Type:** Architecture
- **Status:** Seed
- **Angle:** A repository's documentation can provide continuity across sessions, tools and models without depending on proprietary conversation history.
- **Evidence:** `../AGENTS.md`, `PROGRESS.md`, `IMPLEMENTATION_PLAN.md`, `agents/HANDOFF_PROMPT.md` and phase-specific reports.
- **Question:** How do we keep documentation current and prevent contradictory instructions?

### NOTE-008 — Building a Laboratory for Unreasonable Curiosity
- **Type:** Lab Log
- **Status:** Seed
- **Angle:** The origin of Green Mohawk Labs as a creative outlet and experimental engineering workshop, rather than a business-first website or conventional portfolio.
- **Follow-up:** Document the brand, design, experiment lifecycle and eventual launch.

### NOTE-009 — Why We Didn't Write Code on Day One
- **Type:** Retrospective
- **Status:** Seed
- **Angle:** Feasibility-first development: verify schema management, privacy, relationships, media and MCP before investing in frontend styling.
- **Evidence:** Phase 0 reconnaissance, independent review and operator decisions.
- **Follow-up:** Evaluate whether this approach reduced rework after implementation.

### NOTE-010 — The Great Model Relay: DeepSeek, Flint, Hy4 and Beyond
- **Type:** Case Study
- **Status:** In progress
- **Angle:** Follow a real project across interchangeable coding agents, including interruptions and continuation of unfinished work.
- **Evidence:** Agent roster and phase reports below.
- **Follow-up:** Record subsequent handoffs, implementation outcomes and verification results. SubQ is a reserve, not yet an observed participant.

## Observation log

### 2026-12-10 — Spontaneous delegation

Hy4 divided the independent review into three workstreams: public content exposure; MCP and relationship privacy; and remaining review areas. OpenCode Desktop allowed the operator to open each subagent in its own tab. Flint had previously spawned five subagents before hitting a usage limit. The review prompt did not explicitly request delegation. The underlying cause of the delegation behavior remains unverified.

### 2026-12-10 — Agent roster

| Agent | Assignment | Observed outcome |
|---|---|---|
| DeepSeek v4.1 Flash Free | Phase 0 reconnaissance | Completed |
| Flint | Independent review | Five subagents; usage exhausted |
| Hy4 Flash | Independent review; Phase 1 implementation | Review completed; implementation in progress |
| SubQ Savant 1.4 | Reserve | Not yet used; free usage through Dec 13 reported by operator |

### 2026-12-10 — Independent review pays off

Hy4 identified a supported seed-as-code workflow, corrected field mappings and relation assumptions, and refined privacy risks. The review used source inspection and read-only runtime probes. Phase 1 was authorized after operator approval of the remaining architectural decisions. Production privacy and D1 schema application are not yet proven.

## Capture template

```markdown
### NOTE-XXX — Working title
- **Type:** Lab Log / Eureka / Concept / Tutorial / Case Study / Architecture / Release / Retrospective
- **Status:** Seed / In progress / Ready for review / Published / Parked
- **Related experiment:** Optional
- **Angle:** What makes this worth sharing?
- **Evidence:** Files, observations, screenshots or measurements
- **Follow-up:** Open questions or next steps
```

## Maintenance

- Append ideas and observations as they arise; do not require polished prose.
- Preserve stable NOTE identifiers and update status as work progresses.
- Do not invent metrics or promote hypotheses to established findings.
- When MCP integration is verified, migrate selected ideas into native draft Entries, associate them with the appropriate experiment, and record their entry IDs here to avoid duplicates.
- Keep this file in Git until the native capture workflow is reliable. Never publish the entire backlog automatically.
