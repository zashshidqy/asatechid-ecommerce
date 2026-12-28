import type { APIRoute } from "astro";
import {
	POST_BODY_LIMIT_BYTES,
	parsePostInput,
	parsePostListQuery,
	serializePostItem,
	serializePostSummary,
} from "../../../../lib/api/admin-posts.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import { getAdminAuthorById } from "../../../../lib/db/repositories/admin/authors.ts";
import {
	createAdminPost,
	findAdminPostBySlug,
	findExistingPostIds,
	findExistingTagIds,
	listAdminPosts,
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

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}

	const parsedQuery = parsePostListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin posts API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listAdminPosts(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializePostSummary),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin posts API: gagal memuat daftar artikel.");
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
		const data = validated.data;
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
		if (data.relatedPostIds.length > 0) {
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

		const existing = await findAdminPostBySlug(data.slug);
		if (existing) return jsonResponse(DUPLICATE_SLUG, { status: 409 });

		const publishedAt =
			data.publishedAt !== undefined
				? data.publishedAt
				: data.status === "published"
					? new Date()
					: null;

		const row = await createAdminPost({
			title: data.title,
			slug: data.slug,
			excerpt: data.excerpt,
			body: data.body ?? [],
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
			return jsonResponse(
				{ ok: false, error: "Artikel gagal dibuat." },
				{ status: 500 },
			);
		}
		return jsonResponse(
			{ ok: true, item: serializePostItem(row) },
			{ status: 201 },
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin posts API: gagal membuat artikel.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
