export type SameOriginResult =
	| { ok: true }
	| { ok: false; error: string };

export interface SameOriginOptions {
	/**
	 * Canonical site URL. Defaults to `process.env.SITE_URL`; pass `null` to
	 * disable the configured origin explicitly (for tests).
	 */
	siteUrl?: string | null;
}

const FORBIDDEN_MESSAGE = "Permintaan lintas situs tidak diizinkan.";
const HOST_PATTERN = /^[A-Za-z0-9.\-:[\]]+$/;

export function normalizeOrigin(value: string | null | undefined): string | null {
	if (!value) return null;
	const trimmed = value.trim();
	if (!trimmed || trimmed.toLowerCase() === "null") return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
		return parsed.origin;
	} catch {
		return null;
	}
}

function requestProtocol(request: Request, url: URL): "http:" | "https:" {
	const forwarded = request.headers
		.get("x-forwarded-proto")
		?.split(",")[0]
		?.trim()
		.toLowerCase();
	if (forwarded === "https") return "https:";
	if (forwarded === "http") return "http:";
	return url.protocol === "https:" ? "https:" : "http:";
}

function requestOrigin(request: Request, url: URL): string | null {
	const host = request.headers.get("host")?.trim();
	if (host && HOST_PATTERN.test(host)) {
		try {
			return new URL(`${requestProtocol(request, url)}//${host}`).origin;
		} catch {
			// Fall through to the request URL origin.
		}
	}
	return normalizeOrigin(url.origin);
}

/**
 * Origins accepted for state-changing admin/auth requests:
 * - the canonical `SITE_URL`, and
 * - the origin derived from the request's validated Host + protocol. This
 *   keeps local development and same-origin requests working while still
 *   rejecting a foreign browser Origin.
 */
export function allowedOriginsForRequest(
	request: Request,
	url: URL,
	options: SameOriginOptions = {},
): string[] {
	const origins = new Set<string>();
	const configuredSiteUrl =
		options.siteUrl === undefined ? process.env.SITE_URL : options.siteUrl;
	const siteOrigin = normalizeOrigin(configuredSiteUrl);
	if (siteOrigin) origins.add(siteOrigin);
	const currentOrigin = requestOrigin(request, url);
	if (currentOrigin) origins.add(currentOrigin);
	return [...origins];
}

/**
 * CSRF/Origin check for unsafe methods (POST/PUT/PATCH/DELETE).
 *
 * Browsers send `Origin` on same-origin unsafe fetches and `Sec-Fetch-Site`
 * on modern browsers. Cross-site values are rejected; a request without either
 * `Origin` or `Referer` is rejected unless Fetch Metadata explicitly marks it
 * same-origin.
 */
export function checkSameOrigin(
	request: Request,
	url: URL,
	options: SameOriginOptions = {},
): SameOriginResult {
	const fetchSite = request.headers
		.get("sec-fetch-site")
		?.trim()
		.toLowerCase();
	if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
		return { ok: false, error: FORBIDDEN_MESSAGE };
	}

	const allowed = new Set(allowedOriginsForRequest(request, url, options));
	const originHeader = request.headers.get("origin");
	if (originHeader !== null) {
		const origin = normalizeOrigin(originHeader);
		if (!origin || !allowed.has(origin)) {
			return { ok: false, error: FORBIDDEN_MESSAGE };
		}
		return { ok: true };
	}

	const referer = request.headers.get("referer");
	if (referer) {
		const refererOrigin = normalizeOrigin(referer);
		if (!refererOrigin || !allowed.has(refererOrigin)) {
			return { ok: false, error: FORBIDDEN_MESSAGE };
		}
		return { ok: true };
	}

	if (fetchSite === "same-origin") return { ok: true };
	return { ok: false, error: FORBIDDEN_MESSAGE };
}
