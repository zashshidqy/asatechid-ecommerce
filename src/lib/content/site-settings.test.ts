import assert from "node:assert/strict";
import test from "node:test";

import {
	DEFAULT_SITE_TAGLINE,
	DEFAULT_SITE_TITLE,
	DEFAULT_TITLE_SEPARATOR,
	resolvePublicSiteSettings,
	resolveSocialImageUrl,
} from "./site-settings.ts";

test("custom site settings win over legacy values", () => {
	const resolved = resolvePublicSiteSettings({
		custom: {
			title: "ASATECHID",
			tagline: "Katalog resmi",
			url: "https://securesystem.id",
			defaultOgImageUrl: "/og.png",
			titleSeparator: " | ",
		},
		legacy: {
			title: "Legacy",
			tagline: "Legacy tagline",
			url: "https://legacy.example",
			seo: { titleSeparator: " — ", defaultOgImage: { url: "/legacy.png" } },
		},
	});

	assert.deepEqual(resolved, {
		title: "ASATECHID",
		tagline: "Katalog resmi",
		url: "https://securesystem.id",
		defaultOgImageUrl: "/og.png",
		titleSeparator: " | ",
		faviconUrl: null,
		source: "custom",
	});
});

test("empty custom optional fields fall back to defaults, not legacy", () => {
	const resolved = resolvePublicSiteSettings({
		custom: {
			title: "  ",
			tagline: null,
			url: " ",
			defaultOgImageUrl: null,
			titleSeparator: "  ",
		},
		legacy: { title: "Legacy", tagline: "Legacy tagline" },
	});

	assert.equal(resolved.title, DEFAULT_SITE_TITLE);
	assert.equal(resolved.tagline, DEFAULT_SITE_TAGLINE);
	assert.equal(resolved.url, null);
	assert.equal(resolved.defaultOgImageUrl, null);
	assert.equal(resolved.titleSeparator, DEFAULT_TITLE_SEPARATOR);
	assert.equal(resolved.source, "custom");
});

test("legacy EmDash settings are used when no custom row exists", () => {
	const resolved = resolvePublicSiteSettings({
		legacy: {
			title: "ASATECHID Commerce",
			tagline: "Tagline lama",
			url: "https://securesystem.id",
			favicon: { url: "/favicon.png" },
			seo: {
				titleSeparator: " — ",
				defaultOgImage: { url: "/og-lama.png" },
			},
		},
	});

	assert.equal(resolved.source, "legacy");
	assert.equal(resolved.title, "ASATECHID Commerce");
	assert.equal(resolved.tagline, "Tagline lama");
	assert.equal(resolved.defaultOgImageUrl, "/og-lama.png");
	assert.equal(resolved.titleSeparator, " — ");
	assert.equal(resolved.faviconUrl, "/favicon.png");
});

test("defaults are returned when neither source exists", () => {
	const resolved = resolvePublicSiteSettings({});
	assert.equal(resolved.source, "default");
	assert.equal(resolved.title, DEFAULT_SITE_TITLE);
	assert.equal(resolved.tagline, DEFAULT_SITE_TAGLINE);
	assert.equal(resolved.titleSeparator, DEFAULT_TITLE_SEPARATOR);
});

test("social image is absolutized and invalid values fall back to placeholder", () => {
	const origin = "https://securesystem.id";
	assert.equal(
		resolveSocialImageUrl("/uploads/og.png", origin),
		"https://securesystem.id/uploads/og.png",
	);
	assert.equal(
		resolveSocialImageUrl("https://cdn.example/og.png", origin),
		"https://cdn.example/og.png",
	);
	assert.equal(
		resolveSocialImageUrl(null, origin),
		"https://securesystem.id/og-default-demo.png",
	);
	assert.equal(
		resolveSocialImageUrl("javascript:alert(1)", origin),
		"https://securesystem.id/og-default-demo.png",
	);
	assert.equal(
		resolveSocialImageUrl("//evil.example/og.png", origin),
		"https://securesystem.id/og-default-demo.png",
	);
});
