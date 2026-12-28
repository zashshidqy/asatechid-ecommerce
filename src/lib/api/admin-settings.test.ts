import assert from "node:assert/strict";
import test from "node:test";

import {
	parseSiteSettingsInput,
	serializeSiteSettings,
} from "./admin-settings.ts";

test("parseSiteSettingsInput accepts valid settings and normalizes URLs", () => {
	const result = parseSiteSettingsInput({
		title: "  ASATECHID  ",
		tagline: "  Pusat informasi keamanan  ",
		url: "https://securesystem.id/some-path",
		defaultOgImageUrl: "https://cdn.example.com/og.jpg",
		titleSeparator: " — ",
	});
	// URL with a path is rejected because site URL is an origin.
	assert.equal(result.ok, false);
	if (!result.ok) {
		assert.equal(Boolean(result.errors.url), true);
	}

	const valid = parseSiteSettingsInput({
		title: "  ASATECHID  ",
		tagline: "  Pusat informasi keamanan  ",
		url: "https://securesystem.id/",
		defaultOgImageUrl: "https://cdn.example.com/og.jpg",
		titleSeparator: " — ",
	});
	assert.equal(valid.ok, true);
	if (valid.ok) {
		assert.deepEqual(valid.data, {
			title: "ASATECHID",
			tagline: "Pusat informasi keamanan",
			url: "https://securesystem.id",
			defaultOgImageUrl: "https://cdn.example.com/og.jpg",
			titleSeparator: " — ",
		});
	}
});

test("parseSiteSettingsInput accepts schema-compatible empty optionals", () => {
	const result = parseSiteSettingsInput({
		title: "ASATECHID",
		tagline: "",
		url: "",
		defaultOgImageUrl: "  /og-default.jpg  ",
		titleSeparator: " | ",
	});
	assert.equal(result.ok, true);
	if (result.ok) {
		assert.equal(result.data.tagline, null);
		assert.equal(result.data.url, null);
		assert.equal(result.data.defaultOgImageUrl, "/og-default.jpg");
		assert.equal(result.data.titleSeparator, " | ");
	}
});

test("parseSiteSettingsInput rejects invalid fields with field errors", () => {
	const result = parseSiteSettingsInput({
		title: "Judul\u0000",
		tagline: "x".repeat(201),
		url: "ftp://example.com",
		defaultOgImageUrl: "//evil.example/og.jpg",
		titleSeparator: "   ",
	});
	assert.equal(result.ok, false);
	if (!result.ok) {
		assert.deepEqual(Object.keys(result.errors).sort(), [
			"defaultOgImageUrl",
			"tagline",
			"title",
			"titleSeparator",
			"url",
		]);
	}
});

test("parseSiteSettingsInput rejects credentialed and non-origin URLs", () => {
	for (const url of [
		"https://user:pass@example.com",
		"https://example.com/path",
		"https://example.com?query=1",
		"https://example.com#hash",
		"https://example.com/a b",
		"not a url",
	]) {
		const result = parseSiteSettingsInput({
			title: "ASATECHID",
			url,
			titleSeparator: " — ",
		});
		assert.equal(result.ok, false, url);
		if (!result.ok) assert.equal(Boolean(result.errors.url), true, url);
	}
});

test("parseSiteSettingsInput validates OG image paths and schemes", () => {
	for (const image of [
		"//evil.example/og.jpg",
		"/../secret.jpg",
		"/a/%2e%2e/secret.jpg",
		"/a%2fsecret.jpg",
		"/bad path.jpg",
		"javascript:alert(1)",
		"https://user:pass@example.com/og.jpg",
		"/%ZZ",
	]) {
		const result = parseSiteSettingsInput({
			title: "ASATECHID",
			defaultOgImageUrl: image,
			titleSeparator: " — ",
		});
		assert.equal(result.ok, false, image);
		if (!result.ok) {
			assert.equal(Boolean(result.errors.defaultOgImageUrl), true, image);
		}
	}

	const http = parseSiteSettingsInput({
		title: "ASATECHID",
		defaultOgImageUrl: "http://localhost:4321/og.png",
		titleSeparator: " — ",
	});
	assert.equal(http.ok, true);
});

test("parseSiteSettingsInput rejects non-object bodies and overlong separator", () => {
	for (const input of [null, [], "text", 42]) {
		const result = parseSiteSettingsInput(input);
		assert.equal(result.ok, false);
	}
	const longSeparator = parseSiteSettingsInput({
		title: "ASATECHID",
		titleSeparator: "x".repeat(13),
	});
	assert.equal(longSeparator.ok, false);
});

test("serializeSiteSettings emits ISO updatedAt", () => {
	const item = serializeSiteSettings({
		id: "default",
		title: "ASATECHID",
		tagline: null,
		url: "https://securesystem.id",
		defaultOgImageUrl: null,
		titleSeparator: " — ",
		updatedAt: new Date("2026-12-26T10:00:00.000Z"),
	});
	assert.deepEqual(item, {
		id: "default",
		title: "ASATECHID",
		tagline: null,
		url: "https://securesystem.id",
		defaultOgImageUrl: null,
		titleSeparator: " — ",
		updatedAt: "2026-12-26T10:00:00.000Z",
	});
});
