export interface PaginationInput {
	limit?: number;
	offset?: number;
}

export interface Pagination {
	limit: number;
	offset: number;
}

const DEFAULT_MAX_LIMIT = 50;
const DEFAULT_MAX_OFFSET = 100_000;

/**
 * Normalizes caller-supplied pagination so a public API can never request an
 * unbounded result set or an absurdly deep offset (which is also a cheap way
 * to make PostgreSQL scan and discard many rows). Invalid values fall back to
 * safe defaults instead of producing SQL errors.
 */
export function normalizePagination(
	input: PaginationInput = {},
	defaults: { limit?: number; maxLimit?: number; maxOffset?: number } = {},
): Pagination {
	const defaultLimit = Math.max(1, defaults.limit ?? 20);
	const maxLimit = Math.max(1, defaults.maxLimit ?? DEFAULT_MAX_LIMIT);
	const maxOffset = Math.max(0, defaults.maxOffset ?? DEFAULT_MAX_OFFSET);
	const requestedLimit =
		typeof input.limit === "number" && Number.isFinite(input.limit)
			? Math.trunc(input.limit)
			: defaultLimit;
	const requestedOffset =
		typeof input.offset === "number" && Number.isFinite(input.offset)
			? Math.trunc(input.offset)
			: 0;

	return {
		limit: Math.min(maxLimit, Math.max(1, requestedLimit)),
		offset: Math.min(maxOffset, Math.max(0, requestedOffset)),
	};
}

export interface PaginatedResult<T> {
	items: T[];
	/** Offset to request the next page, or null when this is the last page. */
	nextOffset: number | null;
}

/**
 * Turns a query that fetched `limit + 1` rows into a page result, so callers
 * can detect another page without issuing a second count query.
 */
export function buildPage<T>(
	fetchedRows: T[],
	limit: number,
	offset: number,
): PaginatedResult<T> {
	const hasMore = fetchedRows.length > limit;
	return {
		items: hasMore ? fetchedRows.slice(0, limit) : fetchedRows,
		nextOffset: hasMore ? offset + limit : null,
	};
}

export function escapeLikePattern(value: string): string {
	return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export function anyDate(value: Date | undefined): Date {
	return value instanceof Date ? value : new Date();
}
