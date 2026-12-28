import type { APIRoute } from "astro";
import {
	TAXONOMY_BODY_LIMIT_BYTES,
	parseCategoryInput,
	serializeCategory,
} from "../../../../lib/api/admin-taxonomy.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	deleteAdminCategory,
	findAdminCategoryByKindSlug,
	getAdminCategoryById,
	updateAdminCategory,
} from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug kategori sudah dipakai untuk jenis ini.",
	fields: { slug: "Slug kategori sudah dipakai untuk jenis ini." },
};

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
		return jsonResponse({ ok: false, error: "ID kategori tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin categories API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const row = await getAdminCategoryById(id);
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Kategori tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializeCategory(row) });
	} catch {
		console.error("Admin categories API: gagal memuat kategori.");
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
		return jsonResponse({ ok: false, error: "ID kategori tidak valid." }, { status: 400 });
	}

	const parsedBody = await readLimitedJson(request, TAXONOMY_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}
	const validated = parseCategoryInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data kategori belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin categories API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existing = await getAdminCategoryById(id);
		if (!existing) {
			return jsonResponse(
				{ ok: false, error: "Kategori tidak ditemukan." },
				{ status: 404 },
			);
		}
		const sameSlug = await findAdminCategoryByKindSlug(
			validated.data.kind,
			validated.data.slug,
		);
		if (sameSlug && sameSlug.id !== id) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		const row = await updateAdminCategory(id, validated.data);
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Kategori tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializeCategory(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin categories API: gagal memperbarui kategori.");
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
		return jsonResponse({ ok: false, error: "ID kategori tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin categories API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const deleted = await deleteAdminCategory(id);
		if (!deleted) {
			return jsonResponse(
				{ ok: false, error: "Kategori tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin categories API: gagal menghapus kategori.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, PUT, DELETE");
