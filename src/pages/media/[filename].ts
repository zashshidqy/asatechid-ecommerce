import type { APIRoute } from "astro";
import { resolveMediaFileName } from "../../lib/api/admin-media.ts";
import { readMediaFile } from "../../lib/media/storage.ts";

export const prerender = false;

function notFound(): Response {
	return new Response("Media tidak ditemukan.", {
		status: 404,
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
		},
	});
}

export const GET: APIRoute = async ({ params, request }) => {
	const token = typeof params.filename === "string" ? params.filename : "";
	const name = resolveMediaFileName(token);
	if (!name) return notFound();

	let file: Awaited<ReturnType<typeof readMediaFile>>;
	try {
		file = await readMediaFile(name);
	} catch {
		console.error("Media publik: gagal membaca file.");
		return new Response("Media tidak dapat dimuat.", {
			status: 500,
			headers: {
				"Content-Type": "text/plain; charset=utf-8",
				"Cache-Control": "no-store",
			},
		});
	}
	if (!file) return notFound();

	const headers = new Headers({
		"Content-Type": file.mimeType,
		"Content-Length": String(file.bytes.byteLength),
		"Cache-Control": "public, max-age=31536000, immutable",
		"X-Content-Type-Options": "nosniff",
		"Content-Disposition": `inline; filename="${name}"`,
		"Cross-Origin-Resource-Policy": "same-origin",
	});
	if (request.method === "HEAD") {
		return new Response(null, { status: 200, headers });
	}
	return new Response(file.bytes, { status: 200, headers });
};

export const ALL: APIRoute = async ({ params }) => {
	const token = typeof params.filename === "string" ? params.filename : "";
	if (!resolveMediaFileName(token)) return notFound();
	return new Response("Metode tidak diizinkan.", {
		status: 405,
		headers: {
			Allow: "GET, HEAD",
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "no-store",
		},
	});
};
