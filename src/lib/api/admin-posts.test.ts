import assert from "node:assert/strict";
import test from "node:test";

import {
	POST_MAX_RELATED,
	POST_MAX_TAGS,
	describePostBody,
	parsePostInput,
	parsePostListQuery,
	serializePostItem,
	serializePostSummary,
} from "./admin-posts.ts";

const NOW = new Date("2026-12-28T10:00:00.000Z");
const AUTHOR_ID = "11111111-1111-4111-8111-111111111111";
const CATEGORY_ID = "22222222-2222-4222-8222-222222222222";
const TAG_ID = "33333333-3333-4333-8333-333333333333";
const RELATED_ID = "44444444-4444-4444-8444-444444444444";

const VALID_INPUT = {
	title: "  Panduan CCTV  ",
	slug: "  panduan-cctv  ",
	excerpt: "  Ringkasan panduan  ",
	body: "Paragraf pembuka\n## Bagian\nIsi bagian",
	authorId: AUTHOR_ID,
	authorRole: "  Tim Redaksi  ",
	categoryId: CATEGORY_ID,
	featuredImageUrl: " /media/panduan.jpg ",
	featuredImageAlt: "  Ilustrasi CCTV  ",
	seoTitle: "  Judul SEO  ",
	seoDescription: "  Deskripsi SEO  ",
	canonicalUrl: "https://securesystem.id/posts/panduan-cctv",
	noindex: false,
	status: "published",
	publishedAt: "2026-12-30T08:00:00.000Z",
	tagIds: [TAG_ID, TAG_ID],
	relatedPostIds: [RELATED_ID],
};

test("parsePostInput validates and normalizes a complete post", () => {
	const result = parsePostInput(VALID_INPUT);
	assert.equal(result.ok, true);
	if (!result.ok) return;
	const data = result.data;
	assert.equal(data.title, "Panduan CCTV");
	assert.equal(data.slug, "panduan-cctv");
	assert.equal(data.excerpt, "Ringkasan panduan");
	assert.equal(data.authorRole, "Tim Redaksi");
	assert.equal(data.status, "published");
	assert.equal(data.featuredImageUrl, "/media/panduan.jpg");
	assert.equal(data.featuredImageAlt, "Ilustrasi CCTV");
	assert.equal(data.noindex, false);
	assert.equal(data.publishedAt?.toISOString(), "2026-12-30T08:00:00.000Z");
	assert.deepEqual(data.tagIds, [TAG_ID]);
	assert.deepEqual(data.relatedPostIds, [RELATED_ID]);
	assert.equal(data.body?.length, 3);
	assert.equal(data.body?.[1]?.style, "h2");
});

test("parsePostInput accepts draft without body and defaults optional fields", () => {
	const result = parsePostInput({
		title: "Draft",
		slug: "draft",
		status: "draft",
		noindex: true,
	});
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.data.authorId, null);
	assert.equal(result.data.categoryId, null);
	assert.equal(result.data.featuredImageUrl, null);
	assert.equal(result.data.body, undefined);
	assert.deepEqual(result.data.tagIds, []);
	assert.deepEqual(result.data.relatedPostIds, []);
	assert.equal(result.data.noindex, true);
	assert.equal(result.data.publishedAt, undefined);
});

test("parsePostInput rejects invalid fields", () => {
	const invalid = parsePostInput({
		title: "",
		slug: "Bad Slug",
		authorId: "not-a-uuid",
		categoryId: 42,
		featuredImageUrl: "javascript:alert(1)",
		canonicalUrl: "ftp://example.test",
		noindex: "yes",
		status: "deleted",
		publishedAt: "nope",
		body: 123,
		tagIds: ["bad-id"],
		relatedPostIds: "nope",
	});
	assert.equal(invalid.ok, false);
	if (invalid.ok) return;
	for (const field of [
		"title",
		"slug",
		"authorId",
		"categoryId",
		"featuredImageUrl",
		"canonicalUrl",
		"noindex",
		"status",
		"publishedAt",
		"body",
		"tagIds",
		"relatedPostIds",
	]) {
		assert.ok(invalid.errors[field], field);
	}

	const tooManyTags = parsePostInput({
		title: "Artikel",
		slug: "artikel",
		status: "draft",
		noindex: false,
		tagIds: Array.from({ length: POST_MAX_TAGS + 1 }, () => TAG_ID),
	});
	assert.equal(tooManyTags.ok, false);

	const tooManyRelated = parsePostInput({
		title: "Artikel",
		slug: "artikel",
		status: "draft",
		noindex: false,
		relatedPostIds: Array.from({ length: POST_MAX_RELATED + 1 }, () => RELATED_ID),
	});
	assert.equal(tooManyRelated.ok, false);

	assert.equal(parsePostInput(null).ok, false);
	assert.equal(parsePostInput([]).ok, false);
});

test("parsePostListQuery parses status, search, and pagination", () => {
	const parsed = parsePostListQuery(
		new URLSearchParams("status=archived&q=cctv&limit=10&offset=5"),
	);
	assert.equal(parsed.ok, true);
	if (parsed.ok) {
		assert.deepEqual(parsed.query, {
			status: "archived",
			search: "cctv",
			limit: 10,
			offset: 5,
		});
	}
	assert.equal(parsePostListQuery(new URLSearchParams("status=deleted")).ok, false);
	assert.equal(parsePostListQuery(new URLSearchParams("limit=51")).ok, false);
	assert.equal(parsePostListQuery(new URLSearchParams("offset=-1")).ok, false);
	assert.equal(
		parsePostListQuery(new URLSearchParams(`q=${"a".repeat(101)}`)).ok,
		false,
	);
});

test("describePostBody round-trips supported blocks and flags advanced ones", () => {
	assert.deepEqual(describePostBody(null), {
		editable: true,
		text: "",
		blockCount: 0,
	});
	const parsed = parsePostInput({ ...VALID_INPUT, body: "Halo\n## Judul" });
	assert.equal(parsed.ok, true);
	if (parsed.ok) {
		const analysis = describePostBody(parsed.data.body);
		assert.equal(analysis.editable, true);
		assert.equal(analysis.text, "Halo\n## Judul");
		assert.equal(analysis.blockCount, 2);
	}
	const advanced = describePostBody([{ _type: "image", url: "https://example.test/a.jpg" }]);
	assert.equal(advanced.editable, false);
	assert.equal(advanced.blockCount, 1);
});

test("post serializers expose summary and detail shapes", () => {
	const summaryRow = {
		id: "post-1",
		title: "Panduan",
		slug: "panduan",
		excerpt: null,
		status: "published" as const,
		publishedAt: NOW,
		categoryId: CATEGORY_ID,
		authorId: AUTHOR_ID,
		featuredImageUrl: "/media/a.jpg",
		updatedAt: NOW,
		category: { name: "Artikel" },
		author: { displayName: "Tim" },
	};
	const summary = serializePostSummary(summaryRow);
	assert.equal(summary.categoryName, "Artikel");
	assert.equal(summary.authorName, "Tim");
	assert.equal(summary.publishedAt, NOW.toISOString());

	const item = serializePostItem({
		...summaryRow,
		authorRole: "Redaksi",
		featuredImageAlt: "alt",
		seoTitle: null,
		seoDescription: null,
		canonicalUrl: null,
		noindex: false,
		body: [],
		createdAt: NOW,
		tags: [{ tag: { id: TAG_ID } }, { tag: null }],
		related: [{ relatedPostId: RELATED_ID }],
	});
	assert.equal(item.bodyEditable, true);
	assert.equal(item.bodyText, "");
	assert.deepEqual(item.tagIds, [TAG_ID]);
	assert.deepEqual(item.relatedPostIds, [RELATED_ID]);
});
