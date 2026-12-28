import {
	type ValidationErrors,
	isPlainObject,
	parseImageUrl,
	parseLimitOffsetQuery,
	parseOptionalText,
	parseRequiredText,
	parseSlug,
} from "./admin-validation.ts";

export const AUTHOR_BODY_LIMIT_BYTES = 16 * 1024;
export const AUTHOR_NAME_MAX_LENGTH = 120;
export const AUTHOR_SLUG_MAX_LENGTH = 100;
export const AUTHOR_BIO_MAX_LENGTH = 1_000;
export const AUTHOR_AVATAR_URL_MAX_LENGTH = 600;

export interface AdminAuthorInput {
	displayName: string;
	slug: string;
	bio: string | null;
	avatarUrl: string | null;
}

export interface AdminAuthorListQuery {
	search?: string;
	limit: number;
	offset: number;
}

export interface AuthorRowLike {
	id: string;
	displayName: string;
	slug: string;
	bio: string | null;
	avatarUrl: string | null;
}

export interface AdminAuthorItem {
	id: string;
	displayName: string;
	slug: string;
	bio: string | null;
	avatarUrl: string | null;
}

export function parseAuthorInput(
	input: unknown,
): { ok: true; data: AdminAuthorInput } | { ok: false; errors: ValidationErrors } {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const errors: ValidationErrors = {};
	const displayName = parseRequiredText(
		input.displayName,
		"displayName",
		"Nama penulis",
		AUTHOR_NAME_MAX_LENGTH,
		errors,
	);
	const slug = parseSlug(
		input.slug,
		"slug",
		"Slug penulis",
		AUTHOR_SLUG_MAX_LENGTH,
		errors,
	);
	const bio = parseOptionalText(
		input.bio,
		"bio",
		AUTHOR_BIO_MAX_LENGTH,
		errors,
	);
	const avatarRaw = parseOptionalText(
		input.avatarUrl,
		"avatarUrl",
		AUTHOR_AVATAR_URL_MAX_LENGTH,
		errors,
	);
	const avatarUrl = parseImageUrl(
		avatarRaw,
		"avatarUrl",
		errors,
		AUTHOR_AVATAR_URL_MAX_LENGTH,
	);
	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return { ok: true, data: { displayName, slug, bio, avatarUrl } };
}

export function parseAuthorListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminAuthorListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, {
		defaultLimit: 50,
		maxLimit: 100,
	});
	if (!base.ok) return base;
	const searchRaw = searchParams.get("q")?.trim();
	if (searchRaw && searchRaw.length > 100) {
		return { ok: false, message: "Parameter pencarian terlalu panjang." };
	}
	const query: AdminAuthorListQuery = { ...base.query };
	if (searchRaw) query.search = searchRaw;
	return { ok: true, query };
}

export function serializeAuthor(row: AuthorRowLike): AdminAuthorItem {
	return {
		id: row.id,
		displayName: row.displayName,
		slug: row.slug,
		bio: row.bio,
		avatarUrl: row.avatarUrl,
	};
}
