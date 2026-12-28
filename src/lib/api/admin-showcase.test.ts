import assert from "node:assert/strict";
import test from "node:test";

import {
	CCTV_MAX_ITEMS,
	parseCctvPackageInput,
	parseCtaLink,
	parseHeroSlideInput,
	parseShowcaseListQuery,
	serializeCctvPackage,
	serializeHeroSlide,
} from "./admin-showcase.ts";

const NOW = new Date("2026-12-28T10:00:00.000Z");

test("parseCtaLink accepts safe internal paths and http(s) URLs only", () => {
	const errors: Record<string, string> = {};
	assert.equal(parseCtaLink("/products?ref=hero", "ctaLink", errors), "/products?ref=hero");
	assert.equal(
		parseCtaLink("https://wa.me/628123", "ctaLink", errors),
		"https://wa.me/628123",
	);
	assert.equal(errors.ctaLink, undefined);

	for (const bad of [
		"//evil.example",
		"/a/../b",
		"javascript:alert(1)",
		"https://user:pass@example.test",
		"/has space",
	]) {
		const fieldErrors: Record<string, string> = {};
		assert.equal(parseCtaLink(bad, "ctaLink", fieldErrors), null, bad);
		assert.ok(fieldErrors.ctaLink, bad);
	}
});

test("parseHeroSlideInput validates and normalizes a slide", () => {
	const result = parseHeroSlideInput({
		headline: "  Solusi CCTV  ",
		badge: "  Baru  ",
		subheadline: "  Instalasi profesional  ",
		backgroundImageUrl: " /media/hero.jpg ",
		backgroundImageAlt: "  Kamera  ",
		ctaText: "  Konsultasi  ",
		ctaLink: " /contact ",
		displayOrder: "2",
		isActive: true,
		isPublished: true,
		publishedAt: "2026-12-30T08:00:00.000Z",
	});
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.data.headline, "Solusi CCTV");
	assert.equal(result.data.badge, "Baru");
	assert.equal(result.data.backgroundImageUrl, "/media/hero.jpg");
	assert.equal(result.data.ctaLink, "/contact");
	assert.equal(result.data.displayOrder, 2);
	assert.equal(result.data.isActive, true);
	assert.equal(result.data.isPublished, true);
	assert.equal(result.data.publishedAt?.toISOString(), "2026-12-30T08:00:00.000Z");

	const minimal = parseHeroSlideInput({
		headline: "Halo",
		isActive: false,
		isPublished: false,
	});
	assert.equal(minimal.ok, true);
	if (minimal.ok) {
		assert.equal(minimal.data.displayOrder, 0);
		assert.equal(minimal.data.badge, null);
		assert.equal(minimal.data.publishedAt, undefined);
	}
});

test("parseHeroSlideInput rejects invalid fields", () => {
	const invalid = parseHeroSlideInput({
		headline: "",
		backgroundImageUrl: "javascript:alert(1)",
		ctaLink: "https://user:pass@example.test",
		displayOrder: -1,
		isActive: "yes",
		isPublished: 1,
		publishedAt: "nope",
	});
	assert.equal(invalid.ok, false);
	if (invalid.ok) return;
	for (const field of [
		"headline",
		"backgroundImageUrl",
		"ctaLink",
		"displayOrder",
		"isActive",
		"isPublished",
		"publishedAt",
	]) {
		assert.ok(invalid.errors[field], field);
	}
	assert.equal(parseHeroSlideInput(null).ok, false);
});

test("parseCctvPackageInput validates and normalizes a package", () => {
	const result = parseCctvPackageInput({
		name: "  Paket Hemat  ",
		description: "  4 kamera  ",
		imageUrl: " /media/paket.jpg ",
		imageAlt: "  Paket  ",
		price: "3500000.5",
		items: ["  4 kamera  ", "", "  DVR  "],
		installationIncluded: true,
		displayOrder: 1,
		isPublished: true,
		publishedAt: null,
	});
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.data.name, "Paket Hemat");
	assert.equal(result.data.price, 3500000.5);
	assert.deepEqual(result.data.items, ["4 kamera", "DVR"]);
	assert.equal(result.data.installationIncluded, true);
	assert.equal(result.data.publishedAt, null);

	const minimal = parseCctvPackageInput({
		name: "Paket",
		description: "Deskripsi",
		installationIncluded: false,
		isPublished: false,
	});
	assert.equal(minimal.ok, true);
	if (minimal.ok) {
		assert.equal(minimal.data.price, null);
		assert.deepEqual(minimal.data.items, []);
		assert.equal(minimal.data.displayOrder, 0);
	}
});

test("parseCctvPackageInput rejects invalid fields", () => {
	const invalid = parseCctvPackageInput({
		name: "",
		description: "",
		imageUrl: "//evil.example/x.png",
		price: -5,
		items: Array.from({ length: CCTV_MAX_ITEMS + 1 }, () => "item"),
		installationIncluded: "yes",
		displayOrder: 1.5,
		isPublished: false,
		publishedAt: "invalid",
	});
	assert.equal(invalid.ok, false);
	if (!invalid.ok) {
		for (const field of [
			"name",
			"description",
			"imageUrl",
			"price",
			"items",
			"installationIncluded",
			"displayOrder",
			"publishedAt",
		]) {
			assert.ok(invalid.errors[field], field);
		}
	}

	const badItems = parseCctvPackageInput({
		name: "Paket",
		description: "Deskripsi",
		items: ["ok", 42],
		installationIncluded: false,
		isPublished: false,
	});
	assert.equal(badItems.ok, false);
	assert.equal(parseCctvPackageInput([]).ok, false);
});

test("parseShowcaseListQuery parses status and pagination", () => {
	const parsed = parseShowcaseListQuery(
		new URLSearchParams("status=draft&limit=10&offset=5"),
	);
	assert.equal(parsed.ok, true);
	if (parsed.ok) {
		assert.deepEqual(parsed.query, { published: false, limit: 10, offset: 5 });
	}
	assert.equal(parseShowcaseListQuery(new URLSearchParams("status=deleted")).ok, false);
	assert.equal(parseShowcaseListQuery(new URLSearchParams("limit=51")).ok, false);
});

test("showcase serializers expose dates as ISO strings", () => {
	const hero = serializeHeroSlide({
		id: "hero-1",
		headline: "Halo",
		badge: null,
		subheadline: null,
		backgroundImageUrl: null,
		backgroundImageAlt: null,
		ctaText: null,
		ctaLink: null,
		displayOrder: 0,
		isActive: true,
		isPublished: true,
		publishedAt: NOW,
		createdAt: NOW,
		updatedAt: NOW,
	});
	assert.equal(hero.publishedAt, NOW.toISOString());
	assert.equal(hero.isActive, true);

	const pkg = serializeCctvPackage({
		id: "pkg-1",
		name: "Paket",
		description: "Deskripsi",
		imageUrl: null,
		imageAlt: null,
		price: 100,
		items: ["A"],
		installationIncluded: true,
		displayOrder: 2,
		isPublished: false,
		publishedAt: null,
		createdAt: NOW,
		updatedAt: NOW,
	});
	assert.equal(pkg.price, 100);
	assert.deepEqual(pkg.items, ["A"]);
	assert.equal(pkg.publishedAt, null);
});
