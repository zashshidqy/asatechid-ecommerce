import type { APIRoute } from "astro";
import {
	REDIRECT_BODY_LIMIT_BYTES,
	isSelfRedirect,
	parseRedirectInput,
	serializeRedirect,
} from "../../../../lib/api/admin-redirects.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	deleteRedirect,
	findRedirectByFromPath,
	getRedirectById,
	updateRedirect,
} from "../../../../lib/db/repositories/admin/redirects.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_FROM_PATH = {
	ok: false,
	error: "Path asal sudah dipakai.",
	fields: { fromPath: "Path asal sudah dipakai." },
};

function parseId(params: Record<string, string | undefined>): string | null {
	const id = typeof params.id === "string" ? params.id.trim() : "";
	return isUuid(id) ? id : null;
}

export const GET: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = parseId(params);
	if (!id) {
		return jsonResponse(
			{ ok: false, error: "ID redirect tidak valid." },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin redirects API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const row = await getRedirectById(id);
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Redirect tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializeRedirect(row) });
	} catch {
		console.error("Admin redirects API: gagal memuat redirect.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const PUT: APIRoute = async ({ locals, params, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = parseId(params);
	if (!id) {
		return jsonResponse(
			{ ok: false, error: "ID redirect tidak valid." },
			{ status: 400 },
		);
	}

	const parsedBody = await readLimitedJson(request, REDIRECT_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const validated = parseRedirectInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{
				ok: false,
				error: "Data redirect belum valid.",
				fields: validated.errors,
			},
			{ status: 400 },
		);
	}

	if (isSelfRedirect(validated.data)) {
		return jsonResponse(
			{
				ok: false,
				error: "Data redirect belum valid.",
				fields: { toPath: "Tujuan redirect tidak boleh sama dengan path asal." },
			},
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin redirects API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existingWithPath = await findRedirectByFromPath(
			validated.data.fromPath,
		);
		if (existingWithPath && existingWithPath.id !== id) {
			return jsonResponse(DUPLICATE_FROM_PATH, { status: 409 });
		}
		const row = await updateRedirect(id, validated.data);
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Redirect tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializeRedirect(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_FROM_PATH, { status: 409 });
		}
		console.error("Admin redirects API: gagal memperbarui redirect.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const DELETE: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = parseId(params);
	if (!id) {
		return jsonResponse(
			{ ok: false, error: "ID redirect tidak valid." },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin redirects API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const deleted = await deleteRedirect(id);
		if (!deleted) {
			return jsonResponse(
				{ ok: false, error: "Redirect tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin redirects API: gagal menghapus redirect.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET, PUT, DELETE");
};
