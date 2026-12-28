import type { APIRoute } from "astro";
import {
	isInquiryId,
	parseInquiryStatusUpdate,
	serializeAdminInquiry,
} from "../../../../lib/api/admin-inquiries.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { updateInquiryStatus } from "../../../../lib/db/repositories/admin/inquiries.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const UPDATE_BODY_LIMIT_BYTES = 2 * 1024;

export const PATCH: APIRoute = async ({ locals, params, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = typeof params.id === "string" ? params.id.trim() : "";
	if (!isInquiryId(id)) {
		return jsonResponse(
			{ ok: false, error: "ID inquiry tidak valid." },
			{ status: 400 },
		);
	}

	const parsedBody = await readLimitedJson(request, UPDATE_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const parsedUpdate = parseInquiryStatusUpdate(parsedBody.value);
	if (!parsedUpdate.ok) {
		return jsonResponse(
			{ ok: false, error: parsedUpdate.message },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin inquiries API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const updated = await updateInquiryStatus(id, parsedUpdate.status);
		if (!updated) {
			return jsonResponse(
				{ ok: false, error: "Inquiry tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializeAdminInquiry(updated) });
	} catch {
		console.error("Admin inquiries API: gagal memperbarui status inquiry.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("PATCH");
};
