import type { APIRoute } from "astro";
import {
	SHOWCASE_BODY_LIMIT_BYTES,
	parseCctvPackageInput,
	serializeCctvPackage,
} from "../../../../lib/api/admin-showcase.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import {
	deleteAdminCctvPackage,
	getAdminCctvPackageById,
	updateAdminCctvPackage,
} from "../../../../lib/db/repositories/admin/showcase.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

function parseId(params: Record<string, string | undefined>): string | null {
	const id = typeof params.id === "string" ? params.id.trim() : "";
	return isUuid(id) ? id : null;
}

export const GET: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const id = parseId(params);
	if (!id) {
		return jsonResponse({ ok: false, error: "ID paket tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin cctv API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const row = await getAdminCctvPackageById(id);
		if (!row) {
			return jsonResponse({ ok: false, error: "Paket tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeCctvPackage(row) });
	} catch {
		console.error("Admin cctv API: gagal memuat paket.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const PUT: APIRoute = async ({ locals, params, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const id = parseId(params);
	if (!id) {
		return jsonResponse({ ok: false, error: "ID paket tidak valid." }, { status: 400 });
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
		const existing = await getAdminCctvPackageById(id);
		if (!existing) {
			return jsonResponse({ ok: false, error: "Paket tidak ditemukan." }, { status: 404 });
		}
		const data = validated.data;
		let publishedAt: Date | null;
		if (data.publishedAt !== undefined) publishedAt = data.publishedAt;
		else if (!data.isPublished) publishedAt = null;
		else publishedAt = existing.publishedAt ?? new Date();
		const row = await updateAdminCctvPackage(id, { ...data, publishedAt });
		if (!row) {
			return jsonResponse({ ok: false, error: "Paket tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeCctvPackage(row) });
	} catch {
		console.error("Admin cctv API: gagal memperbarui paket.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const DELETE: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const id = parseId(params);
	if (!id) {
		return jsonResponse({ ok: false, error: "ID paket tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin cctv API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const deleted = await deleteAdminCctvPackage(id);
		if (!deleted) {
			return jsonResponse({ ok: false, error: "Paket tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin cctv API: gagal menghapus paket.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, PUT, DELETE");
