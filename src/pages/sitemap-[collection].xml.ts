import type { APIRoute } from "astro";

import { isProjectCollection, loadPublicEntries } from "../lib/public-loaders.ts";

export const prerender = false;

/** Matches native `sitemap-<collection>[-N].xml` naming. */
function parseCollection(value: string): string | null {
	const match = /^([a-z][a-z0-9_]*)(?:-(?:[2-9]|[1-9]\d{1,5}))?$/.exec(value);
	return match?.[1] ?? null;
}

function escapeXml(value: string): string {
	return value.replace(/[<>&"']/g, (char) =>
		({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char] ?? char,
	);
}

/** Project per-collection sitemap; includes only access-approved records. */
export const GET: APIRoute = async ({ params, locals, url }) => {
	const raw = params.collection ?? "";
	const collection = parseCollection(raw);
	if (!collection || !isProjectCollection(collection)) {
		return new Response("Not found", { status: 404 });
	}

	const db = locals.emdash?.db;
	if (!db) return new Response("Not configured", { status: 500 });

	const entries = await loadPublicEntries(collection, db);
	const urls = entries
		.filter((entry) => Boolean(entry.slug))
		.map((entry) => {
			const loc = `${url.origin}/${collection}/${encodeURIComponent(entry.slug as string)}`;
			return `  <url><loc>${escapeXml(loc)}</loc></url>`;
		})
		.join("\n");
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
	return new Response(xml, {
		headers: {
			"content-type": "application/xml; charset=utf-8",
			"cache-control": "private, no-store",
		},
	});
};
