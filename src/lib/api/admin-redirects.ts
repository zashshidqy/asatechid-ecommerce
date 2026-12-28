export const REDIRECT_BODY_LIMIT_BYTES = 4 * 1024;
export const REDIRECT_STATUS_CODES = [301, 302, 307, 308] as const;

export type RedirectStatusCode = (typeof REDIRECT_STATUS_CODES)[number];

export interface RedirectInput {
	fromPath: string;
	toPath: string;
	statusCode: RedirectStatusCode;
	isActive: boolean;
}

export type RedirectValidationResult =
	| { ok: true; data: RedirectInput }
	| { ok: false; errors: Record<string, string> };

export interface AdminRedirectItem {
	id: string;
	fromPath: string;
	toPath: string;
	statusCode: number;
	isActive: boolean;
	createdAt: string;
}

export interface RedirectRowLike {
	id: string;
	fromPath: string;
	toPath: string;
	statusCode: number;
	isActive: boolean;
	createdAt: Date;
}

export interface RedirectListQuery {
	active?: boolean;
	limit: number;
	offset: number;
}

export type RedirectListQueryResult =
	| { ok: true; query: RedirectListQuery }
	| { ok: false; message: string };

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const INTEGER_PATTERN = /^\d+$/;
const CONTROL_OR_SPACE = /[\u0000-\u001f\u007f\s]/;
const INVALID_PERCENT = /%(?![0-9A-Fa-f]{2})/;
const UNSAFE_ENCODED_PATH = /%(?:2e|2f|5c)/i;
const SAFE_FROM_PATH = /^\/[A-Za-z0-9._~!$&'()*+,;=:@%/-]+$/;
const SAFE_INTERNAL_DESTINATION =
	/^\/[A-Za-z0-9._~!$&'()*+,;=:@%/?\#-]+$/;
const RESERVED_FROM_PREFIXES = [
	"/admin",
	"/api",
	"/media",
	"/_astro",
	"/_emdash",
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasDotSegment(pathname: string): boolean {
	return pathname
		.split("/")
		.some((segment) => segment === "." || segment === "..");
}

function normalizeFromPath(
	value: unknown,
): { ok: true; value: string } | { ok: false; message: string } {
	if (typeof value !== "string") {
		return { ok: false, message: "Path asal wajib berupa teks." };
	}
	const trimmed = value.trim();
	if (!trimmed) return { ok: false, message: "Path asal wajib diisi." };
	if (trimmed.length > 300) {
		return { ok: false, message: "Path asal maksimal 300 karakter." };
	}
	if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
		return {
			ok: false,
			message: "Path asal harus diawali satu garis miring.",
		};
	}
	if (
		CONTROL_OR_SPACE.test(trimmed) ||
		trimmed.includes("\\") ||
		trimmed.includes("?") ||
		trimmed.includes("#")
	) {
		return { ok: false, message: "Path asal tidak valid." };
	}
	const withoutTrailing = trimmed.replace(/\/+$/, "");
	if (!withoutTrailing) {
		return { ok: false, message: "Path asal tidak boleh root." };
	}
	if (
		withoutTrailing.includes("//") ||
		INVALID_PERCENT.test(withoutTrailing) ||
		UNSAFE_ENCODED_PATH.test(withoutTrailing) ||
		hasDotSegment(withoutTrailing) ||
		!SAFE_FROM_PATH.test(withoutTrailing)
	) {
		return { ok: false, message: "Path asal tidak valid." };
	}
	if (
		RESERVED_FROM_PREFIXES.some(
			(prefix) =>
				withoutTrailing === prefix || withoutTrailing.startsWith(`${prefix}/`),
		)
	) {
		return {
			ok: false,
			message: "Path asal berada di area sistem dan tidak dapat dialihkan.",
		};
	}
	return { ok: true, value: withoutTrailing };
}

function normalizeToPath(
	value: unknown,
): { ok: true; value: string } | { ok: false; message: string } {
	if (typeof value !== "string") {
		return { ok: false, message: "Tujuan redirect wajib berupa teks." };
	}
	const trimmed = value.trim();
	if (!trimmed) return { ok: false, message: "Tujuan redirect wajib diisi." };
	if (trimmed.length > 500) {
		return { ok: false, message: "Tujuan redirect maksimal 500 karakter." };
	}
	if (
		CONTROL_OR_SPACE.test(trimmed) ||
		trimmed.includes("\\") ||
		INVALID_PERCENT.test(trimmed) ||
		UNSAFE_ENCODED_PATH.test(trimmed)
	) {
		return { ok: false, message: "Tujuan redirect tidak valid." };
	}

	if (trimmed.startsWith("/")) {
		if (trimmed.startsWith("//")) {
			return {
				ok: false,
				message: "Tujuan redirect tidak boleh protocol-relative.",
			};
		}
		if (!SAFE_INTERNAL_DESTINATION.test(trimmed)) {
			return { ok: false, message: "Tujuan redirect tidak valid." };
		}
		const pathname = trimmed.split(/[?#]/)[0] ?? "";
		if (hasDotSegment(pathname)) {
			return { ok: false, message: "Tujuan redirect tidak valid." };
		}
		try {
			const parsed = new URL(trimmed, "http://internal.invalid");
			if (parsed.origin !== "http://internal.invalid") {
				return { ok: false, message: "Tujuan redirect tidak valid." };
			}
		} catch {
			return { ok: false, message: "Tujuan redirect tidak valid." };
		}
		return { ok: true, value: trimmed };
	}

	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			return {
				ok: false,
				message: "Tujuan redirect harus memakai http atau https.",
			};
		}
		if (parsed.username || parsed.password) {
			return {
				ok: false,
				message: "Tujuan redirect tidak boleh berisi kredensial.",
			};
		}
		return { ok: true, value: parsed.href };
	} catch {
		return { ok: false, message: "Tujuan redirect tidak valid." };
	}
}

function isRedirectStatusCode(
	value: unknown,
): value is RedirectStatusCode {
	return (
		typeof value === "number" &&
		(REDIRECT_STATUS_CODES as readonly number[]).includes(value)
	);
}

export function parseRedirectInput(input: unknown): RedirectValidationResult {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}

	const errors: Record<string, string> = {};

	const fromPath = normalizeFromPath(input.fromPath);
	if (!fromPath.ok) errors.fromPath = fromPath.message;

	const toPath = normalizeToPath(input.toPath);
	if (!toPath.ok) errors.toPath = toPath.message;

	let statusCode: RedirectStatusCode | null = null;
	if (isRedirectStatusCode(input.statusCode)) {
		statusCode = input.statusCode;
	} else {
		errors.statusCode = "Kode status tidak didukung.";
	}

	const isActive =
		typeof input.isActive === "boolean" ? input.isActive : null;
	if (isActive === null) {
		errors.isActive = "Status aktif tidak valid.";
	}

	if (Object.keys(errors).length > 0) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		data: {
			fromPath: fromPath.ok ? fromPath.value : "",
			toPath: toPath.ok ? toPath.value : "",
			statusCode: statusCode ?? 301,
			isActive: isActive ?? true,
		},
	};
}

export function parseRedirectListQuery(
	searchParams: URLSearchParams,
): RedirectListQueryResult {
	const activeRaw = searchParams.get("active")?.trim();
	let active: boolean | undefined;
	if (activeRaw) {
		if (activeRaw === "true") active = true;
		else if (activeRaw === "false") active = false;
		else return { ok: false, message: "Filter aktif tidak valid." };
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

	const query: RedirectListQuery = { limit, offset };
	if (active !== undefined) query.active = active;
	return { ok: true, query };
}

export function serializeRedirect(row: RedirectRowLike): AdminRedirectItem {
	return {
		id: row.id,
		fromPath: row.fromPath,
		toPath: row.toPath,
		statusCode: row.statusCode,
		isActive: row.isActive,
		createdAt: row.createdAt.toISOString(),
	};
}

/**
 * Guards against an accidental redirect loop where the source and destination
 * resolve to the same internal path.
 */
export function isSelfRedirect(input: {
	fromPath: string;
	toPath: string;
}): boolean {
	if (!input.toPath.startsWith("/")) return false;
	const destinationPathname = input.toPath.split(/[?#]/)[0]?.replace(/\/+$/, "");
	return Boolean(destinationPathname) && destinationPathname === input.fromPath;
}
