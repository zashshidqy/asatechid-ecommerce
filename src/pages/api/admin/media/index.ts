import type { APIRoute } from "astro";
import {
	MEDIA_MAX_FILE_BYTES,
	MEDIA_UPLOAD_BODY_LIMIT_BYTES,
	parseMediaListQuery,
} from "../../../../lib/api/admin-media.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedFormData } from "../../../../lib/http/request.ts";
import {
	MediaStorageError,
	listMediaFiles,
	saveMediaFile,
} from "../../../../lib/media/storage.ts";

export const prerender = false;

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const parsedQuery = parseMediaListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}
	try {
		const page = await listMediaFiles(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items,
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin media API: gagal memuat daftar media.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const POST: APIRoute = async ({ locals, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}

	const parsedBody = await readLimitedFormData(
		request,
		MEDIA_UPLOAD_BODY_LIMIT_BYTES,
	);
	if (!parsedBody.ok) {
		const message =
			parsedBody.status === 413
				? `Ukuran file maksimal ${Math.round(MEDIA_MAX_FILE_BYTES / (1024 * 1024))} MB.`
				: parsedBody.message;
		return jsonResponse(
			{ ok: false, error: message },
			{ status: parsedBody.status },
		);
	}

	const entry = parsedBody.formData.get("file");
	if (
		typeof entry !== "object" ||
		entry === null ||
		typeof (entry as Blob).arrayBuffer !== "function" ||
		typeof (entry as File).name !== "string"
	) {
		return jsonResponse(
			{ ok: false, error: "Pilih file gambar yang akan diunggah." },
			{ status: 400 },
		);
	}
	const file = entry as File;
	if (file.size === 0) {
		return jsonResponse({ ok: false, error: "File kosong." }, { status: 400 });
	}
	if (file.size > MEDIA_MAX_FILE_BYTES) {
		return jsonResponse(
			{
				ok: false,
				error: `Ukuran file maksimal ${Math.round(MEDIA_MAX_FILE_BYTES / (1024 * 1024))} MB.`,
			},
			{ status: 413 },
		);
	}

	try {
		const bytes = new Uint8Array(await file.arrayBuffer());
		const item = await saveMediaFile(file.name, bytes);
		return jsonResponse({ ok: true, item }, { status: 201 });
	} catch (error) {
		if (error instanceof MediaStorageError) {
			const status = error.code === "too_large" ? 413 : 400;
			return jsonResponse({ ok: false, error: error.message }, { status });
		}
		console.error("Admin media API: gagal menyimpan file.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
