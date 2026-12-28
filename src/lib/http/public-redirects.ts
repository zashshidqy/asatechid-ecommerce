import {
	REDIRECT_STATUS_CODES,
	type RedirectStatusCode,
} from "../api/admin-redirects.ts";

const EXCLUDED_PREFIXES = ["/admin", "/api", "/media", "/_astro", "/_emdash"];
const CONTROL_OR_SPACE = /[\u0000-\u001f\u007f\s]/;

export interface PublicRedirectMatch {
	status: RedirectStatusCode;
	location: string;
	fromPath: string;
}

function isAllowedStatus(value: number): value is RedirectStatusCode {
	return (REDIRECT_STATUS_CODES as readonly number[]).includes(value);
}

function isExcludedPath(normalizedPath: string): boolean {
	return EXCLUDED_PREFIXES.some(
		(prefix) =>
			normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
	);
}

/**
 * Normalizes a request pathname the same way the admin redirect validator
 * normalizes `fromPath` (trailing slashes removed; root stays `/`).
 */
export function normalizeRedirectLookupPath(pathname: string): string {
	if (!pathname.startsWith("/")) return "/";
	const trimmed = pathname.replace(/\/+$/, "");
	return trimmed || "/";
}

export function isPublicRedirectPath(pathname: string): boolean {
	const normalized = normalizeRedirectLookupPath(pathname);
	if (normalized === "/") return false;
	return !isExcludedPath(normalized);
}

export function shouldResolvePublicRedirect(
	method: string,
	pathname: string,
): boolean {
	const normalizedMethod = method.toUpperCase();
	if (normalizedMethod !== "GET" && normalizedMethod !== "HEAD") return false;
	return isPublicRedirectPath(pathname);
}

function isSafeDestination(toPath: string): boolean {
	if (!toPath || CONTROL_OR_SPACE.test(toPath) || toPath.includes("\\")) return false;
	if (toPath.startsWith("/")) {
		if (toPath.startsWith("//")) return false;
		try {
			const parsed = new URL(toPath, "http://internal.invalid");
			return parsed.origin === "http://internal.invalid";
		} catch {
			return false;
		}
	}
	try {
		const parsed = new URL(toPath);
		return (
			(parsed.protocol === "http:" || parsed.protocol === "https:") &&
			!parsed.username &&
			!parsed.password
		);
	} catch {
		return false;
	}
}

/**
 * Appends the incoming query string to the redirect target, preserving any
 * existing query/hash in the stored destination.
 */
export function buildRedirectLocation(toPath: string, search: string): string | null {
	if (!isSafeDestination(toPath)) return null;
	const incomingSearch = search.startsWith("?") ? search : search ? `?${search}` : "";

	if (toPath.startsWith("/")) {
		const hashIndex = toPath.indexOf("#");
		const withoutHash = hashIndex >= 0 ? toPath.slice(0, hashIndex) : toPath;
		const hash = hashIndex >= 0 ? toPath.slice(hashIndex) : "";
		if (!incomingSearch) return toPath;
		const separator = withoutHash.includes("?") ? "&" : "?";
		return `${withoutHash}${separator}${incomingSearch.slice(1)}${hash}`;
	}

	try {
		const target = new URL(toPath);
		if (incomingSearch) {
			if (target.search) {
				target.search = `${target.search}&${incomingSearch.slice(1)}`;
			} else {
				target.search = incomingSearch;
			}
		}
		return target.href;
	} catch {
		return null;
	}
}

export interface RedirectLookupRow {
	fromPath: string;
	toPath: string;
	statusCode: number;
	isActive: boolean;
}

/**
 * Resolves an active redirect row for a public GET/HEAD request. Returns null
 * for inactive/invalid rows, excluded paths, self-loops, and unsafe targets.
 */
export function resolvePublicRedirect(
	redirect: RedirectLookupRow | null | undefined,
	request: { pathname: string; search: string },
): PublicRedirectMatch | null {
	if (!redirect || !redirect.isActive) return null;

	const requestPath = normalizeRedirectLookupPath(request.pathname);
	if (requestPath === "/" || isExcludedPath(requestPath)) return null;

	const fromPath = normalizeRedirectLookupPath(redirect.fromPath);
	if (fromPath !== requestPath) return null;
	if (!isAllowedStatus(redirect.statusCode)) return null;

	const location = buildRedirectLocation(redirect.toPath, request.search);
	if (!location) return null;

	if (location.startsWith("/")) {
		const destinationPath = normalizeRedirectLookupPath(
			location.split(/[?#]/)[0] ?? "",
		);
		if (destinationPath === requestPath) return null;
	}

	return {
		status: redirect.statusCode,
		location,
		fromPath,
	};
}
