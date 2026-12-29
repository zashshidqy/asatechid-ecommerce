/**
 * Shared field validators for the custom admin API. All helpers are pure and
 * side-effect free so they can be unit tested without a database.
 */

import { isUuid } from "./identifiers.ts";

export const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const UUID_PATTERN =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const WHITESPACE = /\s/;
const INTEGER_PATTERN = /^\d+$/;

export interface ValidationErrors {
	[key: string]: string;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function hasOwn(input: Record<string, unknown>, key: string): boolean {
	return Object.prototype.hasOwnProperty.call(input, key);
}

export function parseRequiredText(
	value: unknown,
	field: string,
	label: string,
	maxLength: number,
	errors: ValidationErrors,
): string {
	if (typeof value !== "string") {
		errors[field] = `${label} wajib diisi.`;
		return "";
	}
	const trimmed = value.trim();
	if (!trimmed) {
		errors[field] = `${label} wajib diisi.`;
		return "";
	}
	if (trimmed.length > maxLength) {
		errors[field] = `${label} maksimal ${maxLength} karakter.`;
		return "";
	}
	if (CONTROL_CHARS.test(trimmed)) {
		errors[field] = `${label} mengandung karakter yang tidak diizinkan.`;
		return "";
	}
	return trimmed;
}

export function parseOptionalText(
	value: unknown,
	field: string,
	maxLength: number,
	errors: ValidationErrors,
): string | null {
	if (value === undefined || value === null) return null;
	if (typeof value !== "string") {
		errors[field] = "Nilai tidak valid.";
		return null;
	}
	const trimmed = value.trim();
	if (!trimmed) return null;
	if (trimmed.length > maxLength) {
		errors[field] = `Maksimal ${maxLength} karakter.`;
		return null;
	}
	if (CONTROL_CHARS.test(trimmed)) {
		errors[field] = "Nilai mengandung karakter yang tidak diizinkan.";
		return null;
	}
	return trimmed;
}

export function parseSlug(
	value: unknown,
	field: string,
	label: string,
	maxLength: number,
	errors: ValidationErrors,
): string {
	const slug = typeof value === "string" ? value.trim() : "";
	if (!slug) {
		errors[field] = `${label} wajib diisi.`;
		return "";
	}
	if (slug.length > maxLength) {
		errors[field] = `${label} maksimal ${maxLength} karakter.`;
		return "";
	}
	if (!SLUG_PATTERN.test(slug)) {
		errors[field] =
			"Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung tunggal.";
		return "";
	}
	return slug;
}

export function parseBoolean(
	value: unknown,
	field: string,
	errors: ValidationErrors,
): boolean {
	if (typeof value !== "boolean") {
		errors[field] = "Nilai harus berupa boolean.";
		return false;
	}
	return value;
}

export function parseHttpUrl(
	raw: string | null,
	field: string,
	errors: ValidationErrors,
	maxLength = 500,
): string | null {
	if (!raw) return null;
	if (raw.length > maxLength) {
		errors[field] = `Maksimal ${maxLength} karakter.`;
		return null;
	}
	if (CONTROL_CHARS.test(raw) || WHITESPACE.test(raw) || raw.includes("\\")) {
		errors[field] =
			"URL tidak boleh mengandung spasi, backslash, atau karakter kontrol.";
		return null;
	}
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			errors[field] = "URL harus memakai http atau https.";
			return null;
		}
		if (parsed.username || parsed.password) {
			errors[field] = "URL tidak boleh berisi kredensial.";
			return null;
		}
		if (parsed.hash) {
			errors[field] = "URL tidak boleh memiliki fragmen.";
			return null;
		}
		return parsed.href;
	} catch {
		errors[field] = "URL tidak valid.";
		return null;
	}
}

/**
 * Media/image URL validator: accepts a site-relative path (`/media/...`) or an
 * absolute http(s) URL. Protocol-relative `//host` values are rejected.
 */
export function parseImageUrl(
	raw: string | null,
	field: string,
	errors: ValidationErrors,
	maxLength = 600,
): string | null {
	if (!raw) return null;
	if (raw.length > maxLength) {
		errors[field] = `Maksimal ${maxLength} karakter.`;
		return null;
	}
	if (CONTROL_CHARS.test(raw) || WHITESPACE.test(raw) || raw.includes("\\")) {
		errors[field] =
			"URL gambar tidak boleh mengandung spasi, backslash, atau karakter kontrol.";
		return null;
	}
	if (raw.startsWith("/")) {
		if (raw.startsWith("//")) {
			errors[field] = "URL gambar tidak boleh diawali dua garis miring.";
			return null;
		}
		if (raw.includes("..")) {
			errors[field] = "URL gambar tidak boleh memuat segmen relatif.";
			return null;
		}
		return raw;
	}
	return parseHttpUrl(raw, field, errors, maxLength);
}

/**
 * Parses an optional ISO-8601 datetime. Returns `undefined` when the field is
 * absent, `null` when explicitly cleared, and a Date when valid.
 */
export function parseOptionalDateTime(
	value: unknown,
	field: string,
	errors: ValidationErrors,
): Date | null | undefined {
	if (value === undefined) return undefined;
	if (value === null || value === "") return null;
	if (typeof value !== "string") {
		errors[field] = "Tanggal tidak valid.";
		return undefined;
	}
	const trimmed = value.trim();
	if (!trimmed) return null;
	const parsed = new Date(trimmed);
	if (!Number.isFinite(parsed.getTime())) {
		errors[field] = "Tanggal tidak valid.";
		return undefined;
	}
	return parsed;
}

export function parseOptionalUuid(
	value: unknown,
	field: string,
	errors: ValidationErrors,
): string | null {
	if (value === undefined || value === null || value === "") return null;
	if (typeof value !== "string" || !isUuid(value.trim())) {
		errors[field] = "Referensi data tidak valid.";
		return null;
	}
	return value.trim();
}

export interface ListQuery {
	limit: number;
	offset: number;
}

export function parseLimitOffsetQuery(
	searchParams: URLSearchParams,
	options: { defaultLimit?: number; maxLimit?: number } = {},
): { ok: true; query: ListQuery } | { ok: false; message: string } {
	const defaultLimit = options.defaultLimit ?? 20;
	const maxLimit = options.maxLimit ?? 50;

	const limitRaw = searchParams.get("limit")?.trim();
	let limit = defaultLimit;
	if (limitRaw) {
		if (!INTEGER_PATTERN.test(limitRaw)) {
			return { ok: false, message: "Parameter limit tidak valid." };
		}
		const parsed = Number(limitRaw);
		if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maxLimit) {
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

	return { ok: true, query: { limit, offset } };
}

/** Basic URL-safe slug suggestion from a free-text title (server or client use). */
export function slugify(value: string): string {
	return value
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 100);
}
