import type { APIRoute } from "astro";
import { loadPublicSiteSettings } from "../lib/content/load-site-settings.ts";
import { isDatabaseConfigured } from "../lib/db/client.ts";
import { listPublishedBrands } from "../lib/db/repositories/brands.ts";
import {
	listPublishedPostCategories,
	listPublishedProductCategories,
} from "../lib/db/repositories/categories.ts";
import { listPublishedPages } from "../lib/db/repositories/pages.ts";
import { listPublishedPosts, listPublishedTagsWithCounts } from "../lib/db/repositories/posts.ts";
import { listPublishedProducts } from "../lib/db/repositories/products.ts";
import {
	buildSitemapXml,
	isReservedPageSlug,
	type SitemapEntry,
} from "../lib/seo/sitemap.ts";
import { absoluteSiteUrl, resolveSiteOrigin } from "../utils/site-url.ts";

export const prerender = false;

const PAGE_SIZE = 50;

async function collectAll<T>(
	fetchPage: (offset: number, limit: number) => Promise<{ items: T[]; nextOffset: number | null }>,
): Promise<T[]> {
	const items: T[] = [];
	let offset = 0;
	for (let guard = 0; guard < 200; guard += 1) {
		const page = await fetchPage(offset, PAGE_SIZE);
		items.push(...page.items);
		if (page.nextOffset === null) break;
		offset = page.nextOffset;
	}
	return items;
}

export const GET: APIRoute = async ({ url }) => {
	const settings = await loadPublicSiteSettings();
	const origin = resolveSiteOrigin({ url, settingsUrl: settings.url });
	const entries: SitemapEntry[] = [
		{ loc: absoluteSiteUrl(origin, "/") },
		{ loc: absoluteSiteUrl(origin, "/products") },
		{ loc: absoluteSiteUrl(origin, "/posts") },
		{ loc: absoluteSiteUrl(origin, "/contact") },
	];

	if (isDatabaseConfigured()) {
		try {
			const [products, posts, pages, productCategories, postCategories, brands, tags] =
				await Promise.all([
					collectAll((offset, limit) => listPublishedProducts({ offset, limit })),
					collectAll((offset, limit) => listPublishedPosts({ offset, limit })),
					listPublishedPages(),
					listPublishedProductCategories(),
					listPublishedPostCategories(),
					collectAll((offset, limit) => listPublishedBrands({ offset, limit })),
					listPublishedTagsWithCounts(),
				]);

			for (const page of pages) {
				if (page.noindex || isReservedPageSlug(page.slug)) continue;
				entries.push({
					loc: absoluteSiteUrl(origin, `/${encodeURIComponent(page.slug)}`),
					lastmod: page.updatedAt,
				});
			}
			for (const product of products) {
				if (product.noindex) continue;
				entries.push({
					loc: absoluteSiteUrl(origin, `/products/${encodeURIComponent(product.slug)}`),
					lastmod: product.updatedAt,
				});
			}
			for (const post of posts) {
				if (post.noindex) continue;
				entries.push({
					loc: absoluteSiteUrl(origin, `/posts/${encodeURIComponent(post.slug)}`),
					lastmod: post.updatedAt,
				});
			}
			for (const category of productCategories) {
				if (category.count <= 0) continue;
				entries.push({
					loc: absoluteSiteUrl(
						origin,
						`/products/category/${encodeURIComponent(category.slug)}`,
					),
				});
			}
			for (const category of postCategories) {
				if (category.count <= 0) continue;
				entries.push({
					loc: absoluteSiteUrl(origin, `/category/${encodeURIComponent(category.slug)}`),
				});
			}
			for (const brand of brands) {
				entries.push({
					loc: absoluteSiteUrl(origin, `/products/brand/${encodeURIComponent(brand.slug)}`),
				});
			}
			for (const tag of tags) {
				if (tag.count <= 0) continue;
				entries.push({
					loc: absoluteSiteUrl(origin, `/tag/${encodeURIComponent(tag.slug)}`),
				});
			}
		} catch {
			console.error("Sitemap: database lookup failed; serving static routes only.");
		}
	}

	return new Response(buildSitemapXml(entries), {
		status: 200,
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
		},
	});
};
