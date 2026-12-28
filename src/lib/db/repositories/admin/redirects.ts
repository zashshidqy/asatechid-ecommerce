import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb, type Database } from "../../client.ts";
import { redirects } from "../../schema/index.ts";
import {
	buildPage,
	normalizePagination,
	type PaginatedResult,
	type PaginationInput,
} from "../pagination.ts";

export type RedirectRow = typeof redirects.$inferSelect;

export interface AdminRedirectListOptions extends PaginationInput {
	active?: boolean;
}

export interface RedirectWriteInput {
	fromPath: string;
	toPath: string;
	statusCode: number;
	isActive: boolean;
}

/**
 * Admin-only redirect reads/writes. Public redirect resolution stays in
 * `repositories/redirects.ts`.
 */
export async function listRedirects(
	options: AdminRedirectListOptions = {},
	db: Database = getDb(),
): Promise<PaginatedResult<RedirectRow>> {
	const { limit, offset } = normalizePagination(options, {
		limit: 20,
		maxLimit: 50,
	});

	const filters: SQL[] = [];
	if (typeof options.active === "boolean") {
		filters.push(eq(redirects.isActive, options.active));
	}

	const rows = await db
		.select()
		.from(redirects)
		.where(filters.length > 0 ? and(...filters) : undefined)
		.orderBy(desc(redirects.createdAt), asc(redirects.fromPath))
		.limit(limit + 1)
		.offset(offset);

	return buildPage(rows, limit, offset);
}

export async function getRedirectById(
	id: string,
	db: Database = getDb(),
): Promise<RedirectRow | null> {
	if (!id) return null;
	const [row] = await db
		.select()
		.from(redirects)
		.where(eq(redirects.id, id))
		.limit(1);
	return row ?? null;
}

export async function findRedirectByFromPath(
	fromPath: string,
	db: Database = getDb(),
): Promise<RedirectRow | null> {
	if (!fromPath) return null;
	const [row] = await db
		.select()
		.from(redirects)
		.where(eq(redirects.fromPath, fromPath))
		.limit(1);
	return row ?? null;
}

export async function createRedirect(
	input: RedirectWriteInput,
	db: Database = getDb(),
): Promise<RedirectRow> {
	const [row] = await db
		.insert(redirects)
		.values({
			id: randomUUID(),
			...input,
		})
		.returning();
	return row;
}

export async function updateRedirect(
	id: string,
	input: RedirectWriteInput,
	db: Database = getDb(),
): Promise<RedirectRow | null> {
	const [row] = await db
		.update(redirects)
		.set(input)
		.where(eq(redirects.id, id))
		.returning();
	return row ?? null;
}

export async function deleteRedirect(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(redirects)
		.where(eq(redirects.id, id))
		.returning({ id: redirects.id });
	return Boolean(row);
}
