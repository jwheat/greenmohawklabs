/** Small, pure presentation helpers shared by public pages. */
import type { NativeEntry } from "./public-content.ts";

function asDate(value: unknown): Date | null {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
	if (typeof value === "string") {
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? null : date;
	}
	return null;
}

export function formatDate(value: unknown): string | null {
	return asDate(value)?.toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	}) ?? null;
}

export function dateTimeAttr(value: unknown): string | null {
	return asDate(value)?.toISOString() ?? null;
}

export function experimentLabel(value: unknown): string {
	const number = typeof value === "number" && Number.isFinite(value) ? value : null;
	return number === null ? "EXP" : `EXP-${String(number).padStart(3, "0")}`;
}

export function titleOf(entry: NativeEntry): string {
	const title = entry.data.title;
	return typeof title === "string" && title.trim() ? title : "Untitled Lab Note";
}

export function summaryOf(entry: NativeEntry): string | null {
	const summary = entry.data.summary ?? entry.data.tagline;
	return typeof summary === "string" && summary.trim() ? summary : null;
}

export function entryDateOf(entry: NativeEntry): Date | null {
	return asDate(entry.data.entry_date) ?? asDate(entry.data.publishedAt) ?? asDate(entry.data.createdAt);
}

/** Journal order: chronological ascending. Feed order: reverse chronological. */
export function sortEntries(entries: NativeEntry[], order: "asc" | "desc" = "desc"): NativeEntry[] {
	const factor = order === "asc" ? 1 : -1;
	return [...entries].sort((a, b) => {
		const da = entryDateOf(a)?.getTime() ?? 0;
		const db = entryDateOf(b)?.getTime() ?? 0;
		return (da - db) * factor || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
	});
}

export function humanize(value: unknown): string {
	if (typeof value !== "string" || !value) return "";
	return value
		.replace(/_/g, " ")
		.replace(/^\w/, (char) => char.toUpperCase());
}

/** A tagline is only rendered when the operator marked it public-safe. */
export function publicTagline(entry: NativeEntry): string | null {
	if (entry.data.tagline_public_safe !== true) return null;
	return typeof entry.data.tagline === "string" && entry.data.tagline.trim()
		? entry.data.tagline
		: null;
}
