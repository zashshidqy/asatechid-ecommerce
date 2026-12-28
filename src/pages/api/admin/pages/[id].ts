import type { APIRoute } from "astro";
import {
	PAGE_BODY_LIMIT_BYTES,
	analyzePageBody,
	parsePageInput,
	serializePageItem,
} from "../../../../lib/api/admin-pages.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	deleteAdminPage,
	findAdminPageBySlug,
	getAdminPageById,
	updateAdminPage,
} from "../../../../lib/db/repositories/admin/pages.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug halaman sudah dipakai.",
	fields: { slug: "Slug halaman sudah dipakai." },
};

function parseId(params: Record<string, string | undefined>): string | null {
	const id = typeof params.id === "string" ? params.id.trim() : "";
	return isUuid(id) ? id : null;
}

export const GET: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = parseId(params);
	if (!id) {
		return jsonResponse(
			{ ok: false, error: "ID halaman tidak valid." },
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
		const row = await getAdminPageById(id);
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Halaman tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializePageItem(row) });
	} catch {
		console.error("Admin pages API: gagal memuat halaman.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const PUT: APIRoute = async ({ locals, params, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = parseId(params);
	if (!id) {
		return jsonResponse(
			{ ok: false, error: "ID halaman tidak valid." },
			{ status: 400 },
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
		const existing = await getAdminPageById(id);
		if (!existing) {
			return jsonResponse(
				{ ok: false, error: "Halaman tidak ditemukan." },
				{ status: 404 },
			);
		}

		if (
			validated.data.body !== undefined &&
			!analyzePageBody(existing.body).editable
		) {
			return jsonResponse(
				{
					ok: false,
					error: "Konten halaman belum dapat diubah dari editor ini.",
					fields: {
						body: "Konten ini memuat blok Portable Text lanjutan yang belum didukung editor teks.",
					},
				},
				{ status: 409 },
			);
		}

		const existingWithSlug = await findAdminPageBySlug(validated.data.slug);
		if (existingWithSlug && existingWithSlug.id !== id) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}

		const publishedAt = validated.data.isPublished
			? existing.isPublished
				? existing.publishedAt
				: new Date()
			: null;

		const row = await updateAdminPage(id, {
			title: validated.data.title,
			slug: validated.data.slug,
			body: validated.data.body,
			isPublished: validated.data.isPublished,
			seoTitle: validated.data.seoTitle,
			seoDescription: validated.data.seoDescription,
			canonicalUrl: validated.data.canonicalUrl,
			noindex: validated.data.noindex,
			publishedAt,
		});
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Halaman tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true, item: serializePageItem(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin pages API: gagal memperbarui halaman.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const DELETE: APIRoute = async ({ locals, params }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const id = parseId(params);
	if (!id) {
		return jsonResponse(
			{ ok: false, error: "ID halaman tidak valid." },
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
		const deleted = await deleteAdminPage(id);
		if (!deleted) {
			return jsonResponse(
				{ ok: false, error: "Halaman tidak ditemukan." },
				{ status: 404 },
			);
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin pages API: gagal menghapus halaman.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET, PUT, DELETE");
};
