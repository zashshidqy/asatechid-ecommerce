import type { APIRoute } from "astro";
import {
	POST_BODY_LIMIT_BYTES,
	describePostBody,
	parsePostInput,
	serializePostItem,
} from "../../../../lib/api/admin-posts.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import { getAdminAuthorById } from "../../../../lib/db/repositories/admin/authors.ts";
import {
	deleteAdminPost,
	findAdminPostBySlug,
	findExistingPostIds,
	findExistingTagIds,
	getAdminPostById,
	updateAdminPost,
} from "../../../../lib/db/repositories/admin/posts.ts";
import { getAdminCategoryById } from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug artikel sudah dipakai.",
	fields: { slug: "Slug artikel sudah dipakai." },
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
		return jsonResponse({ ok: false, error: "ID artikel tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin posts API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const row = await getAdminPostById(id);
		if (!row) {
			return jsonResponse({ ok: false, error: "Artikel tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializePostItem(row) });
	} catch {
		console.error("Admin posts API: gagal memuat artikel.");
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
		return jsonResponse({ ok: false, error: "ID artikel tidak valid." }, { status: 400 });
	}

	const parsedBody = await readLimitedJson(request, POST_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}
	const validated = parsePostInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data artikel belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin posts API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existing = await getAdminPostById(id);
		if (!existing) {
			return jsonResponse({ ok: false, error: "Artikel tidak ditemukan." }, { status: 404 });
		}

		const data = validated.data;
		if (
			data.body !== undefined &&
			!describePostBody(existing.body).editable
		) {
			return jsonResponse(
				{
					ok: false,
					error: "Isi artikel belum dapat diubah dari editor ini.",
					fields: {
						body: "Artikel ini memuat blok Portable Text lanjutan yang belum didukung editor teks.",
					},
				},
				{ status: 409 },
			);
		}

		const fieldErrors: Record<string, string> = {};
		if (data.categoryId) {
			const category = await getAdminCategoryById(data.categoryId);
			if (!category || category.kind !== "post") {
				fieldErrors.categoryId = "Kategori artikel tidak ditemukan.";
			}
		}
		if (data.authorId) {
			const author = await getAdminAuthorById(data.authorId);
			if (!author) fieldErrors.authorId = "Penulis tidak ditemukan.";
		}
		if (data.tagIds.length > 0) {
			const found = await findExistingTagIds(data.tagIds);
			if (found.size !== data.tagIds.length) {
				fieldErrors.tagIds = "Sebagian tag tidak ditemukan.";
			}
		}
		if (data.relatedPostIds.includes(id)) {
			fieldErrors.relatedPostIds =
				"Artikel tidak dapat dijadikan artikel terkait untuk dirinya sendiri.";
		} else if (data.relatedPostIds.length > 0) {
			const found = await findExistingPostIds(data.relatedPostIds);
			if (found.size !== data.relatedPostIds.length) {
				fieldErrors.relatedPostIds = "Sebagian artikel terkait tidak ditemukan.";
			}
		}
		if (Object.keys(fieldErrors).length > 0) {
			return jsonResponse(
				{ ok: false, error: "Referensi artikel belum valid.", fields: fieldErrors },
				{ status: 400 },
			);
		}

		const sameSlug = await findAdminPostBySlug(data.slug);
		if (sameSlug && sameSlug.id !== id) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}

		let publishedAt: Date | null;
		if (data.publishedAt !== undefined) {
			publishedAt = data.publishedAt;
		} else if (data.status === "published") {
			publishedAt = existing.publishedAt ?? new Date();
		} else {
			publishedAt = null;
		}

		const row = await updateAdminPost(id, {
			title: data.title,
			slug: data.slug,
			excerpt: data.excerpt,
			body: data.body,
			authorId: data.authorId,
			authorRole: data.authorRole,
			categoryId: data.categoryId,
			featuredImageUrl: data.featuredImageUrl,
			featuredImageAlt: data.featuredImageAlt,
			seoTitle: data.seoTitle,
			seoDescription: data.seoDescription,
			canonicalUrl: data.canonicalUrl,
			noindex: data.noindex,
			status: data.status,
			publishedAt,
			tagIds: data.tagIds,
			relatedPostIds: data.relatedPostIds,
		});
		if (!row) {
			return jsonResponse({ ok: false, error: "Artikel tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializePostItem(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin posts API: gagal memperbarui artikel.");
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
		return jsonResponse({ ok: false, error: "ID artikel tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin posts API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const deleted = await deleteAdminPost(id);
		if (!deleted) {
			return jsonResponse({ ok: false, error: "Artikel tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin posts API: gagal menghapus artikel.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, PUT, DELETE");
