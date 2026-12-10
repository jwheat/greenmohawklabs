/**
 * Public-only loaders. Every public surface must use these helpers so the
 * access policy is enforced in one place rather than in templates.
 */
import { getEmDashCollection } from "emdash";

import { resolveAccess, type ParentState } from "./access.ts";
import { resolveParentState } from "./parent-adapter.ts";
import { entrySubject, experimentSubject, type NativeEntry } from "./public-content.ts";

export const PROJECT_COLLECTIONS = ["experiments", "entries"] as const;
export type ProjectCollection = (typeof PROJECT_COLLECTIONS)[number];

export function isProjectCollection(value: string): value is ProjectCollection {
	return (PROJECT_COLLECTIONS as readonly string[]).includes(value);
}

/** Published entries that also pass the project access policy. */
export async function loadPublicEntries(
	collection: ProjectCollection,
	db: unknown,
	limit = 2000,
): Promise<NativeEntry[]> {
	const { entries } = await getEmDashCollection(collection, {
		status: "published",
		limit,
	});
	const visible: NativeEntry[] = [];
	for (const entry of entries) {
		const native = entry as unknown as NativeEntry;
		const parent: ParentState =
			collection === "entries" ? await resolveParentState(db, native.id) : { kind: "none" };
		const subject =
			collection === "entries"
				? entrySubject(native, parent)
				: experimentSubject(native);
		if (resolveAccess(subject) === "public") visible.push(native);
	}
	return visible;
}
