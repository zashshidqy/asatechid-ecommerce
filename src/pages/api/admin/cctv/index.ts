import type { APIRoute } from "astro";
import {
	SHOWCASE_BODY_LIMIT_BYTES,
	parseCctvPackageInput,
	parseShowcaseListQuery,
	serializeCctvPackage,
} from "../../../../lib/api/admin-showcase.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import {
	createAdminCctvPackage,
	listAdminCctvPackages,
} from "../../../../lib/db/repositories/admin/showcase.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const parsedQuery = parseShowcaseListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin cctv API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const page = await listAdminCctvPackages(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeCctvPackage),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin cctv API: gagal memuat daftar paket.");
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
	const parsedBody = await readLimitedJson(request, SHOWCASE_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}
	const validated = parseCctvPackageInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data paket belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin cctv API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const data = validated.data;
		const publishedAt =
			data.publishedAt !== undefined
				? data.publishedAt
				: data.isPublished
					? new Date()
					: null;
		const row = await createAdminCctvPackage({ ...data, publishedAt });
		return jsonResponse(
			{ ok: true, item: serializeCctvPackage(row) },
			{ status: 201 },
		);
	} catch {
		console.error("Admin cctv API: gagal membuat paket.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
