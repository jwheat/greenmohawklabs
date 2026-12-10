/**
 * Project privacy gates. Native EmDash endpoints cannot enforce the project
 * access field, so unsafe surfaces are gated here and all project responses
 * are marked non-cacheable.
 */
import { defineMiddleware } from "astro:middleware";

import { isProjectCollection, PROJECT_COLLECTIONS } from "./lib/public-loaders.ts";

const PREVIEW_URL = /^\/_emdash\/api\/content\/(experiments|entries)\/[^/]+\/preview-url\/?$/;
const PROJECT_PATH = /^\/(experiments|entries)(\/|$)/;

export const onRequest = defineMiddleware(async (context, next) => {
	const { pathname, searchParams } = context.url;

	// Preview tokens are bearer capabilities. Do not issue them for protected
	// collections, and do not honour them on project public paths.
	if (PREVIEW_URL.test(pathname)) return new Response("Not found", { status: 404 });
	if (searchParams.has("_preview") && PROJECT_PATH.test(pathname)) {
		return new Response("Not found", { status: 404 });
	}

	// Native search never indexes project collections (no `search` support),
	// but reject explicit attempts to query them as defence in depth.
	if (pathname === "/_emdash/api/search" || pathname === "/_emdash/api/search/suggest") {
		const raw = searchParams.get("collections");
		if (raw) {
			const requested = raw.split(",").map((value) => value.trim());
			if (requested.some(isProjectCollection)) {
				return new Response("Not found", { status: 404 });
			}
		}
	}

	// Do not return early for project collection indexes: they are not built in
	// this phase. Mark any project response non-cacheable so an access change
	// cannot be served from a public cache.
	const response = await next();
	if (PROJECT_PATH.test(pathname) || pathname.startsWith("/sitemap")) {
		const headers = new Headers(response.headers);
		headers.set("cache-control", "private, no-store");
		return new Response(response.body, { status: response.status, headers });
	}
	return response;
});

export { PROJECT_COLLECTIONS };
