import assert from "node:assert/strict";
import test from "node:test";

import {
	PRODUCT_MAX_IMAGES,
	PRODUCT_MAX_SPECIFICATIONS,
	describeProductDescription,
	parseProductInput,
	parseProductListQuery,
	serializeProductItem,
	serializeProductSummary,
} from "./admin-products.ts";

const NOW = new Date("2026-12-28T10:00:00.000Z");
const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const BRAND_ID = "22222222-2222-4222-8222-222222222222";
const RELATED_ID = "33333333-3333-4333-8333-333333333333";

const VALID_INPUT = {
	name: "  Kamera CCTV Indoor  ",
	slug: "  kamera-cctv-indoor  ",
	excerpt: "  Kamera untuk dalam ruangan  ",
	description: "Kamera CCTV indoor\n## Fitur\nResolusi tinggi",
	sku: "  SKU-001  ",
	price: "1250000.50",
	currency: " idr ",
	stock: "12",
	stockStatus: " tersedia ",
	availability: " ready ",
	specifications: [
		{ label: " Resolusi ", value: " 2 MP " },
		{ label: "", value: "" },
	],
	shopeeUrl: "https://shopee.co.id/product/1",
	tokopediaUrl: "https://www.tokopedia.com/product/1",
	featured: true,
	isPublished: true,
	categoryId: CATEGORY_ID,
	brandId: BRAND_ID,
	seoTitle: "  Judul SEO  ",
	seoDescription: "  Deskripsi SEO  ",
	canonicalUrl: "https://securesystem.id/products/kamera-cctv-indoor",
	noindex: false,
	publishedAt: "2026-12-30T08:00:00.000Z",
	images: [
		{ url: " /media/kamera.jpg ", alt: " Kamera " },
		{ url: "https://cdn.example.test/kamera-2.jpg", alt: "" },
		{ url: "   ", alt: "diabaikan" },
	],
	relatedProductIds: [RELATED_ID, RELATED_ID],
};

test("parseProductInput validates and normalizes a complete product", () => {
	const result = parseProductInput(VALID_INPUT);
	assert.equal(result.ok, true);
	if (!result.ok) return;
	const data = result.data;
	assert.equal(data.name, "Kamera CCTV Indoor");
	assert.equal(data.slug, "kamera-cctv-indoor");
	assert.equal(data.excerpt, "Kamera untuk dalam ruangan");
	assert.equal(data.price, 1250000.5);
	assert.equal(data.currency, "IDR");
	assert.equal(data.stock, 12);
	assert.equal(data.specifications.length, 1);
	assert.deepEqual(data.specifications[0], { label: "Resolusi", value: "2 MP" });
	assert.equal(data.images.length, 2);
	assert.equal(data.images[0]?.url, "/media/kamera.jpg");
	assert.deepEqual(data.relatedProductIds, [RELATED_ID]);
	assert.equal(data.publishedAt?.toISOString(), "2026-12-30T08:00:00.000Z");
	assert.equal(data.description?.length, 3);
	assert.equal(data.description?.[1]?.style, "h2");
});

test("parseProductInput accepts minimal input and optional fields as null/defaults", () => {
	const result = parseProductInput({
		name: "Produk Minimal",
		slug: "produk-minimal",
		featured: false,
		isPublished: false,
		noindex: true,
	});
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.data.price, null);
	assert.equal(result.data.stock, null);
	assert.equal(result.data.currency, null);
	assert.equal(result.data.categoryId, null);
	assert.equal(result.data.brandId, null);
	assert.deepEqual(result.data.specifications, []);
	assert.deepEqual(result.data.images, []);
	assert.deepEqual(result.data.relatedProductIds, []);
	assert.equal(result.data.description, undefined);
	assert.equal(result.data.publishedAt, undefined);
});

test("parseProductInput rejects invalid fields with field errors", () => {
	const invalid = parseProductInput({
		name: "",
		slug: "Bad Slug",
		price: -1,
		currency: "rupiah",
		stock: 1.5,
		specifications: [{ label: "Label", value: "" }],
		shopeeUrl: "javascript:alert(1)",
		tokopediaUrl: "https://user:pass@tokopedia.com",
		featured: "yes",
		isPublished: 1,
		noindex: null,
		categoryId: "not-a-uuid",
		brandId: 42,
		canonicalUrl: "ftp://example.test",
		publishedAt: "nope",
		description: 123,
		images: [{ url: "//evil.example/x.png", alt: "x" }],
		relatedProductIds: ["bad-id"],
	});
	assert.equal(invalid.ok, false);
	if (invalid.ok) return;
	for (const field of [
		"name",
		"slug",
		"price",
		"currency",
		"stock",
		"specifications",
		"shopeeUrl",
		"tokopediaUrl",
		"featured",
		"isPublished",
		"noindex",
		"categoryId",
		"brandId",
		"canonicalUrl",
		"publishedAt",
		"description",
		"images",
		"relatedProductIds",
	]) {
		assert.ok(invalid.errors[field], field);
	}

	const tooManySpecs = parseProductInput({
		name: "Produk",
		slug: "produk",
		featured: false,
		isPublished: false,
		noindex: false,
		specifications: Array.from({ length: PRODUCT_MAX_SPECIFICATIONS + 1 }, (_, i) => ({
			label: `L${i}`,
			value: `V${i}`,
		})),
	});
	assert.equal(tooManySpecs.ok, false);

	const tooManyImages = parseProductInput({
		name: "Produk",
		slug: "produk",
		featured: false,
		isPublished: false,
		noindex: false,
		images: Array.from({ length: PRODUCT_MAX_IMAGES + 1 }, () => ({
			url: "/media/a.png",
			alt: "a",
		})),
	});
	assert.equal(tooManyImages.ok, false);

	assert.equal(parseProductInput(null).ok, false);
	assert.equal(parseProductInput([]).ok, false);
});

test("parseProductListQuery parses status, search, and pagination", () => {
	const parsed = parseProductListQuery(
		new URLSearchParams("status=published&q=cctv&limit=20&offset=10"),
	);
	assert.equal(parsed.ok, true);
	if (parsed.ok) {
		assert.deepEqual(parsed.query, {
			published: true,
			search: "cctv",
			limit: 20,
			offset: 10,
		});
	}
	assert.equal(parseProductListQuery(new URLSearchParams("status=x")).ok, false);
	assert.equal(parseProductListQuery(new URLSearchParams("limit=51")).ok, false);
	assert.equal(parseProductListQuery(new URLSearchParams("offset=-1")).ok, false);
	assert.equal(
		parseProductListQuery(new URLSearchParams(`q=${"a".repeat(101)}`)).ok,
		false,
	);
});

test("product description analysis round-trips supported blocks and flags advanced ones", () => {
	assert.deepEqual(describeProductDescription(null), {
		editable: true,
		text: "",
		blockCount: 0,
	});
	const editable = parseProductInput({
		...VALID_INPUT,
		description: "Halooo\n## Judul",
	});
	assert.equal(editable.ok, true);
	if (editable.ok) {
		const analysis = describeProductDescription(editable.data.description);
		assert.equal(analysis.editable, true);
		assert.equal(analysis.text, "Halooo\n## Judul");
	}

	const advanced = describeProductDescription([
		{
			_type: "image",
			url: "https://example.test/a.jpg",
		},
	]);
	assert.equal(advanced.editable, false);
	assert.equal(advanced.blockCount, 1);
});

test("product serializers expose summary and detail shapes", () => {
	const summaryRow = {
		id: "prod-1",
		name: "Kamera",
		slug: "kamera",
		excerpt: null,
		price: 100,
		currency: "IDR",
		stock: 2,
		stockStatus: "tersedia",
		featured: true,
		isPublished: true,
		publishedAt: NOW,
		categoryId: CATEGORY_ID,
		brandId: BRAND_ID,
		updatedAt: NOW,
		category: { name: "CCTV" },
		brand: { name: "Brand" },
		images: [{ url: "/media/a.jpg", alt: "a" }],
	};
	const summary = serializeProductSummary(summaryRow);
	assert.equal(summary.categoryName, "CCTV");
	assert.equal(summary.brandName, "Brand");
	assert.equal(summary.imageUrl, "/media/a.jpg");
	assert.equal(summary.publishedAt, NOW.toISOString());

	const item = serializeProductItem({
		...summaryRow,
		sku: "SKU",
		availability: "ready",
		specifications: [{ label: "A", value: "B" }],
		shopeeUrl: null,
		tokopediaUrl: null,
		seoTitle: null,
		seoDescription: null,
		canonicalUrl: null,
		noindex: false,
		description: [],
		createdAt: NOW,
		related: [{ relatedProductId: RELATED_ID }],
	});
	assert.equal(item.descriptionEditable, true);
	assert.equal(item.descriptionText, "");
	assert.deepEqual(item.relatedProductIds, [RELATED_ID]);
	assert.deepEqual(item.images, [{ url: "/media/a.jpg", alt: "a" }]);
});
