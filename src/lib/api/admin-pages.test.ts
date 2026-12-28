import assert from "node:assert/strict";
import test from "node:test";

import {
	PAGE_BODY_MAX_BLOCKS,
	PAGE_BODY_MAX_BLOCK_CHARS,
	PAGE_BODY_MAX_INPUT_CHARS,
	PAGE_SEO_TITLE_MAX_LENGTH,
	PAGE_SLUG_MAX_LENGTH,
	PAGE_TITLE_MAX_LENGTH,
	analyzePageBody,
	parsePageBodyText,
	parsePageInput,
	parsePageListQuery,
	serializePageItem,
	serializePageSummary,
} from "./admin-pages.ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";

test("parsePageBodyText converts minimal editor lines into Portable Text blocks", () => {
	const parsed = parsePageBodyText(
		"\r\nHalo ASATECHID\r\n\r\n## Layanan\r\n   ### Pemasangan   \r\n",
	);
	assert.equal(parsed.ok, true);
	if (!parsed.ok) return;

	assert.equal(parsed.blocks.length, 3);
	assert.deepEqual(
		parsed.blocks.map((block) => block.style),
		["normal", "h2", "h3"],
	);
	assert.deepEqual(
		parsed.blocks.map((block) => block.children[0]?.text),
		["Halo ASATECHID", "Layanan", "Pemasangan"],
	);
	const keys = new Set(parsed.blocks.map((block) => block._key));
	assert.equal(keys.size, 3);
	for (const block of parsed.blocks) {
		assert.equal(block._type, "block");
		assert.deepEqual(block.markDefs, []);
		assert.equal(block.children[0]?._type, "span");
		assert.deepEqual(block.children[0]?.marks, []);
		assert.match(block.children[0]?._key ?? "", new RegExp(`^${block._key}-s0$`));
	}

	const analysis = analyzePageBody(parsed.blocks);
	assert.deepEqual(analysis, {
		editable: true,
		text: "Halo ASATECHID\n## Layanan\n### Pemasangan",
		blockCount: 3,
	});

	const reparsed = parsePageBodyText(analysis.text ?? "");
	assert.equal(reparsed.ok, true);
	if (reparsed.ok) {
		assert.deepEqual(
			reparsed.blocks.map((block) => block.children[0]?.text),
			["Halo ASATECHID", "Layanan", "Pemasangan"],
		);
	}
});

test("parsePageBodyText accepts an empty body and rejects unsafe or excessive text", () => {
	assert.deepEqual(parsePageBodyText(""), { ok: true, blocks: [] });
	assert.deepEqual(parsePageBodyText(" \n\t\n "), { ok: true, blocks: [] });

	for (const text of ["\u0000", "Halo\u0007", "Halo\u001f"]) {
		assert.equal(parsePageBodyText(text).ok, false, JSON.stringify(text));
	}
	assert.equal(
		parsePageBodyText("a".repeat(PAGE_BODY_MAX_INPUT_CHARS + 1)).ok,
		false,
	);
	assert.equal(parsePageBodyText("## ").ok, false);
	assert.equal(parsePageBodyText("### ").ok, false);
	assert.equal(
		parsePageBodyText("a".repeat(PAGE_BODY_MAX_BLOCK_CHARS + 1)).ok,
		false,
	);
	const tooManyBlocks = Array.from(
		{ length: PAGE_BODY_MAX_BLOCKS + 1 },
		() => "baris",
	).join("\n");
	assert.equal(parsePageBodyText(tooManyBlocks).ok, false);
});

test("parsePageInput trims and validates page fields with canonical URL checks", () => {
	const valid = parsePageInput({
		title: "  Tentang Kami  ",
		slug: "  tentang-kami  ",
		isPublished: true,
		noindex: false,
		seoTitle: "  Profil ASATECHID  ",
		seoDescription: "  Deskripsi halaman  ",
		canonicalUrl: "  https://securesystem.id/tentang?ref=nav  ",
		body: "Halo\n## Layanan",
	});
	assert.equal(valid.ok, true);
	if (!valid.ok) return;
	assert.equal(valid.data.title, "Tentang Kami");
	assert.equal(valid.data.slug, "tentang-kami");
	assert.equal(valid.data.isPublished, true);
	assert.equal(valid.data.noindex, false);
	assert.equal(valid.data.seoTitle, "Profil ASATECHID");
	assert.equal(valid.data.seoDescription, "Deskripsi halaman");
	assert.equal(
		valid.data.canonicalUrl,
		"https://securesystem.id/tentang?ref=nav",
	);
	assert.equal(valid.data.body?.length, 2);

	const minimal = parsePageInput({
		title: "Kontak",
		slug: "kontak",
		isPublished: false,
		noindex: true,
	});
	assert.equal(minimal.ok, true);
	if (minimal.ok) {
		assert.equal(minimal.data.body, undefined);
		assert.equal(minimal.data.seoTitle, null);
		assert.equal(minimal.data.seoDescription, null);
		assert.equal(minimal.data.canonicalUrl, null);
	}

	for (const input of [null, [], "text", 42]) {
		assert.equal(parsePageInput(input).ok, false);
	}
});

test("parsePageInput rejects invalid or reserved fields", () => {
	const invalid = parsePageInput({
		title: "x",
		slug: "admin",
		isPublished: "yes",
		noindex: null,
		seoTitle: "s".repeat(PAGE_SEO_TITLE_MAX_LENGTH + 1),
		seoDescription: 42,
		canonicalUrl: "javascript:alert(1)",
		body: 123,
	});
	assert.equal(invalid.ok, false);
	if (!invalid.ok) {
		assert.deepEqual(Object.keys(invalid.errors).sort(), [
			"body",
			"canonicalUrl",
			"isPublished",
			"noindex",
			"seoDescription",
			"seoTitle",
			"slug",
		]);
	}

	const invalidSlugs = [
		"",
		"About",
		"tentang_kami",
		"-tentang",
		"tentang-",
		"tentang--kami",
		"tentang/kami",
		"a".repeat(PAGE_SLUG_MAX_LENGTH + 1),
		"api",
		"products",
		"posts",
		"category",
		"tag",
		"contact",
		"media",
		"404",
		"500",
		"index",
		"search",
	];
	for (const slug of invalidSlugs) {
		const result = parsePageInput({
			title: "Halaman",
			slug,
			isPublished: false,
			noindex: false,
		});
		assert.equal(result.ok, false, `slug ${slug}`);
		if (!result.ok) assert.equal(Boolean(result.errors.slug), true, `slug ${slug}`);
	}

	const invalidTitles = [
		"",
		"t".repeat(PAGE_TITLE_MAX_LENGTH + 1),
		"Judul\u0007",
	];
	for (const title of invalidTitles) {
		const result = parsePageInput({
			title,
			slug: "halaman",
			isPublished: false,
			noindex: false,
		});
		assert.equal(result.ok, false, `title ${JSON.stringify(title)}`);
		if (!result.ok) assert.equal(Boolean(result.errors.title), true);
	}

	const invalidCanonicalUrls = [
		"relative/path",
		"/hanya-path",
		"//evil.example/path",
		"ftp://example.com/file",
		"https://user:pass@example.com/path",
		"https://example.com/path#bagian",
		"https://example.com/bad path",
		"https://example.com/bad\\path",
		"not-a-url",
	];
	for (const canonicalUrl of invalidCanonicalUrls) {
		const result = parsePageInput({
			title: "Halaman",
			slug: "halaman",
			isPublished: false,
			noindex: false,
			canonicalUrl,
		});
		assert.equal(result.ok, false, canonicalUrl);
		if (!result.ok) {
			assert.equal(
				Boolean(result.errors.canonicalUrl),
				true,
				canonicalUrl,
			);
		}
	}
});

test("parsePageListQuery handles status filter and pagination", () => {
	assert.deepEqual(parsePageListQuery(new URLSearchParams()), {
		ok: true,
		query: { limit: 20, offset: 0 },
	});
	assert.deepEqual(
		parsePageListQuery(
			new URLSearchParams({ status: "published", limit: "50", offset: "100" }),
		),
		{
			ok: true,
			query: { published: true, limit: 50, offset: 100 },
		},
	);
	assert.deepEqual(
		parsePageListQuery(new URLSearchParams({ status: "draft" })),
		{
			ok: true,
			query: { published: false, limit: 20, offset: 0 },
		},
	);

	const invalidQueries: Array<Record<string, string>> = [
		{ status: "archived" },
		{ status: "all" },
		{ limit: "0" },
		{ limit: "51" },
		{ limit: "abc" },
		{ offset: "-1" },
		{ offset: "1.5" },
	];
	for (const params of invalidQueries) {
		assert.equal(
			parsePageListQuery(new URLSearchParams(params)).ok,
			false,
			JSON.stringify(params),
		);
	}
});

test("analyzePageBody only marks simple Portable Text as editable", () => {
	const seedBlock = {
		_type: "block",
		_key: "k0",
		style: "normal",
		children: [
			{
				_type: "span",
				_key: "k1",
				text: "Teks halaman",
			},
		],
	};
	assert.deepEqual(analyzePageBody([seedBlock]), {
		editable: true,
		text: "Teks halaman",
		blockCount: 1,
	});

	const unsupported = [
		{
			...seedBlock,
			children: [{ ...seedBlock.children[0], marks: ["strong"] }],
		},
		{
			...seedBlock,
			_key: "k2",
			listItem: "bullet",
		},
		{
			...seedBlock,
			_key: "k3",
			markDefs: [{ _key: "link1", _type: "link", href: "https://example.com" }],
		},
		{
			...seedBlock,
			_key: "k4",
			style: "normal",
			children: [{ _type: "span", text: "## Bukan heading", marks: [] }],
		},
		{
			...seedBlock,
			_key: "k5",
			style: "normal",
			children: [{ _type: "span", text: "###", marks: [] }],
		},
		{ _type: "image", _key: "img1", url: "/demo.png" },
	];
	for (const block of unsupported) {
		const result = analyzePageBody([block]);
		assert.equal(result.editable, false, JSON.stringify(block));
		assert.equal(result.text, null);
		assert.equal(result.blockCount, 1);
	}
	assert.deepEqual(analyzePageBody("not-an-array"), {
		editable: false,
		text: null,
		blockCount: 0,
	});
	const tooMany = Array.from({ length: PAGE_BODY_MAX_BLOCKS + 1 }, () =>
		seedBlock,
	);
	assert.equal(analyzePageBody(tooMany).editable, false);
});

test("page serializers emit ISO dates and body analysis metadata", () => {
	const summaryRow = {
		id: VALID_ID,
		title: "Tentang",
		slug: "tentang",
		isPublished: true,
		noindex: false,
		publishedAt: new Date("2026-12-26T10:00:00.000Z"),
		updatedAt: new Date("2026-12-26T11:00:00.000Z"),
	};
	assert.deepEqual(serializePageSummary(summaryRow), {
		id: VALID_ID,
		title: "Tentang",
		slug: "tentang",
		isPublished: true,
		noindex: false,
		publishedAt: "2026-12-26T10:00:00.000Z",
		updatedAt: "2026-12-26T11:00:00.000Z",
	});
	assert.equal(
		serializePageSummary({ ...summaryRow, publishedAt: null }).publishedAt,
		null,
	);

	const item = serializePageItem({
		...summaryRow,
		seoTitle: "SEO",
		seoDescription: "Deskripsi",
		canonicalUrl: "https://securesystem.id/tentang",
		body: [
			{
				_type: "block",
				_key: "b1",
				style: "normal",
				markDefs: [],
				children: [{ _type: "span", _key: "s1", text: "Halo", marks: [] }],
			},
		],
		createdAt: new Date("2026-12-25T09:00:00.000Z"),
	});
	assert.deepEqual(item, {
		id: VALID_ID,
		title: "Tentang",
		slug: "tentang",
		isPublished: true,
		noindex: false,
		publishedAt: "2026-12-26T10:00:00.000Z",
		updatedAt: "2026-12-26T11:00:00.000Z",
		seoTitle: "SEO",
		seoDescription: "Deskripsi",
		canonicalUrl: "https://securesystem.id/tentang",
		bodyText: "Halo",
		bodyEditable: true,
		bodyBlockCount: 1,
		createdAt: "2026-12-25T09:00:00.000Z",
	});

	const locked = serializePageItem({
		...summaryRow,
		seoTitle: null,
		seoDescription: null,
		canonicalUrl: null,
		body: [{ _type: "image", _key: "img1" }],
		createdAt: new Date("2026-12-25T09:00:00.000Z"),
	});
	assert.equal(locked.bodyText, null);
	assert.equal(locked.bodyEditable, false);
	assert.equal(locked.bodyBlockCount, 1);
});
