import assert from "node:assert/strict";
import test from "node:test";

import { normalizeUserEmail } from "./users.ts";

test("normalizeUserEmail trims and lowercases admin emails", () => {
	assert.equal(normalizeUserEmail("  Admin@Example.COM "), "admin@example.com");
	assert.equal(normalizeUserEmail(""), "");
});
