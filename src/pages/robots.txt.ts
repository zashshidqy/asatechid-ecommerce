import type { APIRoute } from "astro";
import { loadPublicSiteSettings } from "../lib/content/load-site-settings.ts";
import { buildRobotsTxt } from "../lib/seo/sitemap.ts";
import { absoluteSiteUrl, resolveSiteOrigin } from "../utils/site-url.ts";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
	const settings = await loadPublicSiteSettings();
	const origin = resolveSiteOrigin({ url, settingsUrl: settings.url });
	const body = buildRobotsTxt({
		origin,
		sitemapUrl: absoluteSiteUrl(origin, "/sitemap.xml"),
	});
	return new Response(body, {
		status: 200,
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
};
