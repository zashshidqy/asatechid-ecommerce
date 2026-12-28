import { randomUUID } from "node:crypto";
import { asc, eq, ilike, or, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import { authors } from "../../schema/index.ts";
import { buildPage, escapeLikePattern } from "../pagination.ts";
import type {
	AdminAuthorInput,
	AdminAuthorListQuery,
} from "../../../api/admin-authors.ts";

export type AdminAuthorRow = typeof authors.$inferSelect;

export async function listAdminAuthors(
	query: AdminAuthorListQuery,
	db: Database = getDb(),
) {
	const filters: SQL[] = [];
	const search = query.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const filter = or(
			ilike(authors.displayName, pattern),
			ilike(authors.slug, pattern),
		);
		if (filter) filters.push(filter);
	}
	const rows = await db
		.select()
		.from(authors)
		.where(filters.length > 0 ? filters[0] : undefined)
		.orderBy(asc(authors.displayName))
		.limit(query.limit + 1)
		.offset(query.offset);
	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminAuthorById(
	id: string,
	db: Database = getDb(),
): Promise<AdminAuthorRow | null> {
	if (!id) return null;
	const [row] = await db.select().from(authors).where(eq(authors.id, id)).limit(1);
	return row ?? null;
}

export async function findAdminAuthorBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<AdminAuthorRow | null> {
	if (!slug) return null;
	const [row] = await db
		.select()
		.from(authors)
		.where(eq(authors.slug, slug))
		.limit(1);
	return row ?? null;
}

export async function createAdminAuthor(
	input: AdminAuthorInput,
	db: Database = getDb(),
): Promise<AdminAuthorRow> {
	const now = new Date();
	const [row] = await db
		.insert(authors)
		.values({
			id: randomUUID(),
			displayName: input.displayName,
			slug: input.slug,
			bio: input.bio,
			avatarUrl: input.avatarUrl,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	return row;
}

export async function updateAdminAuthor(
	id: string,
	input: AdminAuthorInput,
	db: Database = getDb(),
): Promise<AdminAuthorRow | null> {
	const [row] = await db
		.update(authors)
		.set({
			displayName: input.displayName,
			slug: input.slug,
			bio: input.bio,
			avatarUrl: input.avatarUrl,
			updatedAt: new Date(),
		})
		.where(eq(authors.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminAuthor(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(authors)
		.where(eq(authors.id, id))
		.returning({ id: authors.id });
	return Boolean(row);
}
