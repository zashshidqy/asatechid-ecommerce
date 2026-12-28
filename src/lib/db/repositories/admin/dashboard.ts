import { count, eq } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import {
	inquiries,
	pages,
	posts,
	products,
	redirects,
} from "../../schema/index.ts";

export interface AdminDashboardStats {
	productsTotal: number;
	productsPublished: number;
	postsTotal: number;
	postsPublished: number;
	pagesTotal: number;
	pagesPublished: number;
	inquiriesNew: number;
	inquiriesTotal: number;
	redirectsActive: number;
}

/**
 * Aggregated read-only counts for the admin dashboard. The caller is expected
 * to enforce the admin guard and database availability check.
 */
export async function getAdminDashboardStats(
	db: Database = getDb(),
): Promise<AdminDashboardStats> {
	const [productsTotal, productsPublished, postsTotal, postsPublished, pagesTotal, pagesPublished, inquiriesTotal, inquiriesNew, redirectsActive] =
		await Promise.all([
			db.select({ value: count() }).from(products),
			db
				.select({ value: count() })
				.from(products)
				.where(eq(products.isPublished, true)),
			db.select({ value: count() }).from(posts),
			db.select({ value: count() }).from(posts).where(eq(posts.status, "published")),
			db.select({ value: count() }).from(pages),
			db
				.select({ value: count() })
				.from(pages)
				.where(eq(pages.isPublished, true)),
			db.select({ value: count() }).from(inquiries),
			db.select({ value: count() }).from(inquiries).where(eq(inquiries.status, "new")),
			db
				.select({ value: count() })
				.from(redirects)
				.where(eq(redirects.isActive, true)),
		]);

	const value = (rows: Array<{ value: number | string }>) =>
		Number(rows[0]?.value ?? 0) || 0;

	return {
		productsTotal: value(productsTotal),
		productsPublished: value(productsPublished),
		postsTotal: value(postsTotal),
		postsPublished: value(postsPublished),
		pagesTotal: value(pagesTotal),
		pagesPublished: value(pagesPublished),
		inquiriesTotal: value(inquiriesTotal),
		inquiriesNew: value(inquiriesNew),
		redirectsActive: value(redirectsActive),
	};
}
