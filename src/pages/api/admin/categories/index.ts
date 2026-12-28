import type { APIRoute } from "astro";
import {
	TAXONOMY_BODY_LIMIT_BYTES,
	parseCategoryInput,
	parseCategoryListQuery,
	serializeCategory,
} from "../../../../lib/api/admin-taxonomy.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createAdminCategory,
	findAdminCategoryByKindSlug,
	listAdminCategories,
} from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug kategori sudah dipakai untuk jenis ini.",
	fields: { slug: "Slug kategori sudah dipakai untuk jenis ini." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}

	const parsedQuery = parseCategoryListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin categories API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listAdminCategories(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeCategory),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin categories API: gagal memuat daftar kategori.");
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
		const existing = await findAdminCategoryByKindSlug(
			validated.data.kind,
			validated.data.slug,
		);
		if (existing) return jsonResponse(DUPLICATE_SLUG, { status: 409 });

		const row = await createAdminCategory(validated.data);
		return jsonResponse(
			{ ok: true, item: serializeCategory(row) },
			{ status: 201 },
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin categories API: gagal membuat kategori.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
