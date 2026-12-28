import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import { brands, categories, tags } from "../../schema/index.ts";
import {
	buildPage,
	escapeLikePattern,
	type PaginatedResult,
} from "../pagination.ts";
import type {
	AdminBrandListQuery,
	AdminCategoryListQuery,
	AdminTagListQuery,
	CategoryKindValue,
} from "../../../api/admin-taxonomy.ts";

export type AdminCategoryRow = typeof categories.$inferSelect;
export type AdminBrandRow = typeof brands.$inferSelect;
export type AdminTagRow = typeof tags.$inferSelect;

export interface AdminCategoryWriteInput {
	kind: CategoryKindValue;
	name: string;
	slug: string;
	description: string | null;
	isPublished: boolean;
}

export interface AdminBrandWriteInput {
	name: string;
	slug: string;
	description: string | null;
	logoUrl: string | null;
	logoAlt: string | null;
	website: string | null;
	isPublished: boolean;
	publishedAt: Date | null;
}

export interface AdminTagWriteInput {
	name: string;
	slug: string;
}

/* ------------------------------- Categories ------------------------------- */

export async function listAdminCategories(
	query: AdminCategoryListQuery,
	db: Database = getDb(),
): Promise<PaginatedResult<AdminCategoryRow>> {
	const filters: SQL[] = [];
	if (query.kind) filters.push(eq(categories.kind, query.kind));
	if (typeof query.published === "boolean") {
		filters.push(eq(categories.isPublished, query.published));
	}
	const search = query.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const filter = or(
			ilike(categories.name, pattern),
			ilike(categories.slug, pattern),
		);
		if (filter) filters.push(filter);
	}

	const rows = await db
		.select()
		.from(categories)
		.where(filters.length > 0 ? and(...filters) : undefined)
		.orderBy(asc(categories.kind), asc(categories.name))
		.limit(query.limit + 1)
		.offset(query.offset);

	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminCategoryById(
	id: string,
	db: Database = getDb(),
): Promise<AdminCategoryRow | null> {
	if (!id) return null;
	const [row] = await db
		.select()
		.from(categories)
		.where(eq(categories.id, id))
		.limit(1);
	return row ?? null;
}

export async function findAdminCategoryByKindSlug(
	kind: CategoryKindValue,
	slug: string,
	db: Database = getDb(),
): Promise<AdminCategoryRow | null> {
	if (!slug) return null;
	const [row] = await db
		.select()
		.from(categories)
		.where(and(eq(categories.kind, kind), eq(categories.slug, slug)))
		.limit(1);
	return row ?? null;
}

export async function createAdminCategory(
	input: AdminCategoryWriteInput,
	db: Database = getDb(),
): Promise<AdminCategoryRow> {
	const now = new Date();
	const [row] = await db
		.insert(categories)
		.values({
			id: randomUUID(),
			kind: input.kind,
			name: input.name,
			slug: input.slug,
			description: input.description,
			isPublished: input.isPublished,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	return row;
}

export async function updateAdminCategory(
	id: string,
	input: AdminCategoryWriteInput,
	db: Database = getDb(),
): Promise<AdminCategoryRow | null> {
	const [row] = await db
		.update(categories)
		.set({
			kind: input.kind,
			name: input.name,
			slug: input.slug,
			description: input.description,
			isPublished: input.isPublished,
			updatedAt: new Date(),
		})
		.where(eq(categories.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminCategory(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(categories)
		.where(eq(categories.id, id))
		.returning({ id: categories.id });
	return Boolean(row);
}

/* --------------------------------- Brands --------------------------------- */

export async function listAdminBrands(
	query: AdminBrandListQuery,
	db: Database = getDb(),
): Promise<PaginatedResult<AdminBrandRow>> {
	const filters: SQL[] = [];
	if (typeof query.published === "boolean") {
		filters.push(eq(brands.isPublished, query.published));
	}
	const search = query.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const filter = or(ilike(brands.name, pattern), ilike(brands.slug, pattern));
		if (filter) filters.push(filter);
	}

	const rows = await db
		.select()
		.from(brands)
		.where(filters.length > 0 ? and(...filters) : undefined)
		.orderBy(desc(brands.updatedAt), asc(brands.name))
		.limit(query.limit + 1)
		.offset(query.offset);

	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminBrandById(
	id: string,
	db: Database = getDb(),
): Promise<AdminBrandRow | null> {
	if (!id) return null;
	const [row] = await db.select().from(brands).where(eq(brands.id, id)).limit(1);
	return row ?? null;
}

export async function findAdminBrandBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<AdminBrandRow | null> {
	if (!slug) return null;
	const [row] = await db
		.select()
		.from(brands)
		.where(eq(brands.slug, slug))
		.limit(1);
	return row ?? null;
}

export async function createAdminBrand(
	input: AdminBrandWriteInput,
	db: Database = getDb(),
): Promise<AdminBrandRow> {
	const now = new Date();
	const [row] = await db
		.insert(brands)
		.values({
			id: randomUUID(),
			name: input.name,
			slug: input.slug,
			description: input.description,
			logoUrl: input.logoUrl,
			logoAlt: input.logoAlt,
			website: input.website,
			isPublished: input.isPublished,
			publishedAt: input.publishedAt,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	return row;
}

export async function updateAdminBrand(
	id: string,
	input: AdminBrandWriteInput,
	db: Database = getDb(),
): Promise<AdminBrandRow | null> {
	const [row] = await db
		.update(brands)
		.set({
			name: input.name,
			slug: input.slug,
			description: input.description,
			logoUrl: input.logoUrl,
			logoAlt: input.logoAlt,
			website: input.website,
			isPublished: input.isPublished,
			publishedAt: input.publishedAt,
			updatedAt: new Date(),
		})
		.where(eq(brands.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminBrand(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(brands)
		.where(eq(brands.id, id))
		.returning({ id: brands.id });
	return Boolean(row);
}

/* ---------------------------------- Tags ---------------------------------- */

export async function listAdminTags(
	query: AdminTagListQuery,
	db: Database = getDb(),
): Promise<PaginatedResult<AdminTagRow>> {
	const filters: SQL[] = [];
	const search = query.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const filter = or(ilike(tags.name, pattern), ilike(tags.slug, pattern));
		if (filter) filters.push(filter);
	}

	const rows = await db
		.select()
		.from(tags)
		.where(filters.length > 0 ? and(...filters) : undefined)
		.orderBy(asc(tags.name))
		.limit(query.limit + 1)
		.offset(query.offset);

	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminTagById(
	id: string,
	db: Database = getDb(),
): Promise<AdminTagRow | null> {
	if (!id) return null;
	const [row] = await db.select().from(tags).where(eq(tags.id, id)).limit(1);
	return row ?? null;
}

export async function findAdminTagBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<AdminTagRow | null> {
	if (!slug) return null;
	const [row] = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1);
	return row ?? null;
}

export async function createAdminTag(
	input: AdminTagWriteInput,
	db: Database = getDb(),
): Promise<AdminTagRow> {
	const [row] = await db
		.insert(tags)
		.values({ id: randomUUID(), name: input.name, slug: input.slug })
		.returning();
	return row;
}

export async function updateAdminTag(
	id: string,
	input: AdminTagWriteInput,
	db: Database = getDb(),
): Promise<AdminTagRow | null> {
	const [row] = await db
		.update(tags)
		.set({ name: input.name, slug: input.slug })
		.where(eq(tags.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminTag(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(tags)
		.where(eq(tags.id, id))
		.returning({ id: tags.id });
	return Boolean(row);
}
