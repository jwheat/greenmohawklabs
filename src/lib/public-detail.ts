/**
 * Detail-page decisions. Public routes must never decide visibility from a
 * native query alone: the project policy is authoritative on every surface.
 */
import { getEmDashEntry, getEmDashReferences } from "emdash";

import { resolveParentState } from "./parent-adapter.ts";
import {
	decidePublicEntry,
	entrySubject,
	experimentSubject,
	type NativeEntry,
	type PublicDecision,
} from "./public-content.ts";
import { loadPublicEntries, nativeDatabaseId, type ProjectCollection } from "./public-loaders.ts";
import { isPublic, type ParentState } from "./access.ts";

export interface DetailResult {
	decision: PublicDecision;
	native: NativeEntry | null;
	cacheHint?: unknown;
}

export async function decideProjectDetail(
	collection: ProjectCollection,
	slug: string,
	db: unknown,
): Promise<DetailResult> {
	let entry: NativeEntry | null = null;
	let cacheHint: unknown;
	try {
		const result = await getEmDashEntry(collection, slug);
		cacheHint = result.cacheHint;
		if (!result.error && result.entry) entry = result.entry as unknown as NativeEntry;
	} catch {
		return { decision: { outcome: "deny" }, native: null, cacheHint };
	}
	if (!entry) return { decision: { outcome: "deny" }, native: null, cacheHint };

	const parent: ParentState =
		collection === "entries"
			? await resolveParentState(db, nativeDatabaseId(entry))
			: { kind: "none" };
	const subject =
		collection === "entries" ? entrySubject(entry, parent) : experimentSubject(entry);
	return { decision: decidePublicEntry(subject, entry), native: entry, cacheHint };
}

/** The entry's experiment, only if the parent is visible under project policy. */
export async function visibleParentExperiment(entry: NativeEntry): Promise<NativeEntry | null> {
	try {
		const { entries } = await getEmDashReferences(
			"entries",
			nativeDatabaseId(entry),
			"experiment",
		);
		const reference = entries[0];
		if (!reference) return null;
		const result = await getEmDashEntry("experiments", reference.id);
		if (result.error || !result.entry) return null;
		const experiment = result.entry as unknown as NativeEntry;
		return isPublic(experimentSubject(experiment)) ? experiment : null;
	} catch {
		return null;
	}
}

/** Visible entries attached to an experiment, in journal (ascending) order. */
export async function visibleJournal(
	experiment: NativeEntry,
	db: unknown,
): Promise<NativeEntry[]> {
	if (!isPublic(experimentSubject(experiment))) return [];
	const safeEntries = await loadPublicEntries("entries", db);
	try {
		const { entries: references } = await getEmDashReferences(
			"experiments",
			nativeDatabaseId(experiment),
			"entries",
		);
		const childIds = new Set(
			references.map((child) => nativeDatabaseId(child as unknown as NativeEntry)),
		);
		return safeEntries.filter((entry) => childIds.has(nativeDatabaseId(entry)));
	} catch {
		return [];
	}
}
