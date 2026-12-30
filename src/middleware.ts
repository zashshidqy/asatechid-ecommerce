import { randomBytes } from "node:crypto";
import { defineMiddleware } from "astro:middleware";
import { canAccessAdmin, canPerformAdminActions } from "./lib/auth/guard.ts";
import { readSessionFromCookies } from "./lib/auth/session.ts";
import { isDatabaseConfigured } from "./lib/db/client.ts";
import { findActiveRedirect } from "./lib/db/repositories/redirects.ts";
import { jsonResponse } from "./lib/http/json.ts";
import {
	resolvePublicRedirect,
	shouldResolvePublicRedirect,
} from "./lib/http/public-redirects.ts";
import { checkSameOrigin } from "./lib/security/origin.ts";

/**
 * Security headers and route guards.
 *
 * Every response gets a CSP that does not rely on `'unsafe-inline'` for
 * scripts, plus HSTS when the request is HTTPS.
 *
 * Custom `/admin/*` pages (except `/admin/login`) and `/api/admin/*` routes are
 * protected here server-side: the session cookie is resolved against the
 * database, the account must be active, and only the `admin` role is allowed.
 * Admin-only pages (currently `/admin/inquiries`, `/admin/settings`,
 * `/admin/redirects`, and `/admin/pages`) and admin APIs require the `admin`
 * role; the remaining admin shell pages allow any active staff role.
 *
 * Active custom redirects are resolved for public GET/HEAD requests before
 * rendering. System prefixes (`/admin`, `/api`, `/media`, `/_astro`) are skipped,
 * retired `/_emdash/*` paths return 404, query strings are preserved, and lookup failures
 * are ignored so a database hiccup never takes the public site down.
 */

function buildPublicCsp(nonce: string): string {
	// Vite's dev server needs a same-origin WebSocket for HMR and may use
	// eval-based helpers. Production keeps the stricter policy.
	const isDev = import.meta.env.DEV;
	const scriptSrc = isDev
		? `script-src 'self' 'nonce-${nonce}' 'unsafe-eval'`
		: `script-src 'self' 'nonce-${nonce}'`;
	const connectSrc = isDev ? "connect-src 'self' ws: wss:" : "connect-src 'self'";

	return [
		"default-src 'self'",
		"base-uri 'self'",
		"object-src 'none'",
		"frame-ancestors 'self'",
		"form-action 'self'",
		"img-src 'self' data: https:",
		"font-src 'self' data:",
		"media-src 'self' https:",
		"manifest-src 'self'",
		// Astro emits scoped styles as inline <style> blocks on server-rendered
		// pages. Scripts are same-origin modules plus one nonce-tagged inline
		// bootstrap, so script-src stays strict.
		"style-src 'self' 'unsafe-inline'",
		scriptSrc,
		connectSrc,
	].join("; ");
}

function normalizePathname(pathname: string): string {
	if (pathname.length <= 1) return pathname;
	const trimmed = pathname.replace(/\/+$/, "");
	return trimmed || "/";
}

function isHttpsRequest(url: URL, headers: Headers): boolean {
	if (url.protocol === "https:") return true;
	const forwarded = headers.get("x-forwarded-proto");
	return forwarded?.split(",")[0]?.trim().toLowerCase() === "https";
}

function isCustomAdminApi(pathname: string): boolean {
	return pathname === "/api/admin" || pathname.startsWith("/api/admin/");
}

function isCustomAdminPage(pathname: string): boolean {
	if (pathname === "/admin/login") return false;
	return pathname === "/admin" || pathname.startsWith("/admin/");
}

const ADMIN_ONLY_PAGE_PREFIXES = [
	"/admin/inquiries",
	"/admin/settings",
	"/admin/redirects",
	"/admin/pages",
	"/admin/authors",
	"/admin/products",
	"/admin/posts",
	"/admin/categories",
	"/admin/brands",
	"/admin/tags",
	"/admin/media",
	"/admin/hero",
	"/admin/cctv",
];

function isAdminOnlyPage(pathname: string): boolean {
	return ADMIN_ONLY_PAGE_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
	);
}

function isUnsafeMethod(method: string): boolean {
	const normalized = method.toUpperCase();
	return (
		normalized === "POST" ||
		normalized === "PUT" ||
		normalized === "PATCH" ||
		normalized === "DELETE"
	);
}

function isAuthMutation(pathname: string): boolean {
	return pathname === "/api/auth/login" || pathname === "/api/auth/logout";
}

function isRetiredRuntimePath(pathname: string): boolean {
	return pathname === "/_emdash" || pathname.startsWith("/_emdash/");
}

export const onRequest = defineMiddleware(async (context, next) => {
	const pathname = normalizePathname(context.url.pathname);
	const nonce = randomBytes(16).toString("base64");
	context.locals.cspNonce = nonce;

	let response: Response;

	if (isRetiredRuntimePath(pathname)) {
		response = new Response("Not Found", {
			status: 404,
			headers: {
				"Content-Type": "text/plain; charset=utf-8",
				"Cache-Control": "no-store",
			},
		});
	} else if (isCustomAdminApi(pathname) || isCustomAdminPage(pathname)) {
		let session = null;
		try {
			session = await readSessionFromCookies(context.cookies);
		} catch {
			console.error("Admin guard: pemeriksaan sesi gagal.");
		}

		if (!session) {
			if (isCustomAdminApi(pathname)) {
				response = jsonResponse(
					{ ok: false, error: "Autentikasi diperlukan." },
					{ status: 401 },
				);
			} else {
				const destination = `${pathname}${context.url.search}`;
				response = context.redirect(
					`/admin/login?next=${encodeURIComponent(destination)}`,
					303,
				);
			}
		} else if (
			isCustomAdminApi(pathname) || isAdminOnlyPage(pathname)
				? !canPerformAdminActions(session.user)
				: !canAccessAdmin(session.user)
		) {
			response = isCustomAdminApi(pathname)
				? jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 })
				: new Response("Akses ditolak.", {
						status: 403,
						headers: {
							"Content-Type": "text/plain; charset=utf-8",
							"Cache-Control": "no-store",
						},
					});
		} else {
			context.locals.authUser = session.user;
			context.locals.sessionId = session.id;
			const originCheck =
				(isCustomAdminApi(pathname) || isAdminOnlyPage(pathname)) &&
				isUnsafeMethod(context.request.method)
					? checkSameOrigin(context.request, context.url)
					: { ok: true as const };
			response = originCheck.ok
				? await next()
				: jsonResponse(
						{ ok: false, error: originCheck.error },
						{ status: 403 },
					);
		}
	} else if (
		isAuthMutation(pathname) &&
		isUnsafeMethod(context.request.method)
	) {
		const originCheck = checkSameOrigin(context.request, context.url);
		response = originCheck.ok
			? await next()
			: jsonResponse(
					{ ok: false, error: originCheck.error },
					{ status: 403 },
				);
	} else if (shouldResolvePublicRedirect(context.request.method, pathname)) {
		let redirectRow = null;
		if (isDatabaseConfigured()) {
			try {
				redirectRow = await findActiveRedirect(pathname);
			} catch {
				console.error("Public redirect lookup failed.");
			}
		}
		const match = resolvePublicRedirect(redirectRow, {
			pathname,
			search: context.url.search,
		});
		response = match
			? new Response(null, {
					status: match.status,
					headers: {
						Location: match.location,
						"Cache-Control": "public, max-age=0, must-revalidate",
					},
				})
			: await next();
	} else {
		response = await next();
	}

	if (pathname === "/admin" || pathname.startsWith("/admin/")) {
		response.headers.set("Cache-Control", "no-store");
	}

	// Set-if-absent keeps a stricter host/CDN policy authoritative.
	if (!response.headers.has("Content-Security-Policy")) {
		response.headers.set("Content-Security-Policy", buildPublicCsp(nonce));
	}
	if (!response.headers.has("X-Content-Type-Options")) {
		response.headers.set("X-Content-Type-Options", "nosniff");
	}
	if (!response.headers.has("Referrer-Policy")) {
		response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	}
	if (!response.headers.has("Permissions-Policy")) {
		response.headers.set(
			"Permissions-Policy",
			"camera=(), microphone=(), geolocation=(), payment=()",
		);
	}
	response.headers.set("X-Frame-Options", "SAMEORIGIN");

	if (isHttpsRequest(context.url, context.request.headers)) {
		response.headers.set(
			"Strict-Transport-Security",
			"max-age=31536000; includeSubDomains",
		);
	}

	return response;
});
