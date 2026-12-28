import test from "node:test";
import assert from "node:assert/strict";
import { isUuid } from "./identifiers.ts";

test("isUuid accepts UUID and legacy imported safe ids", () => {
	assert.equal(isUuid("123e4567-e89b-12d3-a456-426614174000"), true);
	assert.equal(isUuid("emdash-hero-slide-001"), true);
	assert.equal(isUuid("short-id"), false);
	assert.equal(isUuid("../../etc/passwd"), false);
	assert.equal(isUuid("id with spaces"), false);
});
