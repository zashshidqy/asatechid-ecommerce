import type { APIRoute } from "astro";
import {
	TAXONOMY_BODY_LIMIT_BYTES,
	parseTagInput,
	parseTagListQuery,
	serializeTag,
} from "../../../../lib/api/admin-taxonomy.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createAdminTag,
	findAdminTagBySlug,
	listAdminTags,
} from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug tag sudah dipakai.",
	fields: { slug: "Slug tag sudah dipakai." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}

	const parsedQuery = parseTagListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin tags API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listAdminTags(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeTag),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin tags API: gagal memuat daftar tag.");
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
		const existing = await findAdminTagBySlug(validated.data.slug);
		if (existing) return jsonResponse(DUPLICATE_SLUG, { status: 409 });

		const row = await createAdminTag(validated.data);
		return jsonResponse({ ok: true, item: serializeTag(row) }, { status: 201 });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin tags API: gagal membuat tag.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
