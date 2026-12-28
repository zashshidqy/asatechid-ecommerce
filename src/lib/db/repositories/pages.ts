import { and, eq } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { pages } from "../schema/index.ts";
import { publishedPageCondition } from "./visibility.ts";

export type PageRow = typeof pages.$inferSelect;

/**
 * Returns a page regardless of publication state so callers can distinguish
 * "no custom row" (legacy fallback allowed) from a hidden draft/scheduled
 * row (must stay 404).
 */
export async function getPageBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<PageRow | null> {
	if (!slug) return null;
	const [page] = await db
		.select()
		.from(pages)
		.where(eq(pages.slug, slug))
		.limit(1);
	return page ?? null;
}

export async function getPublishedPageBySlug(
	slug: string,
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PageRow | null> {
	if (!slug) return null;
	const [page] = await db
		.select()
		.from(pages)
		.where(and(eq(pages.slug, slug), publishedPageCondition(now)))
		.limit(1);
	return page ?? null;
}

export async function listPublishedPages(
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PageRow[]> {
	return db
		.select()
		.from(pages)
		.where(publishedPageCondition(now))
		.orderBy(pages.slug);
}
