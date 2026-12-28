import {
	type ValidationErrors,
	parseBoolean,
	parseHttpUrl,
	parseImageUrl,
	parseLimitOffsetQuery,
	parseOptionalDateTime,
	parseOptionalText,
	parseRequiredText,
	parseSlug,
} from "./admin-validation.ts";

export const TAXONOMY_BODY_LIMIT_BYTES = 16 * 1024;
export const TAXONOMY_NAME_MAX_LENGTH = 120;
export const TAXONOMY_SLUG_MAX_LENGTH = 100;
export const TAXONOMY_DESCRIPTION_MAX_LENGTH = 1_200;
export const TAXONOMY_URL_MAX_LENGTH = 500;
export const TAXONOMY_SEARCH_MAX_LENGTH = 100;

export type CategoryKindValue = "product" | "post";

export interface AdminCategoryInput {
	kind: CategoryKindValue;
	name: string;
	slug: string;
	description: string | null;
	isPublished: boolean;
}

export interface AdminBrandInput {
	name: string;
	slug: string;
	description: string | null;
	logoUrl: string | null;
	logoAlt: string | null;
	website: string | null;
	isPublished: boolean;
	publishedAt: Date | null | undefined;
}

export interface AdminTagInput {
	name: string;
	slug: string;
}

export type ParseResult<T> =
	| { ok: true; data: T }
	| { ok: false; errors: ValidationErrors };

export interface AdminCategoryListQuery {
	kind?: CategoryKindValue;
	published?: boolean;
	search?: string;
	limit: number;
	offset: number;
}

export interface AdminBrandListQuery {
	published?: boolean;
	search?: string;
	limit: number;
	offset: number;
}

export interface AdminTagListQuery {
	search?: string;
	limit: number;
	offset: number;
}

export interface CategorySummaryRowLike {
	id: string;
	kind: CategoryKindValue;
	name: string;
	slug: string;
	description: string | null;
	isPublished: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface BrandSummaryRowLike {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	logoUrl: string | null;
	logoAlt: string | null;
	website: string | null;
	isPublished: boolean;
	publishedAt: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface TagSummaryRowLike {
	id: string;
	name: string;
	slug: string;
}

export interface AdminCategoryItem {
	id: string;
	kind: CategoryKindValue;
	name: string;
	slug: string;
	description: string | null;
	isPublished: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface AdminBrandItem {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	logoUrl: string | null;
	logoAlt: string | null;
	website: string | null;
	isPublished: boolean;
	publishedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface AdminTagItem {
	id: string;
	name: string;
	slug: string;
}

function parseCategoryKind(
	value: unknown,
	field: string,
	errors: ValidationErrors,
): CategoryKindValue {
	if (value === "product" || value === "post") return value;
	errors[field] = "Jenis kategori tidak valid.";
	return "product";
}

export function parseCategoryInput(input: unknown): ParseResult<AdminCategoryInput> {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const record = input as Record<string, unknown>;
	const errors: ValidationErrors = {};

	const kind = parseCategoryKind(record.kind, "kind", errors);
	const name = parseRequiredText(
		record.name,
		"name",
		"Nama kategori",
		TAXONOMY_NAME_MAX_LENGTH,
		errors,
	);
	const slug = parseSlug(
		record.slug,
		"slug",
		"Slug kategori",
		TAXONOMY_SLUG_MAX_LENGTH,
		errors,
	);
	const description = parseOptionalText(
		record.description,
		"description",
		TAXONOMY_DESCRIPTION_MAX_LENGTH,
		errors,
	);
	const isPublished = parseBoolean(record.isPublished, "isPublished", errors);

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return { ok: true, data: { kind, name, slug, description, isPublished } };
}

export function parseBrandInput(input: unknown): ParseResult<AdminBrandInput> {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const record = input as Record<string, unknown>;
	const errors: ValidationErrors = {};

	const name = parseRequiredText(
		record.name,
		"name",
		"Nama brand",
		TAXONOMY_NAME_MAX_LENGTH,
		errors,
	);
	const slug = parseSlug(
		record.slug,
		"slug",
		"Slug brand",
		TAXONOMY_SLUG_MAX_LENGTH,
		errors,
	);
	const description = parseOptionalText(
		record.description,
		"description",
		TAXONOMY_DESCRIPTION_MAX_LENGTH,
		errors,
	);
	const logoRaw = parseOptionalText(
		record.logoUrl,
		"logoUrl",
		TAXONOMY_URL_MAX_LENGTH,
		errors,
	);
	const logoUrl = parseImageUrl(logoRaw, "logoUrl", errors, TAXONOMY_URL_MAX_LENGTH);
	const logoAlt = parseOptionalText(
		record.logoAlt,
		"logoAlt",
		TAXONOMY_NAME_MAX_LENGTH,
		errors,
	);
	const websiteRaw = parseOptionalText(
		record.website,
		"website",
		TAXONOMY_URL_MAX_LENGTH,
		errors,
	);
	const website = parseHttpUrl(
		websiteRaw,
		"website",
		errors,
		TAXONOMY_URL_MAX_LENGTH,
	);
	const isPublished = parseBoolean(record.isPublished, "isPublished", errors);
	const publishedAt = parseOptionalDateTime(
		record.publishedAt,
		"publishedAt",
		errors,
	);

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return {
		ok: true,
		data: {
			name,
			slug,
			description,
			logoUrl,
			logoAlt,
			website,
			isPublished,
			publishedAt,
		},
	};
}

export function parseTagInput(input: unknown): ParseResult<AdminTagInput> {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const record = input as Record<string, unknown>;
	const errors: ValidationErrors = {};

	const name = parseRequiredText(
		record.name,
		"name",
		"Nama tag",
		TAXONOMY_NAME_MAX_LENGTH,
		errors,
	);
	const slug = parseSlug(
		record.slug,
		"slug",
		"Slug tag",
		TAXONOMY_SLUG_MAX_LENGTH,
		errors,
	);

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return { ok: true, data: { name, slug } };
}

function parseSearch(
	searchParams: URLSearchParams,
): { ok: true; value?: string } | { ok: false; message: string } {
	const raw = searchParams.get("q")?.trim();
	if (!raw) return { ok: true };
	if (raw.length > TAXONOMY_SEARCH_MAX_LENGTH) {
		return { ok: false, message: "Parameter pencarian terlalu panjang." };
	}
	return { ok: true, value: raw };
}

export function parseCategoryListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminCategoryListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, { defaultLimit: 50, maxLimit: 100 });
	if (!base.ok) return base;

	const kindRaw = searchParams.get("kind")?.trim();
	let kind: CategoryKindValue | undefined;
	if (kindRaw) {
		if (kindRaw !== "product" && kindRaw !== "post") {
			return { ok: false, message: "Filter jenis kategori tidak valid." };
		}
		kind = kindRaw;
	}

	const statusRaw = searchParams.get("status")?.trim();
	let published: boolean | undefined;
	if (statusRaw) {
		if (statusRaw === "published") published = true;
		else if (statusRaw === "draft") published = false;
		else return { ok: false, message: "Filter status tidak valid." };
	}

	const search = parseSearch(searchParams);
	if (!search.ok) return search;

	const query: AdminCategoryListQuery = { ...base.query };
	if (kind) query.kind = kind;
	if (published !== undefined) query.published = published;
	if (search.value) query.search = search.value;
	return { ok: true, query };
}

export function parseBrandListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminBrandListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, { defaultLimit: 50, maxLimit: 100 });
	if (!base.ok) return base;

	const statusRaw = searchParams.get("status")?.trim();
	let published: boolean | undefined;
	if (statusRaw) {
		if (statusRaw === "published") published = true;
		else if (statusRaw === "draft") published = false;
		else return { ok: false, message: "Filter status tidak valid." };
	}

	const search = parseSearch(searchParams);
	if (!search.ok) return search;

	const query: AdminBrandListQuery = { ...base.query };
	if (published !== undefined) query.published = published;
	if (search.value) query.search = search.value;
	return { ok: true, query };
}

export function parseTagListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminTagListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, { defaultLimit: 50, maxLimit: 100 });
	if (!base.ok) return base;

	const search = parseSearch(searchParams);
	if (!search.ok) return search;

	const query: AdminTagListQuery = { ...base.query };
	if (search.value) query.search = search.value;
	return { ok: true, query };
}

export function serializeCategory(row: CategorySummaryRowLike): AdminCategoryItem {
	return {
		id: row.id,
		kind: row.kind,
		name: row.name,
		slug: row.slug,
		description: row.description,
		isPublished: row.isPublished,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function serializeBrand(row: BrandSummaryRowLike): AdminBrandItem {
	return {
		id: row.id,
		name: row.name,
		slug: row.slug,
		description: row.description,
		logoUrl: row.logoUrl,
		logoAlt: row.logoAlt,
		website: row.website,
		isPublished: row.isPublished,
		publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function serializeTag(row: TagSummaryRowLike): AdminTagItem {
	return { id: row.id, name: row.name, slug: row.slug };
}
