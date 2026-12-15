/**
 * Public-only loaders. Every public surface must use these helpers so the
 * access policy is enforced in one place rather than in templates.
 */
import { getEmDashCollection, getRequestContext } from "emdash";

import { resolveAccess, type ParentState } from "./access.ts";
import { resolveParentState } from "./parent-adapter.ts";
import { entrySubject, experimentSubject, type NativeEntry } from "./public-content.ts";

export const PROJECT_COLLECTIONS = ["experiments", "entries"] as const;
export type ProjectCollection = (typeof PROJECT_COLLECTIONS)[number];

export function isProjectCollection(value: string): value is ProjectCollection {
	return (PROJECT_COLLECTIONS as readonly string[]).includes(value);
}

/**
 * Anonymous public pages do not receive `locals.emdash.db` — EmDash puts the
 * request-scoped database on the public request context instead. API routes
 * (including our sitemaps) still have `locals.emdash.db`.
 */
export function publicRequestDb(): unknown | null {
	const context = getRequestContext() as { db?: unknown } | undefined;
	return context?.db ?? null;
}

/** Site loaders expose the slug as `id`; relations join on the database ULID. */
export function nativeDatabaseId(entry: NativeEntry): string {
	return typeof entry.data.id === "string" ? entry.data.id : entry.id;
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
		// The adapter joins on `ec_entries.id` (the database ULID). Site entries
		// expose the slug as `entry.id`, so the ULID must come from `data.id`.
		const parent: ParentState =
			collection === "entries"
				? await resolveParentState(db, nativeDatabaseId(native))
				: { kind: "none" };
		const subject =
			collection === "entries"
				? entrySubject(native, parent)
				: experimentSubject(native);
		if (resolveAccess(subject) === "public") visible.push(native);
	}
	return visible;
}
