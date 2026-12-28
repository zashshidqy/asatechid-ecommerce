import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import {
	productImages,
	productRelated,
	products,
} from "../../schema/index.ts";
import { buildPage, escapeLikePattern } from "../pagination.ts";
import type { AdminProductListQuery } from "../../../api/admin-products.ts";

export type AdminProductRow = typeof products.$inferSelect;

export interface AdminProductWriteInput {
	name: string;
	slug: string;
	excerpt: string | null;
	/** `undefined` preserves the stored description on update. */
	description?: unknown[] | null;
	sku: string | null;
	price: number | null;
	currency: string | null;
	stock: number | null;
	stockStatus: string | null;
	availability: string | null;
	specifications: Array<{ label: string; value: string }>;
	shopeeUrl: string | null;
	tokopediaUrl: string | null;
	featured: boolean;
	isPublished: boolean;
	categoryId: string | null;
	brandId: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	publishedAt: Date | null;
	images: Array<{ url: string; alt: string }>;
	relatedProductIds: string[];
}

export async function listAdminProducts(
	query: AdminProductListQuery,
	db: Database = getDb(),
) {
	const filters: SQL[] = [];
	if (typeof query.published === "boolean") {
		filters.push(eq(products.isPublished, query.published));
	}
	const search = query.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const filter = or(
			ilike(products.name, pattern),
			ilike(products.slug, pattern),
			ilike(products.sku, pattern),
		);
		if (filter) filters.push(filter);
	}

	const rows = await db.query.products.findMany({
		where: filters.length > 0 ? and(...filters) : undefined,
		orderBy: [desc(products.updatedAt), asc(products.name)],
		limit: query.limit + 1,
		offset: query.offset,
		with: {
			category: true,
			brand: true,
			images: {
				orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)],
			},
		},
	});

	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminProductById(id: string, db: Database = getDb()) {
	if (!id) return null;
	return db.query.products.findFirst({
		where: eq(products.id, id),
		with: {
			category: true,
			brand: true,
			images: {
				orderBy: [asc(productImages.sortOrder), asc(productImages.createdAt)],
			},
			related: {
				orderBy: [asc(productRelated.sortOrder)],
			},
		},
	});
}

export async function findAdminProductBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<AdminProductRow | null> {
	if (!slug) return null;
	const [row] = await db
		.select()
		.from(products)
		.where(eq(products.slug, slug))
		.limit(1);
	return row ?? null;
}

export async function findExistingProductIds(
	ids: string[],
	db: Database = getDb(),
): Promise<Set<string>> {
	if (ids.length === 0) return new Set();
	const rows = await db
		.select({ id: products.id })
		.from(products)
		.where(inArray(products.id, ids));
	return new Set(rows.map((row) => row.id));
}

export async function createAdminProduct(
	input: AdminProductWriteInput,
	db: Database = getDb(),
) {
	const now = new Date();
	const id = randomUUID();
	await db.transaction(async (tx) => {
		await tx.insert(products).values({
			id,
			name: input.name,
			slug: input.slug,
			excerpt: input.excerpt,
			description: input.description ?? null,
			sku: input.sku,
			price: input.price,
			currency: input.currency,
			stock: input.stock,
			stockStatus: input.stockStatus,
			availability: input.availability,
			specifications: input.specifications,
			shopeeUrl: input.shopeeUrl,
			tokopediaUrl: input.tokopediaUrl,
			featured: input.featured,
			isPublished: input.isPublished,
			categoryId: input.categoryId,
			brandId: input.brandId,
			seoTitle: input.seoTitle,
			seoDescription: input.seoDescription,
			canonicalUrl: input.canonicalUrl,
			noindex: input.noindex,
			publishedAt: input.publishedAt,
			createdAt: now,
			updatedAt: now,
		});
		if (input.images.length > 0) {
			await tx.insert(productImages).values(
				input.images.map((image, index) => ({
					id: randomUUID(),
					productId: id,
					url: image.url,
					alt: image.alt,
					sortOrder: index,
					createdAt: now,
				})),
			);
		}
		if (input.relatedProductIds.length > 0) {
			await tx.insert(productRelated).values(
				input.relatedProductIds.map((relatedProductId, index) => ({
					productId: id,
					relatedProductId,
					sortOrder: index,
				})),
			);
		}
	});
	return getAdminProductById(id, db);
}

export async function updateAdminProduct(
	id: string,
	input: AdminProductWriteInput,
	db: Database = getDb(),
) {
	const now = new Date();
	await db.transaction(async (tx) => {
		const values: {
			name: string;
			slug: string;
			excerpt: string | null;
			description?: unknown[] | null;
			sku: string | null;
			price: number | null;
			currency: string | null;
			stock: number | null;
			stockStatus: string | null;
			availability: string | null;
			specifications: Array<{ label: string; value: string }>;
			shopeeUrl: string | null;
			tokopediaUrl: string | null;
			featured: boolean;
			isPublished: boolean;
			categoryId: string | null;
			brandId: string | null;
			seoTitle: string | null;
			seoDescription: string | null;
			canonicalUrl: string | null;
			noindex: boolean;
			publishedAt: Date | null;
			updatedAt: Date;
		} = {
			name: input.name,
			slug: input.slug,
			excerpt: input.excerpt,
			sku: input.sku,
			price: input.price,
			currency: input.currency,
			stock: input.stock,
			stockStatus: input.stockStatus,
			availability: input.availability,
			specifications: input.specifications,
			shopeeUrl: input.shopeeUrl,
			tokopediaUrl: input.tokopediaUrl,
			featured: input.featured,
			isPublished: input.isPublished,
			categoryId: input.categoryId,
			brandId: input.brandId,
			seoTitle: input.seoTitle,
			seoDescription: input.seoDescription,
			canonicalUrl: input.canonicalUrl,
			noindex: input.noindex,
			publishedAt: input.publishedAt,
			updatedAt: now,
		};
		if (input.description !== undefined) values.description = input.description;

		const updated = await tx
			.update(products)
			.set(values)
			.where(eq(products.id, id))
			.returning({ id: products.id });
		if (updated.length === 0) return;

		await tx.delete(productImages).where(eq(productImages.productId, id));
		if (input.images.length > 0) {
			await tx.insert(productImages).values(
				input.images.map((image, index) => ({
					id: randomUUID(),
					productId: id,
					url: image.url,
					alt: image.alt,
					sortOrder: index,
					createdAt: now,
				})),
			);
		}

		await tx.delete(productRelated).where(eq(productRelated.productId, id));
		if (input.relatedProductIds.length > 0) {
			await tx.insert(productRelated).values(
				input.relatedProductIds.map((relatedProductId, index) => ({
					productId: id,
					relatedProductId,
					sortOrder: index,
				})),
			);
		}
	});
	return getAdminProductById(id, db);
}

export async function deleteAdminProduct(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(products)
		.where(eq(products.id, id))
		.returning({ id: products.id });
	return Boolean(row);
}
