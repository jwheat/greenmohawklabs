import type { APIRoute } from "astro";

import { PROJECT_COLLECTIONS } from "../lib/public-loaders.ts";

export const prerender = false;

/** Project sitemap index. Native index is suppressed by this local route. */
export const GET: APIRoute = ({ url }) => {
	const entries = PROJECT_COLLECTIONS.map(
		(collection) => `  <sitemap><loc>${url.origin}/sitemap-${collection}.xml</loc></sitemap>`,
	).join("\n");
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>`;
	return new Response(xml, {
		headers: {
			"content-type": "application/xml; charset=utf-8",
			"cache-control": "private, no-store",
		},
	});
};
