import type { APIRoute } from "astro";
import {
	TAXONOMY_BODY_LIMIT_BYTES,
	parseBrandInput,
	parseBrandListQuery,
	serializeBrand,
} from "../../../../lib/api/admin-taxonomy.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createAdminBrand,
	findAdminBrandBySlug,
	listAdminBrands,
} from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug brand sudah dipakai.",
	fields: { slug: "Slug brand sudah dipakai." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}

	const parsedQuery = parseBrandListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin brands API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listAdminBrands(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeBrand),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin brands API: gagal memuat daftar brand.");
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

	const validated = parseBrandInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data brand belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin brands API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existing = await findAdminBrandBySlug(validated.data.slug);
		if (existing) return jsonResponse(DUPLICATE_SLUG, { status: 409 });

		const publishedAt =
			validated.data.publishedAt !== undefined
				? validated.data.publishedAt
				: validated.data.isPublished
					? new Date()
					: null;

		const row = await createAdminBrand({
			name: validated.data.name,
			slug: validated.data.slug,
			description: validated.data.description,
			logoUrl: validated.data.logoUrl,
			logoAlt: validated.data.logoAlt,
			website: validated.data.website,
			isPublished: validated.data.isPublished,
			publishedAt,
		});
		return jsonResponse({ ok: true, item: serializeBrand(row) }, { status: 201 });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin brands API: gagal membuat brand.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
