# Relations cheat sheet

One page for the `experiment_entries` relation. Details and evidence: `reports/PHASE_2_REPORT.md`, `DATA_MODEL.md`, `agents/LAB_CAPTURE.md`.

## The rule

> **Drafts = two notes. Published = one edge.**

- There is **one** native relation with both sides bound: `experiment` on an entry (at most one parent) and `entries` on an experiment (many children).
- While either record is a draft, EmDash 1.7.1 keeps a per-record `_references` snapshot in that record's draft revision. You may see the same link twice.
- Once published, the authoritative state is a single row in `_emdash_content_references`. One link serves both sides.

## Working procedure (admin only)

1. Open the **entry** → field **Experiment** → select the experiment, or open the **experiment** → field **Entries** → select the entry. Do this in the native admin at `/_emdash/admin`.
2. **Save.**
3. Open the **opposite** record and confirm the link appears there too.
4. To unlink, remove it on one side, save, then check the opposite side. If it is still listed, remove it there as well and save again.
5. Before publishing either record, repeat step 3. A stale draft snapshot can become a live edge.

Do not hand-edit SQLite or set both sides in code. Native MCP cannot set reference fields at all (`data.experiment` is rejected; there is no `references` tool) — the admin is the required fallback for agents too.

## Why the opposite side can disagree

EmDash 1.7.1 saves each draft revision independently. In this project we observed an add propagating to both sides, but a removal on the child leaving the parent's draft snapshot stale. This is native behaviour, not project code, and it does not create a published edge by itself.

## Safety net

- The project's read-time policy is fail-closed: a published entry with `association_type: "experiment"` and no valid published public parent is denied. Inconsistent or broken parents never become public.
- The live edge table contains only original published edges until a record is actually published — so a stale draft link has no public effect.
- `access: private` and `draft` status remain separate safeguards; neither is changed by these steps.

## Optional read-only check

If you want to confirm state without trusting the UI, ask an agent to read a copy of the D1 (never the live file while the server runs) and report:

- each record's `status`, `version`, `draft_revision_id`, and the revision's `_references`;
- the rows in `_emdash_content_references`.

Expected after a clean unlink: both revisions show empty experiment/entries arrays for the pair, and the live table has no edge for that entry.
