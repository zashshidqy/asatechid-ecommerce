import assert from "node:assert/strict";
import test from "node:test";
import { availabilityLabel } from "../../utils/product.ts";

test("availabilityLabel normalizes case, whitespace, and common aliases", () => {
	assert.equal(availabilityLabel("tersedia"), "Tersedia");
	assert.equal(availabilityLabel("  READY "), "Tersedia");
	assert.equal(availabilityLabel("in  stock"), "Tersedia");
	assert.equal(availabilityLabel("Tidak Tersedia"), "Tidak tersedia");
	assert.equal(availabilityLabel("out of stock"), "Tidak tersedia");
	assert.equal(availabilityLabel("preorder"), "Pre-order");
	assert.equal(availabilityLabel("pre order"), "Pre-order");
	assert.equal(availabilityLabel(""), null);
	assert.equal(availabilityLabel("mungkin"), null);
});
