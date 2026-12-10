/**
 * Conversion from native EmDash entries to project access subjects.
 * Public loaders must call these helpers rather than inspecting `status` or
 * custom fields directly.
 */

import {
	isPublic,
	projectRestrictedMetadata,
	resolveAccess,
	type AccessOutcome,
	type AccessSubject,
	type ParentState,
	type RestrictedMetadata,
} from "./access.ts";

export interface NativeEntry {
	id: string;
	slug: string | null;
	status: string;
	data: Record<string, unknown>;
}

function text(value: unknown): string | null {
	return typeof value === "string" ? value : null;
}

function numberOrNull(value: unknown): number | null {
	return typeof value === "number" ? value : null;
}

export function experimentSubject(entry: NativeEntry): AccessSubject {
	return {
		id: entry.id,
		slug: entry.slug,
		status: entry.status,
		access: entry.data.access,
		title: text(entry.data.title),
		experimentNumber: numberOrNull(entry.data.experiment_number),
		tagline: text(entry.data.tagline),
		taglinePublicSafe: entry.data.tagline_public_safe,
	};
}

export function entrySubject(
	entry: NativeEntry,
	parent: ParentState,
): AccessSubject {
	return {
		id: entry.id,
		slug: entry.slug,
		status: entry.status,
		access: entry.data.access,
		associationType: entry.data.association_type,
		parent,
		title: text(entry.data.title),
		experimentNumber: numberOrNull(entry.data.experiment_number),
	};
}

export type PublicDecision =
	| { outcome: "public"; entry: NativeEntry }
	| { outcome: "private" }
	| { outcome: "restricted"; metadata: RestrictedMetadata }
	| { outcome: "deny" };

/** Decide what, if anything, an anonymous visitor may receive. */
export function decidePublicEntry(subject: AccessSubject, entry: NativeEntry): PublicDecision {
	const outcome: AccessOutcome = resolveAccess(subject);
	if (outcome === "public") return { outcome, entry };
	if (outcome === "restricted") {
		return { outcome, metadata: projectRestrictedMetadata(subject) };
	}
	return { outcome: outcome === "private" ? "private" : "deny" };
}

export { isPublic };
