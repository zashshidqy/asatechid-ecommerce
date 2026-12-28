import { randomUUID } from "node:crypto";
import { getDb, type Database } from "../client.ts";
import { inquiries } from "../schema/index.ts";

export type InquiryRow = typeof inquiries.$inferSelect;

export interface CreateInquiryInput {
	name: string;
	email?: string | null;
	phone?: string | null;
	message: string;
	productId?: string | null;
	sourceUrl?: string | null;
	consentAt?: Date | null;
}

/**
 * Persists a validated inquiry. Validation, rate limiting, and honeypot checks
 * belong to the API route; this repository only performs the insert.
 */
export async function createInquiry(
	input: CreateInquiryInput,
	db: Database = getDb(),
): Promise<InquiryRow> {
	const [inquiry] = await db
		.insert(inquiries)
		.values({
			id: randomUUID(),
			name: input.name,
			email: input.email ?? null,
			phone: input.phone ?? null,
			message: input.message,
			productId: input.productId ?? null,
			sourceUrl: input.sourceUrl ?? null,
			consentAt: input.consentAt ?? null,
		})
		.returning();
	return inquiry;
}
