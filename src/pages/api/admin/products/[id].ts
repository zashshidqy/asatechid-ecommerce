import type { APIRoute } from "astro";
import {
	PRODUCT_BODY_LIMIT_BYTES,
	describeProductDescription,
	parseProductInput,
	serializeProductItem,
} from "../../../../lib/api/admin-products.ts";
import { isUuid } from "../../../../lib/api/identifiers.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	deleteAdminProduct,
	findAdminProductBySlug,
	findExistingProductIds,
	getAdminProductById,
	updateAdminProduct,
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
		return jsonResponse({ ok: false, error: "ID produk tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin products API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const row = await getAdminProductById(id);
		if (!row) {
			return jsonResponse({ ok: false, error: "Produk tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeProductItem(row) });
	} catch {
		console.error("Admin products API: gagal memuat produk.");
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
		return jsonResponse({ ok: false, error: "ID produk tidak valid." }, { status: 400 });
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
		const existing = await getAdminProductById(id);
		if (!existing) {
			return jsonResponse({ ok: false, error: "Produk tidak ditemukan." }, { status: 404 });
		}

		const data = validated.data;
		if (
			data.description !== undefined &&
			!describeProductDescription(existing.description).editable
		) {
			return jsonResponse(
				{
					ok: false,
					error: "Deskripsi produk belum dapat diubah dari editor ini.",
					fields: {
						description:
							"Deskripsi ini memuat blok Portable Text lanjutan yang belum didukung editor teks.",
					},
				},
				{ status: 409 },
			);
		}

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
		if (data.relatedProductIds.includes(id)) {
			fieldErrors.relatedProductIds =
				"Produk tidak dapat dijadikan produk terkait untuk dirinya sendiri.";
		} else if (data.relatedProductIds.length > 0) {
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

		const sameSlug = await findAdminProductBySlug(data.slug);
		if (sameSlug && sameSlug.id !== id) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}

		let publishedAt: Date | null;
		if (data.publishedAt !== undefined) {
			publishedAt = data.publishedAt;
		} else if (!data.isPublished) {
			publishedAt = null;
		} else {
			publishedAt = existing.publishedAt ?? new Date();
		}

		const row = await updateAdminProduct(id, {
			name: data.name,
			slug: data.slug,
			excerpt: data.excerpt,
			description: data.description,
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
			return jsonResponse({ ok: false, error: "Produk tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true, item: serializeProductItem(row) });
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_SLUG, { status: 409 });
		}
		console.error("Admin products API: gagal memperbarui produk.");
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
		return jsonResponse({ ok: false, error: "ID produk tidak valid." }, { status: 400 });
	}
	if (!isDatabaseConfigured()) {
		console.error("Admin products API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}
	try {
		const deleted = await deleteAdminProduct(id);
		if (!deleted) {
			return jsonResponse({ ok: false, error: "Produk tidak ditemukan." }, { status: 404 });
		}
		return jsonResponse({ ok: true });
	} catch {
		console.error("Admin products API: gagal menghapus produk.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => methodNotAllowed("GET, PUT, DELETE");
