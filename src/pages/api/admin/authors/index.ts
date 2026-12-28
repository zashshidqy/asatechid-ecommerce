import type { APIRoute } from "astro";
import {
	AUTHOR_BODY_LIMIT_BYTES,
	parseAuthorInput,
	parseAuthorListQuery,
	serializeAuthor,
} from "../../../../lib/api/admin-authors.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createAdminAuthor,
	findAdminAuthorBySlug,
	listAdminAuthors,
} from "../../../../lib/db/repositories/admin/authors.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug penulis sudah dipakai.",
	fields: { slug: "Slug penulis sudah dipakai." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}
	const parsedQuery = parseAuthorListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin authors API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const page = await listAdminAuthors(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeAuthor),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin authors API: gagal memuat daftar penulis.");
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
		const existing = await findAdminAuthorBySlug(validated.data.slug);
		if (existing) return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		const row = await createAdminAuthor(validated.data);
		return jsonResponse({ ok: true, item: serializeAuthor(row) }, { status: 201 });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin authors API: gagal membuat penulis.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
