import {
	analyzePageBody,
	parsePageBodyText,
	type PortableTextBlock,
} from "./admin-pages.ts";
import { isUuid } from "./identifiers.ts";
import {
	type ValidationErrors,
	hasOwn,
	isPlainObject,
	parseHttpUrl,
	parseImageUrl,
	parseLimitOffsetQuery,
	parseOptionalDateTime,
	parseOptionalText,
	parseOptionalUuid,
	parseRequiredText,
	parseSlug,
} from "./admin-validation.ts";

export const POST_BODY_LIMIT_BYTES = 64 * 1024;
export const POST_TITLE_MAX_LENGTH = 180;
export const POST_SLUG_MAX_LENGTH = 100;
export const POST_EXCERPT_MAX_LENGTH = 600;
export const POST_FEATURED_ALT_MAX_LENGTH = 200;
export const POST_AUTHOR_ROLE_MAX_LENGTH = 100;
export const POST_SEO_TITLE_MAX_LENGTH = 160;
export const POST_SEO_DESCRIPTION_MAX_LENGTH = 320;
export const POST_URL_MAX_LENGTH = 500;
export const POST_MAX_TAGS = 20;
export const POST_MAX_RELATED = 10;

export type PostStatusValue = "draft" | "published" | "archived";
const POST_STATUSES = new Set<string>(["draft", "published", "archived"]);

export interface AdminPostInput {
	title: string;
	slug: string;
	excerpt: string | null;
	body?: PortableTextBlock[];
	authorId: string | null;
	authorRole: string | null;
	categoryId: string | null;
	featuredImageUrl: string | null;
	featuredImageAlt: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	status: PostStatusValue;
	publishedAt: Date | null | undefined;
	tagIds: string[];
	relatedPostIds: string[];
}

export type AdminPostParseResult =
	| { ok: true; data: AdminPostInput }
	| { ok: false; errors: ValidationErrors };

export interface AdminPostListQuery {
	status?: PostStatusValue;
	search?: string;
	limit: number;
	offset: number;
}

export interface PostSummaryRowLike {
	id: string;
	title: string;
	slug: string;
	excerpt: string | null;
	status: PostStatusValue;
	publishedAt: Date | null;
	categoryId: string | null;
	authorId: string | null;
	featuredImageUrl: string | null;
	updatedAt: Date;
	category?: { name: string } | null;
	author?: { displayName: string } | null;
}

export interface PostDetailRowLike extends PostSummaryRowLike {
	authorRole: string | null;
	featuredImageAlt: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	body: unknown;
	createdAt: Date;
	tags: Array<{ tag?: { id: string } | null }>;
	related: Array<{ relatedPostId: string }>;
}

export interface AdminPostSummary {
	id: string;
	title: string;
	slug: string;
	excerpt: string | null;
	status: PostStatusValue;
	publishedAt: string | null;
	categoryId: string | null;
	categoryName: string | null;
	authorId: string | null;
	authorName: string | null;
	featuredImageUrl: string | null;
	updatedAt: string;
}

export interface AdminPostItem extends AdminPostSummary {
	authorRole: string | null;
	featuredImageAlt: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	bodyText: string | null;
	bodyEditable: boolean;
	bodyBlockCount: number;
	tagIds: string[];
	relatedPostIds: string[];
	createdAt: string;
}

function parseStatus(
	value: unknown,
	errors: ValidationErrors,
): PostStatusValue {
	if (typeof value === "string" && POST_STATUSES.has(value)) {
		return value as PostStatusValue;
	}
	errors.status = "Status artikel tidak valid.";
	return "draft";
}

function parseUuidList(
	value: unknown,
	field: string,
	max: number,
	message: string,
	errors: ValidationErrors,
): string[] {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value)) {
		errors[field] = message;
		return [];
	}
	if (value.length > max) {
		errors[field] = `Maksimal ${max} pilihan.`;
		return [];
	}
	const seen = new Set<string>();
	const result: string[] = [];
	for (const entry of value) {
		if (typeof entry !== "string" || !isUuid(entry.trim())) {
			errors[field] = message;
			return [];
		}
		const id = entry.trim();
		if (seen.has(id)) continue;
		seen.add(id);
		result.push(id);
	}
	return result;
}

export function parsePostInput(input: unknown): AdminPostParseResult {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const errors: ValidationErrors = {};

	const title = parseRequiredText(
		input.title,
		"title",
		"Judul artikel",
		POST_TITLE_MAX_LENGTH,
		errors,
	);
	const slug = parseSlug(
		input.slug,
		"slug",
		"Slug artikel",
		POST_SLUG_MAX_LENGTH,
		errors,
	);
	const excerpt = parseOptionalText(
		input.excerpt,
		"excerpt",
		POST_EXCERPT_MAX_LENGTH,
		errors,
	);
	const authorId = parseOptionalUuid(input.authorId, "authorId", errors);
	const authorRole = parseOptionalText(
		input.authorRole,
		"authorRole",
		POST_AUTHOR_ROLE_MAX_LENGTH,
		errors,
	);
	const categoryId = parseOptionalUuid(input.categoryId, "categoryId", errors);

	const featuredRaw = parseOptionalText(
		input.featuredImageUrl,
		"featuredImageUrl",
		POST_URL_MAX_LENGTH,
		errors,
	);
	const featuredImageUrl = parseImageUrl(
		featuredRaw,
		"featuredImageUrl",
		errors,
		POST_URL_MAX_LENGTH,
	);
	const featuredImageAlt = parseOptionalText(
		input.featuredImageAlt,
		"featuredImageAlt",
		POST_FEATURED_ALT_MAX_LENGTH,
		errors,
	);

	const seoTitle = parseOptionalText(
		input.seoTitle,
		"seoTitle",
		POST_SEO_TITLE_MAX_LENGTH,
		errors,
	);
	const seoDescription = parseOptionalText(
		input.seoDescription,
		"seoDescription",
		POST_SEO_DESCRIPTION_MAX_LENGTH,
		errors,
	);
	const canonicalRaw = parseOptionalText(
		input.canonicalUrl,
		"canonicalUrl",
		POST_URL_MAX_LENGTH,
		errors,
	);
	const canonicalUrl = parseHttpUrl(
		canonicalRaw,
		"canonicalUrl",
		errors,
		POST_URL_MAX_LENGTH,
	);

	if (typeof input.noindex !== "boolean") {
		errors.noindex = "Nilai harus berupa boolean.";
	}
	const noindex = input.noindex === true;
	const status = parseStatus(input.status, errors);
	const publishedAt = parseOptionalDateTime(
		input.publishedAt,
		"publishedAt",
		errors,
	);

	let body: PortableTextBlock[] | undefined;
	if (hasOwn(input, "body") && input.body !== undefined) {
		if (typeof input.body !== "string") {
			errors.body = "Isi artikel harus berupa teks.";
		} else {
			const parsed = parsePageBodyText(input.body);
			if (!parsed.ok) errors.body = parsed.message;
			else body = parsed.blocks;
		}
	}

	const tagIds = parseUuidList(
		input.tagIds,
		"tagIds",
		POST_MAX_TAGS,
		"Referensi tag tidak valid.",
		errors,
	);
	const relatedPostIds = parseUuidList(
		input.relatedPostIds,
		"relatedPostIds",
		POST_MAX_RELATED,
		"Referensi artikel terkait tidak valid.",
		errors,
	);

	if (Object.keys(errors).length > 0) return { ok: false, errors };

	const data: AdminPostInput = {
		title,
		slug,
		excerpt,
		authorId,
		authorRole,
		categoryId,
		featuredImageUrl,
		featuredImageAlt,
		seoTitle,
		seoDescription,
		canonicalUrl,
		noindex,
		status,
		publishedAt,
		tagIds,
		relatedPostIds,
	};
	if (body !== undefined) data.body = body;
	return { ok: true, data };
}

export function parsePostListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminPostListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, {
		defaultLimit: 20,
		maxLimit: 50,
	});
	if (!base.ok) return base;

	const statusRaw = searchParams.get("status")?.trim();
	let status: PostStatusValue | undefined;
	if (statusRaw) {
		if (!POST_STATUSES.has(statusRaw)) {
			return { ok: false, message: "Filter status tidak valid." };
		}
		status = statusRaw as PostStatusValue;
	}

	const searchRaw = searchParams.get("q")?.trim();
	let search: string | undefined;
	if (searchRaw) {
		if (searchRaw.length > 100) {
			return { ok: false, message: "Parameter pencarian terlalu panjang." };
		}
		search = searchRaw;
	}

	const query: AdminPostListQuery = { ...base.query };
	if (status) query.status = status;
	if (search) query.search = search;
	return { ok: true, query };
}

export function describePostBody(blocks: unknown): {
	editable: boolean;
	text: string | null;
	blockCount: number;
} {
	const list = Array.isArray(blocks) ? blocks : [];
	if (list.length === 0) {
		return { editable: true, text: "", blockCount: 0 };
	}
	return analyzePageBody(list);
}

export function serializePostSummary(row: PostSummaryRowLike): AdminPostSummary {
	return {
		id: row.id,
		title: row.title,
		slug: row.slug,
		excerpt: row.excerpt,
		status: row.status,
		publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
		categoryId: row.categoryId,
		categoryName: row.category?.name ?? null,
		authorId: row.authorId,
		authorName: row.author?.displayName ?? null,
		featuredImageUrl: row.featuredImageUrl,
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function serializePostItem(row: PostDetailRowLike): AdminPostItem {
	const body = describePostBody(row.body);
	return {
		...serializePostSummary(row),
		authorRole: row.authorRole,
		featuredImageAlt: row.featuredImageAlt,
		seoTitle: row.seoTitle,
		seoDescription: row.seoDescription,
		canonicalUrl: row.canonicalUrl,
		noindex: row.noindex,
		bodyText: body.text,
		bodyEditable: body.editable,
		bodyBlockCount: body.blockCount,
		tagIds: (row.tags ?? [])
			.map((link) => link.tag?.id)
			.filter((id): id is string => typeof id === "string"),
		relatedPostIds: (row.related ?? []).map((link) => link.relatedPostId),
		createdAt: row.createdAt.toISOString(),
	};
}
