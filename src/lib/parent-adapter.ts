/**
 * Minimal adapter for the one fact native public APIs cannot provide: whether
 * an entry has a parent edge whose target is unpublished, deleted or otherwise
 * unavailable. Public reference resolution silently drops such targets.
 *
 * Version coupling: this reads EmDash v1.7.1 internal tables
 * `_emdash_relations`, `_emdash_content_references` and `ec_*`. Re-verify after
 * any EmDash upgrade. Nothing outside this module reads those tables.
 */

import type { ParentState } from "./access.ts";

export const RELATION_SLUG = "experiment_entries";

/** Same projection used by the runtime query and by the disposable-DB tests. */
export const PARENT_EDGE_SQL = `
SELECT r.parent_group AS parent_group,
       p.id AS parent_id,
       p.status AS parent_status,
       p.access AS parent_access,
       p.deleted_at AS parent_deleted_at
FROM _emdash_content_references AS r
JOIN ec_entries AS c ON c.translation_group = r.child_group
JOIN _emdash_relations AS rel ON rel.id = r.relation_id
LEFT JOIN ec_experiments AS p ON p.translation_group = r.parent_group
WHERE rel.slug = @relationSlug AND c.id = @childId
ORDER BY r.sort_order ASC
LIMIT 1` as const;

export interface ParentEdgeRow {
	parent_group: string;
	parent_id: string | null;
	parent_status: string | null;
	parent_access: string | null;
	parent_deleted_at: string | null;
}

/** Pure mapping from an internal edge row to a fail-closed ParentState. */
export function mapParentEdge(row: ParentEdgeRow | null | undefined): ParentState {
	if (!row) return { kind: "none" };
	if (!row.parent_id || row.parent_deleted_at) return { kind: "deleted" };
	if (row.parent_status !== "published") return { kind: "unpublished" };
	if (row.parent_access === "public") {
		return { kind: "valid", status: row.parent_status, access: row.parent_access };
	}
	if (row.parent_access === "private") return { kind: "private" };
	if (row.parent_access === "restricted") return { kind: "restricted" };
	return { kind: "unknown" };
}

/** Minimal shape of the EmDash-provided Kysely handle (`locals.emdash.db`). */
interface MinimalDb {
	selectFrom(table: string): any;
}

/**
 * Resolve the authoritative parent state for an entry id.
 * Returns `{ kind: "none" }` only when no edge exists at all.
 */
export async function resolveParentState(
	db: unknown,
	childId: string,
): Promise<ParentState> {
	const kdb = db as MinimalDb;
	const row = (await kdb
		.selectFrom("_emdash_content_references as r")
		.innerJoin("ec_entries as c", "c.translation_group", "r.child_group")
		.innerJoin("_emdash_relations as rel", "rel.id", "r.relation_id")
		.leftJoin("ec_experiments as p", "p.translation_group", "r.parent_group")
		.select([
			"r.parent_group as parent_group",
			"p.id as parent_id",
			"p.status as parent_status",
			"p.access as parent_access",
			"p.deleted_at as parent_deleted_at",
		])
		.where("rel.slug", "=", RELATION_SLUG)
		.where("c.id", "=", childId)
		.orderBy("r.sort_order", "asc")
		.executeTakeFirst()) as ParentEdgeRow | undefined;
	return mapParentEdge(row);
}
