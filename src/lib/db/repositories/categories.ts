import { and, asc, count, eq } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { categories, posts, products } from "../schema/index.ts";
import {
	publicCategorySummary,
	publishedPostCondition,
	publishedProductCondition,
	type PublicCategorySummary,
} from "./visibility.ts";

export type CategoryKind = "product" | "post";

export interface PublicCategoryWithCount extends PublicCategorySummary {
	count: number;
}

/** Product categories for public navigation, with counts of published products only. */
export async function listPublishedProductCategories(
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PublicCategoryWithCount[]> {
	const rows = await db
		.select({
			id: categories.id,
			name: categories.name,
			slug: categories.slug,
			description: categories.description,
			count: count(products.id),
		})
		.from(categories)
		.leftJoin(
			products,
			and(
				eq(products.categoryId, categories.id),
				publishedProductCondition(now),
			),
		)
		.where(and(eq(categories.kind, "product"), eq(categories.isPublished, true)))
		.groupBy(categories.id, categories.name, categories.slug, categories.description)
		.orderBy(asc(categories.name));

	return rows.map((row) => ({ ...row, count: Number(row.count) }));
}

/** Post categories for public navigation, with counts of published posts only. */
export async function listPublishedPostCategories(
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PublicCategoryWithCount[]> {
	const rows = await db
		.select({
			id: categories.id,
			name: categories.name,
			slug: categories.slug,
			description: categories.description,
			count: count(posts.id),
		})
		.from(categories)
		.leftJoin(
			posts,
			and(eq(posts.categoryId, categories.id), publishedPostCondition(now)),
		)
		.where(and(eq(categories.kind, "post"), eq(categories.isPublished, true)))
		.groupBy(categories.id, categories.name, categories.slug, categories.description)
		.orderBy(asc(categories.name));

	return rows.map((row) => ({ ...row, count: Number(row.count) }));
}

export async function listPublishedCategories(
	kind: CategoryKind,
	limit = 50,
	db: Database = getDb(),
): Promise<PublicCategorySummary[]> {
	const safeLimit = Math.min(100, Math.max(1, Math.trunc(limit) || 50));
	const rows = await db
		.select({
			id: categories.id,
			name: categories.name,
			slug: categories.slug,
			description: categories.description,
			isPublished: categories.isPublished,
		})
		.from(categories)
		.where(and(eq(categories.kind, kind), eq(categories.isPublished, true)))
		.orderBy(asc(categories.name))
		.limit(safeLimit);

	return rows
		.map(publicCategorySummary)
		.filter((row): row is PublicCategorySummary => row !== null);
}

export async function getPublishedCategoryBySlug(
	kind: CategoryKind,
	slug: string,
	db: Database = getDb(),
): Promise<PublicCategorySummary | null> {
	if (!slug) return null;
	const [row] = await db
		.select({
			id: categories.id,
			name: categories.name,
			slug: categories.slug,
			description: categories.description,
			isPublished: categories.isPublished,
		})
		.from(categories)
		.where(
			and(
				eq(categories.kind, kind),
				eq(categories.slug, slug),
				eq(categories.isPublished, true),
			),
		)
		.limit(1);

	return publicCategorySummary(row);
}
