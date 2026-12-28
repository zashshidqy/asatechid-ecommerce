import { and, desc, eq, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import { inquiries } from "../../schema/index.ts";
import {
	buildPage,
	normalizePagination,
	type PaginatedResult,
	type PaginationInput,
} from "../pagination.ts";

export type InquiryRow = typeof inquiries.$inferSelect;
export type InquiryStatus = InquiryRow["status"];

export interface AdminInquiryListOptions extends PaginationInput {
	status?: InquiryStatus;
}

/**
 * Admin-only read. Callers must pass through the server-side admin guard
 * before using this repository.
 */
export async function listInquiries(
	options: AdminInquiryListOptions = {},
	db: Database = getDb(),
): Promise<PaginatedResult<InquiryRow>> {
	const { limit, offset } = normalizePagination(options, {
		limit: 20,
		maxLimit: 100,
	});

	const filters: SQL[] = [];
	if (options.status) filters.push(eq(inquiries.status, options.status));

	const rows = await db
		.select()
		.from(inquiries)
		.where(filters.length > 0 ? and(...filters) : undefined)
		.orderBy(desc(inquiries.createdAt))
		.limit(limit + 1)
		.offset(offset);

	return buildPage(rows, limit, offset);
}

export async function updateInquiryStatus(
	id: string,
	status: InquiryStatus,
	db: Database = getDb(),
): Promise<InquiryRow | null> {
	const [row] = await db
		.update(inquiries)
		.set({ status, updatedAt: new Date() })
		.where(eq(inquiries.id, id))
		.returning();
	return row ?? null;
}
