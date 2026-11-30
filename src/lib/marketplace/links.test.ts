import assert from "node:assert/strict";
import test from "node:test";

import { normalizeMarketplaceUrl } from "./links.ts";

test("accepts official Shopee and Tokopedia HTTPS URLs", () => {
	assert.equal(
		normalizeMarketplaceUrl("https://shopee.co.id/produk-i.1.2", "shopee"),
		"https://shopee.co.id/produk-i.1.2",
	);
	assert.equal(
		normalizeMarketplaceUrl("https://www.tokopedia.com/toko/produk", "tokopedia"),
		"https://www.tokopedia.com/toko/produk",
	);
});

test("rejects unsafe or mismatched marketplace URLs", () => {
	assert.equal(normalizeMarketplaceUrl("http://shopee.co.id/produk", "shopee"), null);
	assert.equal(normalizeMarketplaceUrl("https://shopee.co.id.evil.test/produk", "shopee"), null);
	assert.equal(normalizeMarketplaceUrl("https://tokopedia.com/produk", "shopee"), null);
	assert.equal(normalizeMarketplaceUrl("javascript:alert(1)", "tokopedia"), null);
	assert.equal(normalizeMarketplaceUrl("", "tokopedia"), null);
});
