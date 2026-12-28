import type { APIRoute } from "astro";
import {
	PRODUCT_BODY_LIMIT_BYTES,
	parseProductInput,
	parseProductListQuery,
	serializeProductItem,
	serializeProductSummary,
} from "../../../../lib/api/admin-products.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createAdminProduct,
	findAdminProductBySlug,
	findExistingProductIds,
	listAdminProducts,
} from "../../../../lib/db/repositories/admin/products.ts";
import {
	getAdminBrandById,
	getAdminCategoryById,
} from "../../../../lib/db/repositories/admin/taxonomy.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_SLUG = {
	ok: false,
	error: "Slug produk sudah dipakai.",
	fields: { slug: "Slug produk sudah dipakai." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse({ ok: false, error: "Akses ditolak." }, { status: 403 });
	}

	const parsedQuery = parseProductListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse({ ok: false, error: parsedQuery.message }, { status: 400 });
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin products API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listAdminProducts(parsedQuery.query);
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeProductSummary),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin products API: gagal memuat daftar produk.");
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

	const parsedBody = await readLimitedJson(request, PRODUCT_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const validated = parseProductInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{ ok: false, error: "Data produk belum valid.", fields: validated.errors },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin products API: database belum dikonfigurasi.");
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
			if (!category || category.kind !== "product") {
				fieldErrors.categoryId = "Kategori produk tidak ditemukan.";
			}
		}
		if (data.brandId) {
			const brand = await getAdminBrandById(data.brandId);
			if (!brand) fieldErrors.brandId = "Brand tidak ditemukan.";
		}
		if (data.relatedProductIds.length > 0) {
			const found = await findExistingProductIds(data.relatedProductIds);
			if (found.size !== data.relatedProductIds.length) {
				fieldErrors.relatedProductIds = "Sebagian produk terkait tidak ditemukan.";
			}
		}
		if (Object.keys(fieldErrors).length > 0) {
			return jsonResponse(
				{ ok: false, error: "Referensi produk belum valid.", fields: fieldErrors },
				{ status: 400 },
			);
		}

		const existing = await findAdminProductBySlug(data.slug);
		if (existing) return jsonResponse(DUPLICATE_SLUG, { status: 409 });

		const publishedAt =
			data.publishedAt !== undefined
				? data.publishedAt
				: data.isPublished
					? new Date()
					: null;

		const row = await createAdminProduct({
			name: data.name,
			slug: data.slug,
			excerpt: data.excerpt,
			description: data.description ?? null,
			sku: data.sku,
			price: data.price,
			currency: data.currency,
			stock: data.stock,
			stockStatus: data.stockStatus,
			availability: data.availability,
			specifications: data.specifications,
			shopeeUrl: data.shopeeUrl,
			tokopediaUrl: data.tokopediaUrl,
			featured: data.featured,
			isPublished: data.isPublished,
			categoryId: data.categoryId,
			brandId: data.brandId,
			seoTitle: data.seoTitle,
			seoDescription: data.seoDescription,
			canonicalUrl: data.canonicalUrl,
			noindex: data.noindex,
			publishedAt,
			images: data.images,
			relatedProductIds: data.relatedProductIds,
		});
		if (!row) {
			return jsonResponse(
				{ ok: false, error: "Produk gagal dibuat." },
				{ status: 500 },
			);
		}
		return jsonResponse(
			{ ok: true, item: serializeProductItem(row) },
			{ status: 201 },
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin products API: gagal membuat produk.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, POST");
