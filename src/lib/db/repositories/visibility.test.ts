import assert from "node:assert/strict";
import test from "node:test";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "../schema/index.ts";
import { posts, products } from "../schema/index.ts";
import {
	isPublishedBrand,
	isPublishedPage,
	isPublishedPost,
	isPublishedProduct,
	isVisibleAt,
	publicBrandSummary,
	publicCategorySummary,
	publishedPostCondition,
	publishedProductCondition,
} from "./visibility.ts";

const NOW = new Date("2026-12-26T12:00:00.000Z");
const PAST = new Date("2026-12-25T12:00:00.000Z");
const FUTURE = new Date("2026-12-27T12:00:00.000Z");

test("isVisibleAt hides scheduled dates and allows missing legacy dates", () => {
	assert.equal(isVisibleAt(null, NOW), true);
	assert.equal(isVisibleAt(undefined, NOW), true);
	assert.equal(isVisibleAt(PAST, NOW), true);
	assert.equal(isVisibleAt(NOW, NOW), true);
	assert.equal(isVisibleAt(FUTURE, NOW), false);
	assert.equal(isVisibleAt("not-a-date", NOW), false);
});

test("public visibility helpers require published state plus schedule", () => {
	assert.equal(isPublishedProduct({ isPublished: true, publishedAt: PAST }, NOW), true);
	assert.equal(isPublishedProduct({ isPublished: false, publishedAt: PAST }, NOW), false);
	assert.equal(isPublishedProduct({ isPublished: true, publishedAt: FUTURE }, NOW), false);

	assert.equal(isPublishedPost({ status: "published", publishedAt: PAST }, NOW), true);
	assert.equal(isPublishedPost({ status: "draft", publishedAt: PAST }, NOW), false);
	assert.equal(isPublishedPost({ status: "archived", publishedAt: PAST }, NOW), false);
	assert.equal(isPublishedPost({ status: "published", publishedAt: FUTURE }, NOW), false);

	assert.equal(isPublishedPage({ isPublished: true, publishedAt: null }, NOW), true);
	assert.equal(isPublishedPage({ isPublished: false, publishedAt: null }, NOW), false);

	assert.equal(isPublishedBrand({ isPublished: true, publishedAt: PAST }, NOW), true);
	assert.equal(isPublishedBrand({ isPublished: false, publishedAt: PAST }, NOW), false);
});

test("public relation summaries never leak unpublished category or brand flags", () => {
	assert.equal(
		publicCategorySummary({
			id: "cat-1",
			name: "Kategori",
			slug: "kategori",
			description: null,
			isPublished: false,
		}),
		null,
	);

	const category = publicCategorySummary({
		id: "cat-1",
		name: "Kategori",
		slug: "kategori",
		description: "Deskripsi",
		isPublished: true,
	});
	assert.deepEqual(category, {
		id: "cat-1",
		name: "Kategori",
		slug: "kategori",
		description: "Deskripsi",
	});
	assert.equal("isPublished" in category!, false);

	assert.equal(
		publicBrandSummary({
			id: "brand-1",
			name: "Merek",
			slug: "merek",
			description: null,
			logoUrl: null,
			logoAlt: null,
			website: null,
			isPublished: false,
		}),
		null,
	);

	const brand = publicBrandSummary({
		id: "brand-1",
		name: "Merek",
		slug: "merek",
		description: null,
		logoUrl: "/logo.png",
		logoAlt: "Logo merek",
		website: "https://example.com",
		isPublished: true,
	});
	assert.deepEqual(brand, {
		id: "brand-1",
		name: "Merek",
		slug: "merek",
		description: null,
		logoUrl: "/logo.png",
		logoAlt: "Logo merek",
		website: "https://example.com",
	});
	assert.equal("isPublished" in brand!, false);

	// A brand scheduled for the future must stay hidden even when the product
	// relation mapper receives it from a join.
	assert.equal(
		publicBrandSummary(
			{
				id: "brand-2",
				name: "Merek Terjadwal",
				slug: "merek-terjadwal",
				description: null,
				logoUrl: null,
				logoAlt: null,
				website: null,
				isPublished: true,
				publishedAt: FUTURE,
			},
			NOW,
		),
		null,
	);
});

test("SQL visibility conditions filter status and scheduled future rows", () => {
	const db = drizzle.mock({ schema });

	const productQuery = db
		.select()
		.from(products)
		.where(publishedProductCondition(NOW))
		.toSQL();
	assert.match(productQuery.sql, /"products"\."is_published" = \$1/);
	assert.match(productQuery.sql, /"products"\."published_at" is null or "products"\."published_at" <= \$2/);
	assert.deepEqual(productQuery.params, [true, NOW.toISOString()]);

	const postQuery = db
		.select()
		.from(posts)
		.where(publishedPostCondition(NOW))
		.toSQL();
	assert.match(postQuery.sql, /"posts"\."status" = \$1/);
	assert.match(postQuery.sql, /"posts"\."published_at" is null or "posts"\."published_at" <= \$2/);
	assert.deepEqual(postQuery.params, ["published", NOW.toISOString()]);
});
