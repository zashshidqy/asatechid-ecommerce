import type { APIRoute } from "astro";
import {
	revokeSessionToken,
	SESSION_COOKIE_NAME,
	shouldUseSecureCookies,
} from "../../../lib/auth/session.ts";
import { jsonResponse, methodNotAllowed } from "../../../lib/http/json.ts";

export const prerender = false;

export const POST: APIRoute = async ({ cookies, request, url }) => {
	const token = cookies.get(SESSION_COOKIE_NAME)?.value;
	try {
		if (token) await revokeSessionToken(token);
	} catch {
		console.error("Auth logout: gagal mencabut sesi di database.");
	}
	cookies.delete(SESSION_COOKIE_NAME, {
		path: "/",
		httpOnly: true,
		secure: shouldUseSecureCookies(url, request.headers),
		sameSite: "strict",
	});
	return jsonResponse({ ok: true }, { status: 200 });
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("POST");
};
