import type { APIRoute } from "astro";
import {
	TAXONOMY_BODY_LIMIT_BYTES,
	parseTagInput,
	serializeTag,
} from "../../../../lib/api/admin-taxonomy.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	deleteAdminTag,
	findAdminTagBySlug,
	getAdminTagById,
	updateAdminTag,
} from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug tag sudah dipakai.",
	fields: { slug: "Slug tag sudah dipakai." },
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
		return jsonResponse({ ok: false, error: "ID tag tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin tags API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const row = await getAdminTagById(id);
		if (!row) {
			return jsonResponse({ ok: false, error: "Tag tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeTag(row) });
	} catch {
		console.error("Admin tags API: gagal memuat tag.");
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
		return jsonResponse({ ok: false, error: "ID tag tidak valid." }, { status: 400 });
	}

	const parsedBody = await readLimitedJson(request, TAXONOMY_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}
	const validated = parseTagInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data tag belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin tags API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existing = await getAdminTagById(id);
		if (!existing) {
			return jsonResponse({ ok: false, error: "Tag tidak ditemukan." }, { status: 404 });
		}
		const sameSlug = await findAdminTagBySlug(validated.data.slug);
		if (sameSlug && sameSlug.id !== id) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		const row = await updateAdminTag(id, validated.data);
		if (!row) {
			return jsonResponse({ ok: false, error: "Tag tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeTag(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin tags API: gagal memperbarui tag.");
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
		return jsonResponse({ ok: false, error: "ID tag tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin tags API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const deleted = await deleteAdminTag(id);
		if (!deleted) {
			return jsonResponse({ ok: false, error: "Tag tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin tags API: gagal menghapus tag.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, PUT, DELETE");
