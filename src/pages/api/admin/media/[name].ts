import type { APIRoute } from "astro";
import { isValidMediaFileName } from "../../../../lib/api/admin-media.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { MediaStorageError, deleteMediaFile } from "../../../../lib/media/storage.ts";

export const prerender = false;

export const DELETE: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const name = typeof params.name === "string" ? params.name.trim() : "";
	if (!isValidMediaFileName(name)) {
		return jsonResponse({ ok: false, error: "Nama file media tidak valid." }, { status: 400 });
	}
	try {
		const deleted = await deleteMediaFile(name);
		if (!deleted) {
			return jsonResponse({ ok: false, error: "File media tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true });
	} catch (error) {
		if (error instanceof MediaStorageError) {
			return jsonResponse({ ok: false, error: error.message }, { status: 400 });
		}
		console.error("Admin media API: gagal menghapus file.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("DELETE");
