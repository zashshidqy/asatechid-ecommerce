import assert from "node:assert/strict";
import test from "node:test";

import {
	buildBlogPostingJsonLd,
	buildWebSiteJsonLd,
	safeJsonLdSerialize,
} from "./structured-data.ts";

test("WebSite JSON-LD requires valid name and origin", () => {
	assert.equal(buildWebSiteJsonLd({ siteName: "", siteUrl: "https://example.com" }), null);
	assert.equal(buildWebSiteJsonLd({ siteName: "ASATECHID", siteUrl: "javascript:alert(1)" }), null);

	const jsonLd = buildWebSiteJsonLd({
		siteName: "ASATECHID",
		siteUrl: "https://securesystem.id/tentang",
	});
	assert.deepEqual(jsonLd, {
		"@context": "https://schema.org",
		"@type": "WebSite",
		name: "ASATECHID",
		url: "https://securesystem.id",
	});
});

test("BlogPosting JSON-LD omits invalid optional data and requires canonical URL", () => {
	assert.equal(
		buildBlogPostingJsonLd({
			headline: "Judul",
			url: null,
		}),
		null,
	);

	const jsonLd = buildBlogPostingJsonLd({
		headline: "Panduan",
		description: "  ",
		image: "javascript:alert(1)",
		url: "https://securesystem.id/posts/panduan",
		datePublished: "bukan-tanggal",
		dateModified: "2026-12-28T10:00:00.000Z",
		author: "Tim ASATECHID",
		publisher: "ASATECHID Commerce",
	});

	assert.equal(jsonLd?.description, undefined);
	assert.equal(jsonLd?.image, undefined);
	assert.equal(jsonLd?.datePublished, undefined);
	assert.equal(jsonLd?.dateModified, "2026-12-28T10:00:00.000Z");
	assert.deepEqual(jsonLd?.author, { "@type": "Person", name: "Tim ASATECHID" });
	assert.deepEqual(jsonLd?.mainEntityOfPage, {
		"@type": "WebPage",
		"@id": "https://securesystem.id/posts/panduan",
	});
});

test("safeJsonLdSerialize escapes script-breaking characters", () => {
	const serialized = safeJsonLdSerialize({
		headline: "</script><script>alert(1)</script>",
		line: "a\u2028b\u2029c",
	});
	assert.doesNotMatch(serialized, /<\/script>/i);
	assert.doesNotMatch(serialized, /</);
	assert.match(serialized, /\\u003c\/script\\u003e/);
	assert.match(serialized, /\\u2028/);
	assert.match(serialized, /\\u2029/);
});
