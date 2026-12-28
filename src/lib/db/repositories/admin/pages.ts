import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import { pages } from "../../schema/index.ts";
import {
	buildPage,
	escapeLikePattern,
	normalizePagination,
	type PaginatedResult,
	type PaginationInput,
} from "../pagination.ts";

export type AdminPageRow = typeof pages.$inferSelect;

export interface AdminPageListOptions extends PaginationInput {
	published?: boolean;
	search?: string;
}

export interface AdminPageCreateInput {
	title: string;
	slug: string;
	body: unknown[];
	isPublished: boolean;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	publishedAt: Date | null;
}

export type AdminPageUpdateInput = Omit<AdminPageCreateInput, "body"> & {
	/** Omit to preserve the stored body (used when existing blocks are unsupported). */
	body?: unknown[];
};

/**
 * Admin-only page repository. Callers must pass the server-side admin guard
 * before using these functions. Public reads stay in `repositories/pages.ts`.
 */
export async function listAdminPages(
	options: AdminPageListOptions = {},
	db: Database = getDb(),
): Promise<PaginatedResult<AdminPageRow>> {
	const { limit, offset } = normalizePagination(options, {
		limit: 20,
		maxLimit: 50,
	});

	const filters: SQL[] = [];
	if (typeof options.published === "boolean") {
		filters.push(eq(pages.isPublished, options.published));
	}
	const search = options.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const searchFilter = or(
			ilike(pages.title, pattern),
			ilike(pages.slug, pattern),
		);
		if (searchFilter) filters.push(searchFilter);
	}

	const rows = await db
		.select()
		.from(pages)
		.where(filters.length > 0 ? and(...filters) : undefined)
		.orderBy(desc(pages.updatedAt), asc(pages.title))
		.limit(limit + 1)
		.offset(offset);

	return buildPage(rows, limit, offset);
}

export async function getAdminPageById(
	id: string,
	db: Database = getDb(),
): Promise<AdminPageRow | null> {
	if (!id) return null;
	const [row] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
	return row ?? null;
}

export async function findAdminPageBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<AdminPageRow | null> {
	if (!slug) return null;
	const [row] = await db
		.select()
		.from(pages)
		.where(eq(pages.slug, slug))
		.limit(1);
	return row ?? null;
}

export async function createAdminPage(
	input: AdminPageCreateInput,
	db: Database = getDb(),
): Promise<AdminPageRow> {
	const now = new Date();
	const [row] = await db
		.insert(pages)
		.values({
			id: randomUUID(),
			title: input.title,
			slug: input.slug,
			body: input.body,
			isPublished: input.isPublished,
			seoTitle: input.seoTitle,
			seoDescription: input.seoDescription,
			canonicalUrl: input.canonicalUrl,
			noindex: input.noindex,
			publishedAt: input.publishedAt,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	return row;
}

export async function updateAdminPage(
	id: string,
	input: AdminPageUpdateInput,
	db: Database = getDb(),
): Promise<AdminPageRow | null> {
	const values: {
		title: string;
		slug: string;
		isPublished: boolean;
		seoTitle: string | null;
		seoDescription: string | null;
		canonicalUrl: string | null;
		noindex: boolean;
		publishedAt: Date | null;
		updatedAt: Date;
		body?: unknown[];
	} = {
		title: input.title,
		slug: input.slug,
		isPublished: input.isPublished,
		seoTitle: input.seoTitle,
		seoDescription: input.seoDescription,
		canonicalUrl: input.canonicalUrl,
		noindex: input.noindex,
		publishedAt: input.publishedAt,
		updatedAt: new Date(),
	};
	if (input.body !== undefined) values.body = input.body;

	const [row] = await db
		.update(pages)
		.set(values)
		.where(eq(pages.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminPage(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(pages)
		.where(eq(pages.id, id))
		.returning({ id: pages.id });
	return Boolean(row);
}
