import assert from "node:assert/strict";
import test from "node:test";

import { jsonResponse, methodNotAllowed } from "./json.ts";

test("jsonResponse sets no-store, nosniff, and JSON content type", async () => {
	const response = jsonResponse({ ok: true });
	assert.equal(response.status, 200);
	assert.equal(
		response.headers.get("content-type"),
		"application/json; charset=utf-8",
	);
	assert.equal(response.headers.get("cache-control"), "no-store");
	assert.equal(response.headers.get("x-content-type-options"), "nosniff");
	assert.deepEqual(await response.json(), { ok: true });
});

test("methodNotAllowed returns 405 with an Allow header", async () => {
	const response = methodNotAllowed("POST");
	assert.equal(response.status, 405);
	assert.equal(response.headers.get("allow"), "POST");
	assert.equal(response.headers.get("cache-control"), "no-store");
});
