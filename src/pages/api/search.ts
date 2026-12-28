import type { APIRoute } from "astro";
import { isDatabaseConfigured } from "../../lib/db/client";
import { listPublishedProducts } from "../../lib/db/repositories/products";
import { listPublishedPosts } from "../../lib/db/repositories/posts";

export const prerender = false;
export const GET: APIRoute = async ({ url }) => {
	const query = url.searchParams.get("q")?.trim() ?? "";
	if (!query || query.length > 120 || !isDatabaseConfigured()) {
		return Response.json({ ok: true, query, results: [] }, { headers: { "Cache-Control": "no-store" } });
	}
	const [products, posts] = await Promise.all([
		listPublishedProducts({ search: query, limit: 8 }),
		listPublishedPosts({ search: query, limit: 8 }),
	]);
	return Response.json({ ok: true, query, results: [
		...products.items.map((item) => ({ type: "product", title: item.name, url: `/products/${item.slug}` })),
		...posts.items.map((item) => ({ type: "post", title: item.title, url: `/posts/${item.slug}` })),
	] }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
};
