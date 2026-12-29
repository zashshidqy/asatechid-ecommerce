import {
	analyzePageBody,
	parsePageBodyText,
	type PortableTextBlock,
} from "./admin-pages.ts";
import { isUuid } from "./identifiers.ts";
import {
	type ValidationErrors,
	hasOwn,
	isPlainObject,
	parseBoolean,
	parseHttpUrl,
	parseImageUrl,
	parseLimitOffsetQuery,
	parseOptionalDateTime,
	parseOptionalText,
	parseOptionalUuid,
	parseRequiredText,
	parseSlug,
} from "./admin-validation.ts";

export const PRODUCT_BODY_LIMIT_BYTES = 96 * 1024;
export const PRODUCT_NAME_MAX_LENGTH = 160;
export const PRODUCT_SLUG_MAX_LENGTH = 100;
export const PRODUCT_EXCERPT_MAX_LENGTH = 600;
export const PRODUCT_SKU_MAX_LENGTH = 100;
export const PRODUCT_STATUS_MAX_LENGTH = 60;
export const PRODUCT_SEO_TITLE_MAX_LENGTH = 160;
export const PRODUCT_SEO_DESCRIPTION_MAX_LENGTH = 320;
export const PRODUCT_URL_MAX_LENGTH = 500;
export const PRODUCT_MAX_IMAGES = 12;
export const PRODUCT_MAX_RELATED = 12;
export const PRODUCT_MAX_SPECIFICATIONS = 30;
export const PRODUCT_SPEC_LABEL_MAX_LENGTH = 120;
export const PRODUCT_SPEC_VALUE_MAX_LENGTH = 300;
export const PRODUCT_DESCRIPTION_MAX_INPUT_CHARS = 20_000;
export const PRODUCT_PRICE_MAX = 999_999_999_999.99;
export const PRODUCT_STOCK_MAX = 1_000_000_000;

export interface AdminProductImageInput {
	url: string;
	alt: string;
}

export interface AdminProductSpecification {
	label: string;
	value: string;
}

export interface AdminProductInput {
	name: string;
	slug: string;
	excerpt: string | null;
	description?: PortableTextBlock[];
	sku: string | null;
	price: number | null;
	currency: string | null;
	stock: number | null;
	stockStatus: string | null;
	availability: string | null;
	specifications: AdminProductSpecification[];
	shopeeUrl: string | null;
	tokopediaUrl: string | null;
	featured: boolean;
	isPublished: boolean;
	categoryId: string | null;
	brandId: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	publishedAt: Date | null | undefined;
	images: AdminProductImageInput[];
	relatedProductIds: string[];
}

export type AdminProductParseResult =
	| { ok: true; data: AdminProductInput }
	| { ok: false; errors: ValidationErrors };

export interface AdminProductListQuery {
	published?: boolean;
	search?: string;
	limit: number;
	offset: number;
}

export interface AdminProductImageRow {
	url: string;
	alt: string;
}

export interface ProductSummaryRowLike {
	id: string;
	name: string;
	slug: string;
	excerpt: string | null;
	price: number | null;
	currency: string | null;
	stock: number | null;
	stockStatus: string | null;
	featured: boolean;
	isPublished: boolean;
	publishedAt: Date | null;
	categoryId: string | null;
	brandId: string | null;
	updatedAt: Date;
	category?: { name: string } | null;
	brand?: { name: string } | null;
	images?: AdminProductImageRow[];
}

export interface ProductDetailRowLike extends ProductSummaryRowLike {
	sku: string | null;
	availability: string | null;
	specifications: Array<{ label: string; value: string }> | null;
	shopeeUrl: string | null;
	tokopediaUrl: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	description: unknown;
	createdAt: Date;
	images: AdminProductImageRow[];
	related: Array<{ relatedProductId: string }>;
}

export interface AdminProductSummary {
	id: string;
	name: string;
	slug: string;
	excerpt: string | null;
	price: number | null;
	currency: string | null;
	stock: number | null;
	stockStatus: string | null;
	featured: boolean;
	isPublished: boolean;
	publishedAt: string | null;
	categoryId: string | null;
	categoryName: string | null;
	brandId: string | null;
	brandName: string | null;
	imageUrl: string | null;
	updatedAt: string;
}

export interface AdminProductItem extends AdminProductSummary {
	sku: string | null;
	availability: string | null;
	specifications: AdminProductSpecification[];
	shopeeUrl: string | null;
	tokopediaUrl: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	descriptionText: string | null;
	descriptionEditable: boolean;
	descriptionBlockCount: number;
	images: AdminProductImageInput[];
	relatedProductIds: string[];
	createdAt: string;
}

function parsePrice(
	value: unknown,
	errors: ValidationErrors,
): number | null {
	if (value === undefined || value === null || value === "") return null;
	let parsed: number;
	if (typeof value === "number") parsed = value;
	else if (typeof value === "string" && value.trim() !== "") {
		parsed = Number(value.trim());
	} else {
		errors.price = "Harga tidak valid.";
		return null;
	}
	if (!Number.isFinite(parsed)) {
		errors.price = "Harga tidak valid.";
		return null;
	}
	if (parsed < 0) {
		errors.price = "Harga tidak boleh negatif.";
		return null;
	}
	if (parsed > PRODUCT_PRICE_MAX) {
		errors.price = "Harga terlalu besar.";
		return null;
	}
	return Math.round(parsed * 100) / 100;
}

function parseStock(
	value: unknown,
	errors: ValidationErrors,
): number | null {
	if (value === undefined || value === null || value === "") return null;
	let parsed: number;
	if (typeof value === "number") parsed = value;
	else if (typeof value === "string" && value.trim() !== "") {
		parsed = Number(value.trim());
	} else {
		errors.stock = "Stok tidak valid.";
		return null;
	}
	if (!Number.isInteger(parsed) || parsed < 0 || parsed > PRODUCT_STOCK_MAX) {
		errors.stock = "Stok harus bilangan bulat 0 atau lebih.";
		return null;
	}
	return parsed;
}

function parseCurrency(
	value: unknown,
	errors: ValidationErrors,
): string | null {
	if (value === undefined || value === null || value === "") return null;
	if (typeof value !== "string") {
		errors.currency = "Mata uang tidak valid.";
		return null;
	}
	const normalized = value.trim().toUpperCase();
	if (!normalized) return null;
	if (!/^[A-Z]{3}$/.test(normalized)) {
		errors.currency = "Kode mata uang harus 3 huruf, misalnya IDR.";
		return null;
	}
	return normalized;
}

function parseSpecifications(
	value: unknown,
	errors: ValidationErrors,
): AdminProductSpecification[] {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value)) {
		errors.specifications = "Spesifikasi harus berupa daftar.";
		return [];
	}
	if (value.length > PRODUCT_MAX_SPECIFICATIONS) {
		errors.specifications = `Maksimal ${PRODUCT_MAX_SPECIFICATIONS} baris spesifikasi.`;
		return [];
	}
	const result: AdminProductSpecification[] = [];
	for (const entry of value) {
		if (!isPlainObject(entry)) {
			errors.specifications = "Baris spesifikasi tidak valid.";
			return [];
		}
		const label =
			typeof entry.label === "string" ? entry.label.trim() : "";
		const specValue =
			typeof entry.value === "string" ? entry.value.trim() : "";
		if (!label && !specValue) continue;
		if (!label || !specValue) {
			errors.specifications = "Label dan nilai spesifikasi wajib diisi berpasangan.";
			return [];
		}
		if (
			label.length > PRODUCT_SPEC_LABEL_MAX_LENGTH ||
			specValue.length > PRODUCT_SPEC_VALUE_MAX_LENGTH
		) {
			errors.specifications = "Label atau nilai spesifikasi terlalu panjang.";
			return [];
		}
		if (/[\u0000-\u001f\u007f]/.test(label) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(specValue)) {
			errors.specifications = "Spesifikasi mengandung karakter yang tidak diizinkan.";
			return [];
		}
		result.push({ label, value: specValue });
	}
	return result;
}

function parseImages(
	value: unknown,
	errors: ValidationErrors,
): AdminProductImageInput[] {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value)) {
		errors.images = "Gambar harus berupa daftar.";
		return [];
	}
	if (value.length > PRODUCT_MAX_IMAGES) {
		errors.images = `Maksimal ${PRODUCT_MAX_IMAGES} gambar produk.`;
		return [];
	}
	const result: AdminProductImageInput[] = [];
	for (let index = 0; index < value.length; index += 1) {
		const entry = value[index];
		if (!isPlainObject(entry)) {
			errors.images = "Data gambar tidak valid.";
			return [];
		}
		const rawUrl = typeof entry.url === "string" ? entry.url.trim() : "";
		if (!rawUrl) continue;
		const url = parseImageUrl(
			rawUrl,
			"images",
			errors,
			600,
		);
		if (!url) continue;
		const rawAlt = typeof entry.alt === "string" ? entry.alt.trim() : "";
		if (rawAlt.length > 200) {
			errors.images = "Alt gambar maksimal 200 karakter.";
			continue;
		}
		if (/[\u0000-\u001f\u007f]/.test(rawAlt)) {
			errors.images = "Alt gambar mengandung karakter yang tidak diizinkan.";
			continue;
		}
		result.push({ url, alt: rawAlt });
	}
	return result;
}

function parseRelatedIds(
	value: unknown,
	errors: ValidationErrors,
): string[] {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value)) {
		errors.relatedProductIds = "Relasi produk harus berupa daftar.";
		return [];
	}
	if (value.length > PRODUCT_MAX_RELATED) {
		errors.relatedProductIds = `Maksimal ${PRODUCT_MAX_RELATED} produk terkait.`;
		return [];
	}
	const seen = new Set<string>();
	const ids: string[] = [];
	for (const entry of value) {
		if (typeof entry !== "string" || !isUuid(entry.trim())) {
			errors.relatedProductIds = "Referensi produk terkait tidak valid.";
			return [];
		}
		const id = entry.trim();
		if (seen.has(id)) continue;
		seen.add(id);
		ids.push(id);
	}
	return ids;
}

export function parseProductInput(input: unknown): AdminProductParseResult {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const errors: ValidationErrors = {};

	const name = parseRequiredText(
		input.name,
		"name",
		"Nama produk",
		PRODUCT_NAME_MAX_LENGTH,
		errors,
	);
	const slug = parseSlug(
		input.slug,
		"slug",
		"Slug produk",
		PRODUCT_SLUG_MAX_LENGTH,
		errors,
	);
	const excerpt = parseOptionalText(
		input.excerpt,
		"excerpt",
		PRODUCT_EXCERPT_MAX_LENGTH,
		errors,
	);
	const sku = parseOptionalText(
		input.sku,
		"sku",
		PRODUCT_SKU_MAX_LENGTH,
		errors,
	);
	const price = parsePrice(input.price, errors);
	const currency = parseCurrency(input.currency, errors);
	const stock = parseStock(input.stock, errors);
	const stockStatus = parseOptionalText(
		input.stockStatus,
		"stockStatus",
		PRODUCT_STATUS_MAX_LENGTH,
		errors,
	);
	const availability = parseOptionalText(
		input.availability,
		"availability",
		PRODUCT_STATUS_MAX_LENGTH,
		errors,
	);
	const specifications = parseSpecifications(input.specifications, errors);

	const shopeeRaw = parseOptionalText(
		input.shopeeUrl,
		"shopeeUrl",
		PRODUCT_URL_MAX_LENGTH,
		errors,
	);
	const shopeeUrl = parseHttpUrl(
		shopeeRaw,
		"shopeeUrl",
		errors,
		PRODUCT_URL_MAX_LENGTH,
	);
	const tokopediaRaw = parseOptionalText(
		input.tokopediaUrl,
		"tokopediaUrl",
		PRODUCT_URL_MAX_LENGTH,
		errors,
	);
	const tokopediaUrl = parseHttpUrl(
		tokopediaRaw,
		"tokopediaUrl",
		errors,
		PRODUCT_URL_MAX_LENGTH,
	);

	const featured = parseBoolean(input.featured, "featured", errors);
	const isPublished = parseBoolean(input.isPublished, "isPublished", errors);
	const noindex = parseBoolean(input.noindex, "noindex", errors);
	const categoryId = parseOptionalUuid(input.categoryId, "categoryId", errors);
	const brandId = parseOptionalUuid(input.brandId, "brandId", errors);

	const seoTitle = parseOptionalText(
		input.seoTitle,
		"seoTitle",
		PRODUCT_SEO_TITLE_MAX_LENGTH,
		errors,
	);
	const seoDescription = parseOptionalText(
		input.seoDescription,
		"seoDescription",
		PRODUCT_SEO_DESCRIPTION_MAX_LENGTH,
		errors,
	);
	const canonicalRaw = parseOptionalText(
		input.canonicalUrl,
		"canonicalUrl",
		PRODUCT_URL_MAX_LENGTH,
		errors,
	);
	const canonicalUrl = parseHttpUrl(
		canonicalRaw,
		"canonicalUrl",
		errors,
		PRODUCT_URL_MAX_LENGTH,
	);
	const publishedAt = parseOptionalDateTime(
		input.publishedAt,
		"publishedAt",
		errors,
	);

	let description: PortableTextBlock[] | undefined;
	if (hasOwn(input, "description") && input.description !== undefined) {
		if (typeof input.description !== "string") {
			errors.description = "Deskripsi produk harus berupa teks.";
		} else {
			const parsed = parsePageBodyText(input.description);
			if (!parsed.ok) errors.description = parsed.message;
			else description = parsed.blocks;
		}
	}

	const images = parseImages(input.images, errors);
	const relatedProductIds = parseRelatedIds(input.relatedProductIds, errors);

	if (Object.keys(errors).length > 0) return { ok: false, errors };

	const data: AdminProductInput = {
		name,
		slug,
		excerpt,
		sku,
		price,
		currency,
		stock,
		stockStatus,
		availability,
		specifications,
		shopeeUrl,
		tokopediaUrl,
		featured,
		isPublished,
		categoryId,
		brandId,
		seoTitle,
		seoDescription,
		canonicalUrl,
		noindex,
		publishedAt,
		images,
		relatedProductIds,
	};
	if (description !== undefined) data.description = description;
	return { ok: true, data };
}

export function parseProductListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminProductListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, {
		defaultLimit: 20,
		maxLimit: 50,
	});
	if (!base.ok) return base;

	const statusRaw = searchParams.get("status")?.trim();
	let published: boolean | undefined;
	if (statusRaw) {
		if (statusRaw === "published") published = true;
		else if (statusRaw === "draft") published = false;
		else return { ok: false, message: "Filter status tidak valid." };
	}

	const searchRaw = searchParams.get("q")?.trim();
	let search: string | undefined;
	if (searchRaw) {
		if (searchRaw.length > 100) {
			return { ok: false, message: "Parameter pencarian terlalu panjang." };
		}
		search = searchRaw;
	}

	const query: AdminProductListQuery = { ...base.query };
	if (published !== undefined) query.published = published;
	if (search) query.search = search;
	return { ok: true, query };
}

export function describeProductDescription(blocks: unknown): {
	editable: boolean;
	text: string | null;
	blockCount: number;
} {
	const list = Array.isArray(blocks) ? blocks : [];
	const analysis = analyzePageBody(list);
	if (list.length === 0) {
		return { editable: true, text: "", blockCount: 0 };
	}
	return analysis;
}

export function serializeProductSummary(
	row: ProductSummaryRowLike,
): AdminProductSummary {
	return {
		id: row.id,
		name: row.name,
		slug: row.slug,
		excerpt: row.excerpt,
		price: row.price ?? null,
		currency: row.currency,
		stock: row.stock,
		stockStatus: row.stockStatus,
		featured: row.featured,
		isPublished: row.isPublished,
		publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
		categoryId: row.categoryId,
		categoryName: row.category?.name ?? null,
		brandId: row.brandId,
		brandName: row.brand?.name ?? null,
		imageUrl: row.images?.[0]?.url ?? null,
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function serializeProductItem(
	row: ProductDetailRowLike,
): AdminProductItem {
	const description = describeProductDescription(row.description);
	return {
		...serializeProductSummary(row),
		sku: row.sku,
		availability: row.availability,
		specifications: Array.isArray(row.specifications)
			? row.specifications
			: [],
		shopeeUrl: row.shopeeUrl,
		tokopediaUrl: row.tokopediaUrl,
		seoTitle: row.seoTitle,
		seoDescription: row.seoDescription,
		canonicalUrl: row.canonicalUrl,
		noindex: row.noindex,
		descriptionText: description.text,
		descriptionEditable: description.editable,
		descriptionBlockCount: description.blockCount,
		images: (row.images ?? []).map((image) => ({
			url: image.url,
			alt: image.alt,
		})),
		relatedProductIds: (row.related ?? []).map(
			(link) => link.relatedProductId,
		),
		createdAt: row.createdAt.toISOString(),
	};
}
