import assert from "node:assert/strict";
import test from "node:test";

import {
	isSafeHref,
	renderPortableTextHtml,
} from "./render-portable-text.ts";

function block(
	children: unknown[],
	extra: Record<string, unknown> = {},
): Record<string, unknown> {
	return {
		_type: "block",
		_key: "b1",
		style: "normal",
		children,
		...extra,
	};
}

test("renders paragraphs and headings with escaped text", () => {
	const html = renderPortableTextHtml([
		block([{ _type: "span", text: "<script>alert(1)</script>", marks: [] }], {
			textAlign: "center",
		}),
		block([{ _type: "span", text: "Subjudul", marks: [] }], { style: "h2" }),
		block([{ _type: "span", text: "Sub-subjudul", marks: [] }], { style: "h3" }),
		block([{ _type: "span", text: "Kutipan", marks: [] }], { style: "h1" }),
	]);

	assert.match(
		html,
		/^<p class="has-text-align-center">&lt;script&gt;alert\(1\)&lt;\/script&gt;<\/p>/,
	);
	assert.match(html, /<h2>Subjudul<\/h2>/);
	assert.match(html, /<h3>Sub-subjudul<\/h3>/);
	// h1 is deliberately downgraded to a paragraph to protect heading order.
	assert.match(html, /<p>Kutipan<\/p>/);
	assert.doesNotMatch(html, /<script>/);
});

test("renders safe marks and links, rejecting dangerous hrefs", () => {
	const html = renderPortableTextHtml([
		block(
			[
				{
					_type: "span",
					text: "tebal",
					marks: ["strong"],
				},
				{ _type: "span", text: " dan ", marks: [] },
				{
					_type: "span",
					text: "tautan",
					marks: ["link-1"],
				},
				{ _type: "span", text: " " },
				{
					_type: "span",
					text: "jahat",
					marks: ["link-2"],
				},
			],
			{
				markDefs: [
					{
						_key: "link-1",
						_type: "link",
						href: "https://example.com/a?b=1&c=2",
						blank: true,
					},
					{ _key: "link-2", _type: "link", href: "javascript:alert(1)" },
				],
			},
		),
	]);

	assert.match(html, /<strong>tebal<\/strong>/);
	assert.match(
		html,
		/<a href="https:\/\/example\.com\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">tautan<\/a>/,
	);
	assert.doesNotMatch(html, /javascript:/);
	assert.match(html, / jahat<\/p>/);
});

test("hash links stay in the same tab and unknown marks are ignored", () => {
	const html = renderPortableTextHtml([
		block(
			[
				{ _type: "span", text: "bagian", marks: ["ke-bagian", "unknown-mark"] },
				{ _type: "not-a-span", text: "abaikan" },
			],
			{
				markDefs: [
					{ _key: "ke-bagian", _type: "link", href: "#bagian", blank: true },
				],
			},
		),
	]);

	assert.match(html, /<a href="#bagian">bagian<\/a>/);
	assert.doesNotMatch(html, /target="_blank"/);
	assert.doesNotMatch(html, /abaikan/);
});

test("skips unknown blocks and malformed nodes safely", () => {
	const html = renderPortableTextHtml([
		null,
		"teks liar",
		{ _type: "image", url: "javascript:alert(1)" },
		{ _type: "block", children: "bukan-array" },
		block([{ _type: "span", text: "Aman", marks: [] }]),
	]);

	assert.equal(html, "<p>Aman</p>");
	assert.equal(renderPortableTextHtml("bukan-array"), "");
});

test("groups consecutive list items and handles nesting", () => {
	const html = renderPortableTextHtml([
		block([{ _type: "span", text: "Satu" }], { listItem: "bullet", level: 1 }),
		block([{ _type: "span", text: "Satu A" }], { listItem: "bullet", level: 2 }),
		block([{ _type: "span", text: "Dua" }], { listItem: "bullet", level: 1 }),
		block([{ _type: "span", text: "Nomor" }], { listItem: "number", level: 1 }),
		block([{ _type: "span", text: "Paragraf" }]),
	]);

	assert.match(
		html,
		/<ul><li>Satu<\/li><ul><li>Satu A<\/li><\/ul><li>Dua<\/li><\/ul>/,
	);
	assert.match(html, /<ol><li>Nomor<\/li><\/ol>/);
	assert.match(html, /<p>Paragraf<\/p>/);
});

test("isSafeHref allows only vetted schemes and site-relative paths", () => {
	assert.equal(isSafeHref("https://example.com"), true);
	assert.equal(isSafeHref("mailto:halo@example.com"), true);
	assert.equal(isSafeHref("tel:+628123"), true);
	assert.equal(isSafeHref("/produk"), true);
	assert.equal(isSafeHref("#bagian"), true);
	assert.equal(isSafeHref("//evil.example"), false);
	assert.equal(isSafeHref("javascript:alert(1)"), false);
	assert.equal(isSafeHref("data:text/html,hi"), false);
	assert.equal(isSafeHref("https://user:pass@example.com"), false);
});
