import assert from "node:assert/strict";
import test from "node:test";

import { buildPublicPageSeo } from "./page-seo.ts";

const BASE_OPTIONS = {
	siteTitle: "ASATECHID Commerce",
	siteUrl: "https://securesystem.id",
	titleSeparator: " — ",
	path: "/tentang-kami",
};

test("custom page SEO uses explicit fields when present", () => {
	const seo = buildPublicPageSeo(
		{
			title: "Tentang Kami",
			seoTitle: "Profil ASATECHID",
			seoDescription: "Deskripsi profil.",
			canonicalUrl: "https://securesystem.id/tentang",
			noindex: false,
		},
		BASE_OPTIONS,
	);

	assert.equal(seo.title, "Profil ASATECHID — ASATECHID Commerce");
	assert.equal(seo.pageTitle, "Profil ASATECHID");
	assert.equal(seo.description, "Deskripsi profil.");
	assert.equal(seo.canonical, "https://securesystem.id/tentang");
	assert.equal(seo.robots, null);
});

test("custom page SEO falls back to the path canonical and omits canonical for noindex", () => {
	const fallback = buildPublicPageSeo(
		{
			title: "Tentang Kami",
			seoTitle: null,
			seoDescription: null,
			canonicalUrl: null,
			noindex: false,
		},
		BASE_OPTIONS,
	);
	assert.equal(fallback.title, "Tentang Kami — ASATECHID Commerce");
	assert.equal(fallback.canonical, "https://securesystem.id/tentang-kami");
	assert.equal(fallback.description, null);

	const noindex = buildPublicPageSeo(
		{
			title: "Tentang Kami",
			seoTitle: null,
			seoDescription: null,
			canonicalUrl: "https://securesystem.id/tentang",
			noindex: true,
		},
		BASE_OPTIONS,
	);
	assert.equal(noindex.robots, "noindex, nofollow");
	assert.equal(noindex.canonical, null);
});

test("unsafe or invalid canonical values are ignored", () => {
	for (const canonicalUrl of [
		"javascript:alert(1)",
		"https://user:pass@securesystem.id/tentang",
		"https://securesystem.id/tentang#frag",
		"bukan-url",
	]) {
		const seo = buildPublicPageSeo(
			{
				title: "Tentang Kami",
				seoTitle: null,
				seoDescription: null,
				canonicalUrl,
				noindex: false,
			},
			BASE_OPTIONS,
		);
		assert.equal(
			seo.canonical,
			"https://securesystem.id/tentang-kami",
			canonicalUrl,
		);
	}
});
