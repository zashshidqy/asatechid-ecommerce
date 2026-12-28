import type { APIRoute } from "astro";
import {
	AUTHOR_BODY_LIMIT_BYTES,
	parseAuthorInput,
	serializeAuthor,
} from "../../../../lib/api/admin-authors.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	deleteAdminAuthor,
	findAdminAuthorBySlug,
	getAdminAuthorById,
	updateAdminAuthor,
} from "../../../../lib/db/repositories/admin/authors.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug penulis sudah dipakai.",
	fields: { slug: "Slug penulis sudah dipakai." },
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
		return jsonResponse({ ok: false, error: "ID penulis tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin authors API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const row = await getAdminAuthorById(id);
		if (!row) {
			return jsonResponse({ ok: false, error: "Penulis tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeAuthor(row) });
	} catch {
		console.error("Admin authors API: gagal memuat penulis.");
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
		return jsonResponse({ ok: false, error: "ID penulis tidak valid." }, { status: 400 });
	}
	const parsedBody = await readLimitedJson(request, AUTHOR_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}
	const validated = parseAuthorInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data penulis belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin authors API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const existing = await getAdminAuthorById(id);
		if (!existing) {
			return jsonResponse({ ok: false, error: "Penulis tidak ditemukan." }, { status: 404 });
		}
		const sameSlug = await findAdminAuthorBySlug(validated.data.slug);
		if (sameSlug && sameSlug.id !== id) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		const row = await updateAdminAuthor(id, validated.data);
		if (!row) {
			return jsonResponse({ ok: false, error: "Penulis tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeAuthor(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin authors API: gagal memperbarui penulis.");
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
		return jsonResponse({ ok: false, error: "ID penulis tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin authors API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const deleted = await deleteAdminAuthor(id);
		if (!deleted) {
			return jsonResponse({ ok: false, error: "Penulis tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin authors API: gagal menghapus penulis.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, PUT, DELETE");
