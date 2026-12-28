import type { APIRoute } from "astro";
import {
	PAGE_BODY_LIMIT_BYTES,
	parsePageInput,
	parsePageListQuery,
	serializePageSummary,
} from "../../../../lib/api/admin-pages.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createAdminPage,
	findAdminPageBySlug,
	listAdminPages,
} from "../../../../lib/db/repositories/admin/pages.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug halaman sudah dipakai.",
	fields: { slug: "Slug halaman sudah dipakai." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const parsedQuery = parsePageListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse(
			{ ok: false, error: parsedQuery.message },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin pages API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listAdminPages({
			published: parsedQuery.query.published,
			limit: parsedQuery.query.limit,
			offset: parsedQuery.query.offset,
		});
		return jsonResponse({
			ok: true,
			items: page.items.map(serializePageSummary),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin pages API: gagal memuat daftar halaman.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const POST: APIRoute = async ({ locals, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const parsedBody = await readLimitedJson(request, PAGE_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const validated = parsePageInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{
				ok: false,
				error: "Data halaman belum valid.",
				fields: validated.errors,
			},
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin pages API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existing = await findAdminPageBySlug(validated.data.slug);
		if (existing) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		const row = await createAdminPage({
			title: validated.data.title,
			slug: validated.data.slug,
			body: validated.data.body ?? [],
			isPublished: validated.data.isPublished,
			seoTitle: validated.data.seoTitle,
			seoDescription: validated.data.seoDescription,
			canonicalUrl: validated.data.canonicalUrl,
			noindex: validated.data.noindex,
			publishedAt: validated.data.isPublished ? new Date() : null,
		});
		return jsonResponse(
			{ ok: true, item: serializePageSummary(row) },
			{ status: 201 },
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin pages API: gagal membuat halaman.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET, POST");
};
