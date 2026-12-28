import assert from "node:assert/strict";
import test from "node:test";

import {
	TAXONOMY_NAME_MAX_LENGTH,
	parseBrandInput,
	parseBrandListQuery,
	parseCategoryInput,
	parseCategoryListQuery,
	parseTagInput,
	parseTagListQuery,
	serializeBrand,
	serializeCategory,
	serializeTag,
} from "./admin-taxonomy.ts";

const NOW = new Date("2026-12-28T10:00:00.000Z");

test("parseCategoryInput validates kind, text, slug, and publication flag", () => {
	const valid = parseCategoryInput({
		kind: "product",
		name: "  CCTV Indoor  ",
		slug: "  cctv-indoor  ",
		description: "  Kamera dalam ruangan  ",
		isPublished: true,
	});
	assert.equal(valid.ok, true);
	if (!valid.ok) return;
	assert.deepEqual(valid.data, {
		kind: "product",
		name: "CCTV Indoor",
		slug: "cctv-indoor",
		description: "Kamera dalam ruangan",
		isPublished: true,
	});

	const badKind = parseCategoryInput({
		kind: "service",
		name: "X",
		slug: "x",
		isPublished: false,
	});
	assert.equal(badKind.ok, false);
	if (!badKind.ok) assert.ok(badKind.errors.kind);

	const badSlug = parseCategoryInput({
		kind: "post",
		name: "X",
		slug: "Bad Slug",
		isPublished: false,
	});
	assert.equal(badSlug.ok, false);
	if (!badSlug.ok) assert.ok(badSlug.errors.slug);

	const tooLong = parseCategoryInput({
		kind: "post",
		name: "a".repeat(TAXONOMY_NAME_MAX_LENGTH + 1),
		slug: "x",
		isPublished: "yes",
	});
	assert.equal(tooLong.ok, false);
	if (!tooLong.ok) {
		assert.ok(tooLong.errors.name);
		assert.ok(tooLong.errors.isPublished);
	}

	assert.equal(parseCategoryInput(null).ok, false);
	assert.equal(parseCategoryInput([]).ok, false);
});

test("parseBrandInput validates URLs, logo, dates, and null handling", () => {
	const valid = parseBrandInput({
		name: "  Hikvision  ",
		slug: "hikvision",
		description: "",
		logoUrl: " /media/hikvision.png ",
		logoAlt: " Hikvision ",
		website: " https://www.hikvision.com/id/ ",
		isPublished: true,
		publishedAt: "2026-12-30T08:00:00.000Z",
	});
	assert.equal(valid.ok, true);
	if (!valid.ok) return;
	assert.equal(valid.data.name, "Hikvision");
	assert.equal(valid.data.description, null);
	assert.equal(valid.data.logoUrl, "/media/hikvision.png");
	assert.equal(valid.data.website, "https://www.hikvision.com/id/");
	assert.equal(valid.data.publishedAt?.toISOString(), "2026-12-30T08:00:00.000Z");

	const absoluteLogo = parseBrandInput({
		name: "Brand",
		slug: "brand",
		logoUrl: "https://cdn.example.test/logo.png",
		website: "http://example.test",
		isPublished: false,
	});
	assert.equal(absoluteLogo.ok, true);
	if (absoluteLogo.ok) {
		assert.equal(absoluteLogo.data.logoUrl, "https://cdn.example.test/logo.png");
		assert.equal(absoluteLogo.data.publishedAt, undefined);
	}

	const invalid = parseBrandInput({
		name: "",
		slug: "Bad Slug",
		logoUrl: "javascript:alert(1)",
		website: "https://user:pass@example.test",
		isPublished: "true",
		publishedAt: "not-a-date",
	});
	assert.equal(invalid.ok, false);
	if (invalid.ok) return;
	for (const field of [
		"name",
		"slug",
		"logoUrl",
		"website",
		"isPublished",
		"publishedAt",
	]) {
		assert.ok(invalid.errors[field], field);
	}

	const protocolRelative = parseBrandInput({
		name: "Brand",
		slug: "brand",
		logoUrl: "//evil.example/logo.png",
		isPublished: false,
	});
	assert.equal(protocolRelative.ok, false);
});

test("parseTagInput requires a valid name and slug", () => {
	const valid = parseTagInput({ name: "  Tips  ", slug: " tips " });
	assert.equal(valid.ok, true);
	if (valid.ok) assert.deepEqual(valid.data, { name: "Tips", slug: "tips" });

	const invalid = parseTagInput({ name: " ", slug: "" });
	assert.equal(invalid.ok, false);
	if (!invalid.ok) {
		assert.ok(invalid.errors.name);
		assert.ok(invalid.errors.slug);
	}
});

test("taxonomy list queries parse filters and reject invalid parameters", () => {
	const categoryQuery = parseCategoryListQuery(
		new URLSearchParams("kind=post&status=published&q=tips&limit=10&offset=5"),
	);
	assert.equal(categoryQuery.ok, true);
	if (categoryQuery.ok) {
		assert.deepEqual(categoryQuery.query, {
			kind: "post",
			published: true,
			search: "tips",
			limit: 10,
			offset: 5,
		});
	}
	assert.equal(parseCategoryListQuery(new URLSearchParams("kind=x")).ok, false);
	assert.equal(parseCategoryListQuery(new URLSearchParams("status=x")).ok, false);
	assert.equal(parseCategoryListQuery(new URLSearchParams("limit=101")).ok, false);
	assert.equal(parseCategoryListQuery(new URLSearchParams("offset=-1")).ok, false);

	const brandQuery = parseBrandListQuery(
		new URLSearchParams("status=draft&q=hik&limit=25&offset=0"),
	);
	assert.equal(brandQuery.ok, true);
	if (brandQuery.ok) {
		assert.deepEqual(brandQuery.query, {
			published: false,
			search: "hik",
			limit: 25,
			offset: 0,
		});
	}

	const tagQuery = parseTagListQuery(new URLSearchParams("q=cctv&limit=50"));
	assert.equal(tagQuery.ok, true);
	if (tagQuery.ok) {
		assert.deepEqual(tagQuery.query, { search: "cctv", limit: 50, offset: 0 });
	}
	const longSearch = parseTagListQuery(
		new URLSearchParams(`q=${"a".repeat(101)}`),
	);
	assert.equal(longSearch.ok, false);
});

test("serializers convert dates and preserve nullable fields", () => {
	const category = serializeCategory({
		id: "cat-1",
		kind: "product",
		name: "CCTV",
		slug: "cctv",
		description: null,
		isPublished: true,
		createdAt: NOW,
		updatedAt: NOW,
	});
	assert.equal(category.createdAt, NOW.toISOString());
	assert.equal(category.description, null);

	const brand = serializeBrand({
		id: "brand-1",
		name: "Hikvision",
		slug: "hikvision",
		description: null,
		logoUrl: null,
		logoAlt: null,
		website: null,
		isPublished: false,
		publishedAt: null,
		createdAt: NOW,
		updatedAt: NOW,
	});
	assert.equal(brand.publishedAt, null);

	const tag = serializeTag({ id: "tag-1", name: "Tips", slug: "tips" });
	assert.deepEqual(tag, { id: "tag-1", name: "Tips", slug: "tips" });
});
