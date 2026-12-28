import { and, asc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { productImages, productRelated, products } from "../schema/index.ts";
import {
	buildPage,
	escapeLikePattern,
	normalizePagination,
	type PaginationInput,
} from "./pagination.ts";
import {
	publicBrandSummary,
	publicCategorySummary,
	publishedProductCondition,
} from "./visibility.ts";

export type ProductRow = typeof products.$inferSelect;

export interface ProductListOptions extends PaginationInput {
	categoryId?: string;
	brandId?: string;
	featured?: boolean;
	search?: string;
}

type CategoryRelation = Parameters<typeof publicCategorySummary>[0];
type BrandRelation = Parameters<typeof publicBrandSummary>[0];

function withPublicProductRelations<
	T extends { category: CategoryRelation; brand: BrandRelation },
>(row: T, now: Date = new Date()) {
	return {
		...row,
		category: publicCategorySummary(row.category),
		brand: publicBrandSummary(row.brand, now),
	};
}

/**
 * Public catalogue read. Draft products and future-scheduled products are
 * excluded in SQL, before any row reaches the caller.
 */
export async function listPublishedProducts(
	options: ProductListOptions = {},
	db: Database = getDb(),
	now: Date = new Date(),
) {
	const { limit, offset } = normalizePagination(options, {
		limit: 20,
		maxLimit: 50,
	});

	const filters: SQL[] = [publishedProductCondition(now)];
	if (options.categoryId) filters.push(eq(products.categoryId, options.categoryId));
	if (options.brandId) filters.push(eq(products.brandId, options.brandId));
	if (typeof options.featured === "boolean") {
		filters.push(eq(products.featured, options.featured));
	}
	const searchTerm = options.search?.trim();
	if (searchTerm) {
		const pattern = `%${escapeLikePattern(searchTerm)}%`;
		filters.push(or(ilike(products.name, pattern), ilike(products.excerpt, pattern))!);
	}

	const rows = await db.query.products.findMany({
		where: and(...filters)!,
		orderBy: [sql`${products.publishedAt} desc nulls last`, asc(products.name)],
		limit: limit + 1,
		offset,
		with: {
			category: true,
			brand: true,
			images: {
				orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)],
			},
		},
	});

	const page = buildPage(rows, limit, offset);
	return {
		items: page.items.map((row) => withPublicProductRelations(row, now)),
		nextOffset: page.nextOffset,
	};
}

/**
 * Resolves a published product id for relation checks (for example inquiry
 * submissions) without exposing unpublished or scheduled products.
 */
export async function findPublishedProductId(
	id: string,
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<string | null> {
	if (!id) return null;
	const [row] = await db
		.select({ id: products.id })
		.from(products)
		.where(and(eq(products.id, id), publishedProductCondition(now)))
		.limit(1);
	return row?.id ?? null;
}

export async function getPublishedProductBySlug(
	slug: string,
	db: Database = getDb(),
	now: Date = new Date(),
) {
	if (!slug) return null;

	const product = await db.query.products.findFirst({
		where: and(eq(products.slug, slug), publishedProductCondition(now))!,
		with: {
			category: true,
			brand: true,
			images: {
				orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)],
			},
		},
	});

	return product ? withPublicProductRelations(product, now) : null;
}

/**
 * Returns explicitly related products in the editor-defined order. Related
 * rows that are draft, scheduled, or deleted are skipped.
 */
export async function listPublishedRelatedProducts(
	productId: string,
	limit = 4,
	db: Database = getDb(),
	now: Date = new Date(),
) {
	const safeLimit = Math.min(20, Math.max(1, Math.trunc(limit) || 4));
	const links = await db
		.select({ relatedProductId: productRelated.relatedProductId })
		.from(productRelated)
		.where(eq(productRelated.productId, productId))
		.orderBy(asc(productRelated.sortOrder))
		.limit(50);

	const relatedIds = links.map((link) => link.relatedProductId);
	if (relatedIds.length === 0) return [];

	const rows = await db.query.products.findMany({
		where: and(
			inArray(products.id, relatedIds),
			publishedProductCondition(now),
		)!,
		with: {
			category: true,
			brand: true,
			images: {
				orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)],
			},
		},
	});

	const byId = new Map(rows.map((row) => [row.id, row]));
	return relatedIds
		.map((id) => byId.get(id))
		.filter((row): row is NonNullable<typeof row> => Boolean(row))
		.map((row) => withPublicProductRelations(row, now))
		.slice(0, safeLimit);
}
