import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { brands } from "../schema/index.ts";
import {
	buildPage,
	normalizePagination,
	type PaginatedResult,
	type PaginationInput,
} from "./pagination.ts";
import {
	publicBrandSummary,
	publishedBrandCondition,
	type PublicBrandSummary,
} from "./visibility.ts";

export type BrandRow = typeof brands.$inferSelect;

export async function listPublishedBrands(
	options: PaginationInput = {},
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PaginatedResult<PublicBrandSummary>> {
	const { limit, offset } = normalizePagination(options, {
		limit: 10,
		maxLimit: 50,
	});

	const rows = await db
		.select()
		.from(brands)
		.where(publishedBrandCondition(now))
		.orderBy(sql`${brands.publishedAt} desc nulls last`, asc(brands.name))
		.limit(limit + 1)
		.offset(offset);

	const page = buildPage(rows, limit, offset);
	return {
		items: page.items
			.map((row) => publicBrandSummary(row, now))
			.filter((row): row is PublicBrandSummary => row !== null),
		nextOffset: page.nextOffset,
	};
}

export async function getPublishedBrandBySlug(
	slug: string,
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PublicBrandSummary | null> {
	if (!slug) return null;
	const [row] = await db
		.select()
		.from(brands)
		.where(and(eq(brands.slug, slug), publishedBrandCondition(now)))
		.limit(1);
	return publicBrandSummary(row, now);
}

export async function getPublishedBrandById(
	id: string,
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PublicBrandSummary | null> {
	if (!id) return null;
	const [row] = await db
		.select()
		.from(brands)
		.where(and(eq(brands.id, id), publishedBrandCondition(now)))
		.limit(1);
	return publicBrandSummary(row, now);
}
