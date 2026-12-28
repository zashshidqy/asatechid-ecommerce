import test from "node:test";
import assert from "node:assert/strict";
import { postCardFromRow, productCardFromRow } from "../../utils/public-mappers.ts";

test("public mappers preserve custom slugs and safe image fields", () => {
	const product = productCardFromRow({
		id: "p1", slug: "kamera-ip", name: "Kamera IP", excerpt: null,
		price: 100000, currency: "IDR", availability: "Tersedia",
		images: [{ url: "/media/kamera.jpg", alt: "Kamera" }],
		category: { name: "CCTV", slug: "cctv" },
	});
	assert.equal(product.data.slug, "kamera-ip");
	assert.equal(product.data.featured_image?.url, "/media/kamera.jpg");

	const post = postCardFromRow({
		id: "a1", slug: "panduan", title: "Panduan", excerpt: null,
		body: [], publishedAt: null, category: null,
	});
	assert.equal(post.data.slug, "panduan");
});
