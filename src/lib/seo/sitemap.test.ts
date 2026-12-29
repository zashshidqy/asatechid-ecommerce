import assert from "node:assert/strict";
import test from "node:test";

import {
	buildRobotsTxt,
	buildSitemapXml,
	escapeXml,
	isReservedPageSlug,
} from "./sitemap.ts";

test("buildSitemapXml escapes, dedupes, validates URLs, and includes lastmod", () => {
	const xml = buildSitemapXml([
		{ loc: "https://example.test/a?x=1&y=2", lastmod: "2026-12-29T10:00:00.000Z" },
		{ loc: "https://example.test/a?x=1&y=2" },
		{ loc: "javascript:alert(1)" },
		{ loc: "https://user:pass@example.test/private" },
		{ loc: "https://example.test/b", lastmod: "bukan-tanggal" },
	]);
	assert.match(xml, /<loc>https:\/\/example\.test\/a\?x=1&amp;y=2<\/loc>/);
	assert.match(xml, /<lastmod>2026-12-29T10:00:00\.000Z<\/lastmod>/);
	assert.equal((xml.match(/<url>/g) || []).length, 2);
	assert.doesNotMatch(xml, /javascript:/);
	assert.doesNotMatch(xml, /bukan-tanggal/);
});

test("escapeXml handles XML metacharacters", () => {
	assert.equal(escapeXml(`<>&"'`), "&lt;&gt;&amp;&quot;&apos;");
});

test("buildRobotsTxt allows public pages and disallows private surfaces", () => {
	const body = buildRobotsTxt({
		origin: "https://example.test",
		sitemapUrl: "https://example.test/sitemap.xml",
	});
	assert.match(body, /Allow: \//);
	assert.match(body, /Disallow: \/admin/);
	assert.match(body, /Disallow: \/api\//);
	assert.match(body, /Disallow: \/_emdash\//);
	assert.match(body, /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
});

test("isReservedPageSlug protects fixed routes", () => {
	for (const slug of ["products", "posts", "contact", "search", "admin", "api", "media", "category", "tag"]) {
		assert.equal(isReservedPageSlug(slug), true, slug);
	}
	assert.equal(isReservedPageSlug("PRODUCTS"), true);
	assert.equal(isReservedPageSlug("about"), false);
	assert.equal(isReservedPageSlug("tentang-kami"), false);
});
