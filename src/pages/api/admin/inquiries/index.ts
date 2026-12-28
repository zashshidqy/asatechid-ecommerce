import type { APIRoute } from "astro";
import {
	parseInquiryListQuery,
	serializeAdminInquiry,
} from "../../../../lib/api/admin-inquiries.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { listInquiries } from "../../../../lib/db/repositories/admin/inquiries.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";

export const prerender = false;

export const GET: APIRoute = async ({ locals, url }) => {
	// Middleware already guards /api/admin/*; repeat the role check here so the
	// endpoint stays safe if mounted or tested without that middleware.
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const parsedQuery = parseInquiryListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse(
			{ ok: false, error: parsedQuery.message },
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
		const page = await listInquiries({
			status: parsedQuery.query.status,
			limit: parsedQuery.query.limit,
			offset: parsedQuery.query.offset,
		});
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeAdminInquiry),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin inquiries API: gagal memuat daftar inquiry.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET");
};
