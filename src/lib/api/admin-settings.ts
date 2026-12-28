import type { SiteSettingsWriteInput } from "../db/repositories/admin/site-settings.ts";

export const SETTINGS_BODY_LIMIT_BYTES = 8 * 1024;

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const WHITESPACE = /\s/;
const INVALID_PERCENT = /%(?![0-9A-Fa-f]{2})/;
const UNSAFE_ENCODED_PATH = /%(?:2e|2f|5c)/i;
const SAFE_RELATIVE_PATH = /^\/(?!\/)[A-Za-z0-9._~!$&'()*+,;=:@%/-]+$/;

export type SiteSettingsInput = SiteSettingsWriteInput;

export type SiteSettingsValidationResult =
	| { ok: true; data: SiteSettingsInput }
	| { ok: false; errors: Record<string, string> };

export interface SiteSettingsItem {
	id: string;
	title: string;
	tagline: string | null;
	url: string | null;
	defaultOgImageUrl: string | null;
	titleSeparator: string;
	updatedAt: string;
}

export interface SiteSettingsRowLike {
	id: string;
	title: string;
	tagline: string | null;
	url: string | null;
	defaultOgImageUrl: string | null;
	titleSeparator: string;
	updatedAt: Date;
}

export function serializeSiteSettings(
	row: SiteSettingsRowLike,
): SiteSettingsItem {
	return {
		id: row.id,
		title: row.title,
		tagline: row.tagline,
		url: row.url,
		defaultOgImageUrl: row.defaultOgImageUrl,
		titleSeparator: row.titleSeparator,
		updatedAt: row.updatedAt.toISOString(),
	};
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOptionalString(
	value: unknown,
	field: string,
	maxLength: number,
	errors: Record<string, string>,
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

function parseSiteOrigin(
	raw: string | null,
	errors: Record<string, string>,
): string | null {
	if (!raw) return null;
	if (raw.length > 300) {
		errors.url = "Maksimal 300 karakter.";
		return null;
	}
	if (WHITESPACE.test(raw)) {
		errors.url = "URL situs tidak boleh mengandung spasi.";
		return null;
	}
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			errors.url = "URL situs harus memakai http atau https.";
			return null;
		}
		if (parsed.username || parsed.password) {
			errors.url = "URL situs tidak boleh berisi kredensial.";
			return null;
		}
		if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
			errors.url = "URL situs harus berupa origin tanpa path, query, atau fragmen.";
			return null;
		}
		return parsed.origin;
	} catch {
		errors.url = "URL situs tidak valid.";
		return null;
	}
}

function parseOgImageUrl(
	raw: string | null,
	errors: Record<string, string>,
): string | null {
	if (!raw) return null;
	if (raw.length > 500) {
		errors.defaultOgImageUrl = "Maksimal 500 karakter.";
		return null;
	}
	if (CONTROL_CHARS.test(raw) || WHITESPACE.test(raw)) {
		errors.defaultOgImageUrl = "URL gambar tidak boleh mengandung spasi atau karakter kontrol.";
		return null;
	}
	if (raw.startsWith("/")) {
		if (
			raw.startsWith("//") ||
			raw.includes("\\") ||
			INVALID_PERCENT.test(raw) ||
			UNSAFE_ENCODED_PATH.test(raw) ||
			!SAFE_RELATIVE_PATH.test(raw) ||
			raw.split("/").some((segment) => segment === "." || segment === "..")
		) {
			errors.defaultOgImageUrl = "Path gambar relatif tidak valid.";
			return null;
		}
		return raw;
	}
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			errors.defaultOgImageUrl = "URL gambar harus memakai http atau https.";
			return null;
		}
		if (parsed.username || parsed.password) {
			errors.defaultOgImageUrl = "URL gambar tidak boleh berisi kredensial.";
			return null;
		}
		return parsed.href;
	} catch {
		errors.defaultOgImageUrl = "URL gambar tidak valid.";
		return null;
	}
}

export function parseSiteSettingsInput(
	input: unknown,
): SiteSettingsValidationResult {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}

	const errors: Record<string, string> = {};

	const title = typeof input.title === "string" ? input.title.trim() : "";
	if (!title) {
		errors.title = "Judul situs wajib diisi.";
	} else if (title.length > 120) {
		errors.title = "Maksimal 120 karakter.";
	} else if (CONTROL_CHARS.test(title)) {
		errors.title = "Judul mengandung karakter yang tidak diizinkan.";
	}

	const tagline = parseOptionalString(input.tagline, "tagline", 200, errors);
	const urlRaw = parseOptionalString(input.url, "url", 300, errors);
	const url = parseSiteOrigin(urlRaw, errors);
	const ogRaw = parseOptionalString(
		input.defaultOgImageUrl,
		"defaultOgImageUrl",
		500,
		errors,
	);
	const defaultOgImageUrl = parseOgImageUrl(ogRaw, errors);

	// Keep leading/trailing spaces because the separator is concatenated
	// directly between page title and site title.
	const rawSeparator =
		typeof input.titleSeparator === "string" ? input.titleSeparator : "";
	let titleSeparator = "";
	if (!rawSeparator.trim()) {
		errors.titleSeparator = "Pemisah judul wajib diisi.";
	} else if (rawSeparator.length > 12) {
		errors.titleSeparator = "Maksimal 12 karakter.";
	} else if (CONTROL_CHARS.test(rawSeparator)) {
		errors.titleSeparator = "Pemisah judul mengandung karakter yang tidak diizinkan.";
	} else {
		titleSeparator = rawSeparator;
	}

	if (Object.keys(errors).length > 0) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		data: {
			title,
			tagline,
			url,
			defaultOgImageUrl,
			titleSeparator,
		},
	};
}
