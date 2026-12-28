/**
 * JSON response helper for API routes. It sets a no-store cache policy and
 * never reflects internal error objects or stack traces.
 */
export function jsonResponse(
	body: unknown,
	init: ResponseInit = {},
): Response {
	const headers = new Headers(init.headers);
	headers.set("Content-Type", "application/json; charset=utf-8");
	headers.set("Cache-Control", "no-store");
	headers.set("X-Content-Type-Options", "nosniff");
	return new Response(JSON.stringify(body), {
		...init,
		headers,
	});
}

export function methodNotAllowed(allow: string): Response {
	return jsonResponse(
		{ ok: false, error: "Metode tidak diizinkan." },
		{ status: 405, headers: { Allow: allow } },
	);
}
