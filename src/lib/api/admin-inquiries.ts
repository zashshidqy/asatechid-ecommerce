import { isStrictUuid } from "./identifiers.ts";

export const ADMIN_INQUIRY_STATUSES = [
	"new",
	"contacted",
	"closed",
	"spam",
] as const;

export type AdminInquiryStatus = (typeof ADMIN_INQUIRY_STATUSES)[number];

export function isAdminInquiryStatus(
	value: unknown,
): value is AdminInquiryStatus {
	return (
		typeof value === "string" &&
		(ADMIN_INQUIRY_STATUSES as readonly string[]).includes(value)
	);
}

/**
 * Inquiry ids are generated as UUIDs by the backend. Rejecting malformed ids
 * before hitting the database keeps invalid URLs cheap and deterministic.
 */
export function isInquiryId(value: string): boolean {
	return isStrictUuid(value);
}

export interface AdminInquiryItem {
	id: string;
	name: string;
	email: string | null;
	phone: string | null;
	message: string;
	productId: string | null;
	sourceUrl: string | null;
	status: AdminInquiryStatus;
	consentAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface InquiryRowLike {
	id: string;
	name: string;
	email: string | null;
	phone: string | null;
	message: string;
	productId: string | null;
	sourceUrl: string | null;
	status: AdminInquiryStatus;
	consentAt: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

export function serializeAdminInquiry(row: InquiryRowLike): AdminInquiryItem {
	return {
		id: row.id,
		name: row.name,
		email: row.email,
		phone: row.phone,
		message: row.message,
		productId: row.productId,
		sourceUrl: row.sourceUrl,
		status: row.status,
		consentAt: row.consentAt ? row.consentAt.toISOString() : null,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export interface InquiryListQuery {
	status?: AdminInquiryStatus;
	limit: number;
	offset: number;
}

export type InquiryListQueryResult =
	| { ok: true; query: InquiryListQuery }
	| { ok: false; message: string };

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const INTEGER_PATTERN = /^\d+$/;

/**
 * Parses admin inquiry list filters strictly instead of silently accepting
 * malformed pagination values.
 */
export function parseInquiryListQuery(
	searchParams: URLSearchParams,
): InquiryListQueryResult {
	const statusRaw = searchParams.get("status")?.trim();
	let status: AdminInquiryStatus | undefined;
	if (statusRaw) {
		if (!isAdminInquiryStatus(statusRaw)) {
			return { ok: false, message: "Filter status tidak valid." };
		}
		status = statusRaw;
	}

	const limitRaw = searchParams.get("limit")?.trim();
	let limit = DEFAULT_LIMIT;
	if (limitRaw) {
		if (!INTEGER_PATTERN.test(limitRaw)) {
			return { ok: false, message: "Parameter limit tidak valid." };
		}
		const parsed = Number(limitRaw);
		if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_LIMIT) {
			return { ok: false, message: "Parameter limit tidak valid." };
		}
		limit = parsed;
	}

	const offsetRaw = searchParams.get("offset")?.trim();
	let offset = 0;
	if (offsetRaw) {
		if (!INTEGER_PATTERN.test(offsetRaw)) {
			return { ok: false, message: "Parameter offset tidak valid." };
		}
		const parsed = Number(offsetRaw);
		if (!Number.isSafeInteger(parsed) || parsed < 0) {
			return { ok: false, message: "Parameter offset tidak valid." };
		}
		offset = parsed;
	}

	const query: InquiryListQuery = { limit, offset };
	if (status) query.status = status;
	return { ok: true, query };
}

export type InquiryStatusUpdateResult =
	| { ok: true; status: AdminInquiryStatus }
	| { ok: false; message: string };

export function parseInquiryStatusUpdate(
	input: unknown,
): InquiryStatusUpdateResult {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		return { ok: false, message: "Data pembaruan tidak valid." };
	}
	const record = input as Record<string, unknown>;
	if (!isAdminInquiryStatus(record.status)) {
		return { ok: false, message: "Status inquiry tidak valid." };
	}
	return { ok: true, status: record.status };
}
