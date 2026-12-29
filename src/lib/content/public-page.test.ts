import assert from "node:assert/strict";
import test from "node:test";

import type { PageRow } from "../db/repositories/pages.ts";
import { decodePageSlug, resolveCustomPageRow } from "./public-page.ts";

const NOW = new Date("2026-12-28T12:00:00.000Z");
const PAST = new Date("2026-12-27T12:00:00.000Z");
const FUTURE = new Date("2026-12-29T12:00:00.000Z");

function page(overrides: Partial<PageRow> = {}): PageRow {
	return {
		id: "page-1",
		title: "Tentang Kami",
		slug: "tentang-kami",
		body: [],
		isPublished: true,
		seoTitle: null,
		seoDescription: null,
		canonicalUrl: null,
		noindex: false,
		publishedAt: PAST,
		createdAt: PAST,
		updatedAt: PAST,
		...overrides,
	};
}

test("missing custom row is not found, hidden rows are hidden", () => {
	const missing = resolveCustomPageRow(null, NOW);
	assert.equal(missing.state, "not_found");

	const draft = resolveCustomPageRow(page({ isPublished: false }), NOW);
	assert.equal(draft.state, "hidden");

	const scheduled = resolveCustomPageRow(page({ publishedAt: FUTURE }), NOW);
	assert.equal(scheduled.state, "hidden");

	const visible = resolveCustomPageRow(page(), NOW);
	assert.equal(visible.state, "visible");
	if (visible.state === "visible") {
		assert.equal(visible.page.slug, "tentang-kami");
	}
});

test("page slug decoding rejects malformed values and path separators", () => {
	assert.equal(decodePageSlug("tentang-kami"), "tentang-kami");
	assert.equal(decodePageSlug("tentang%20kami"), "tentang kami");
	assert.equal(decodePageSlug("%E0%A4%A"), null);
	assert.equal(decodePageSlug("a%2Fb"), null);
	assert.equal(decodePageSlug("a%5Cb"), null);
	assert.equal(decodePageSlug("a%00b"), null);
	assert.equal(decodePageSlug(""), null);
	assert.equal(decodePageSlug(undefined), null);
});
