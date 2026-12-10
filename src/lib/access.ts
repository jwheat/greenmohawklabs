/**
 * Project-owned access policy.
 *
 * Native EmDash publication status is an additional safeguard, not the privacy
 * control. Every public surface must resolve access through these functions.
 * Unknown or missing values deny. Featured never bypasses access.
 */

export const ACCESS_VALUES = ["public", "private", "restricted"] as const;
export type Access = (typeof ACCESS_VALUES)[number];

export const ASSOCIATION_TYPES = ["standalone", "experiment"] as const;
export type AssociationType = (typeof ASSOCIATION_TYPES)[number];

export const RESTRICTED_NOTICE =
	"This entry is restricted. Its contents are withheld." as const;

/** Metadata that may be exposed for a restricted record. */
export interface RestrictedMetadata {
	title: string | null;
	slug: string | null;
	experimentNumber: number | null;
	tagline: string | null;
	notice: typeof RESTRICTED_NOTICE;
}

export type ParentState =
	| { kind: "none" }
	| { kind: "valid"; status: string; access: unknown }
	| {
			kind:
				| "broken"
				| "deleted"
				| "unpublished"
				| "private"
				| "restricted"
				| "unknown";
	  };

export interface AccessSubject {
	id: string;
	status: string;
	access: unknown;
	/** Entries only. Experiments omit this and have no parent. */
	associationType?: unknown;
	/** Authoritative parent state from the server-side adapter. */
	parent?: ParentState;
	title?: string | null;
	slug?: string | null;
	experimentNumber?: number | null;
	/** Only exposed if explicitly marked public-safe by the operator. */
	tagline?: string | null;
	taglinePublicSafe?: unknown;
}

export type AccessOutcome =
	| "public"
	| "private"
	| "restricted"
	| "deny";

export function isAccess(value: unknown): value is Access {
	return typeof value === "string" && (ACCESS_VALUES as readonly string[]).includes(value);
}

function parentIsPublic(parent: ParentState | undefined): boolean {
	return (
		parent?.kind === "valid" &&
		parent.status === "published" &&
		isAccess(parent.access) &&
		parent.access === "public"
	);
}

/**
 * Resolve the anonymous-visible outcome for a subject.
 *
 * - `public`: safe to render in full.
 * - `private`: 404 for anonymous visitors.
 * - `restricted`: 403 with an allowlisted metadata notice only.
 * - `deny`: inconsistent, unknown or unpublished — treat as private (404).
 */
export function resolveAccess(subject: AccessSubject): AccessOutcome {
	if (subject.status !== "published") return "deny";
	if (!isAccess(subject.access)) return "deny";
	if (subject.access === "private") return "private";
	if (subject.access === "restricted") return "restricted";

	// Experiments have no parent relation and no association_type.
	if (subject.associationType === undefined) return "public";

	if (!isKnownAssociation(subject.associationType)) return "deny";
	if (subject.associationType === "standalone") {
		return subject.parent?.kind === "none" ? "public" : "deny";
	}
	return parentIsPublic(subject.parent) ? "public" : "deny";
}

export function isKnownAssociation(value: unknown): value is AssociationType {
	return (
		typeof value === "string" && (ASSOCIATION_TYPES as readonly string[]).includes(value)
	);
}

/** True when a record may be rendered in full to anonymous visitors. */
export function isPublic(subject: AccessSubject): boolean {
	return resolveAccess(subject) === "public";
}

/**
 * Build the only representation a restricted record may have publicly.
 * Deliberately omits body, SEO description, media, hydration data and refs.
 */
export function projectRestrictedMetadata(subject: AccessSubject): RestrictedMetadata {
	return {
		title: subject.title ?? null,
		slug: subject.slug ?? null,
		experimentNumber: subject.experimentNumber ?? null,
		tagline: isPublicSafeTagline(subject.taglinePublicSafe) ? (subject.tagline ?? null) : null,
		notice: RESTRICTED_NOTICE,
	};
}

/**
 * Taglines are only public-safe when the operator has explicitly marked them
 * with `tagline_public_safe`. Absent or unknown flags withhold the tagline.
 */
export function isPublicSafeTagline(flag: unknown): boolean {
	return flag === true;
}
