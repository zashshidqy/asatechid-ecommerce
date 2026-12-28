import assert from "node:assert/strict";
import test from "node:test";

import {
	isJsonContentType,
	isMultipartFormData,
	readLimitedFormData,
	readLimitedJson,
} from "./request.ts";

function jsonRequest(body: string, headers: Record<string, string> = {}): Request {
	return new Request("https://example.test/api", {
		method: "POST",
		headers: { "content-type": "application/json", ...headers },
		body,
	});
}

test("isJsonContentType accepts JSON media type with optional parameters", () => {
	assert.equal(
		isJsonContentType(jsonRequest("{}", { "content-type": "application/json; charset=utf-8" })),
		true,
	);
	assert.equal(
		isJsonContentType(jsonRequest("{}", { "content-type": "text/plain" })),
		false,
	);
	assert.equal(isJsonContentType(new Request("https://example.test")), false);
});

test("readLimitedJson parses valid JSON objects", async () => {
	const result = await readLimitedJson(jsonRequest('{"name":"Budi"}'));
	assert.deepEqual(result, { ok: true, value: { name: "Budi" } });
});

test("readLimitedJson rejects wrong content type, oversized, and malformed bodies", async () => {
	assert.deepEqual(
		await readLimitedJson(jsonRequest('{"x":1}', { "content-type": "text/plain" })),
		{ ok: false, status: 415, message: "Content-Type harus application/json." },
	);

	const oversizedByHeader = await readLimitedJson(
		jsonRequest('{"x":1}', { "content-length": "999" }),
		10,
	);
	assert.equal(oversizedByHeader.ok, false);
	if (!oversizedByHeader.ok) assert.equal(oversizedByHeader.status, 413);

	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(new TextEncoder().encode('{"x":"'));
			controller.enqueue(new TextEncoder().encode("1234567890"));
			controller.enqueue(new TextEncoder().encode('"}'));
			controller.close();
		},
	});
	const streamedRequest = new Request("https://example.test/api", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: stream,
		duplex: "half",
	} as RequestInit & { duplex: "half" });
	const oversizedByStream = await readLimitedJson(streamedRequest, 10);
	assert.equal(oversizedByStream.ok, false);
	if (!oversizedByStream.ok) assert.equal(oversizedByStream.status, 413);

	assert.deepEqual(await readLimitedJson(jsonRequest("{not-json")), {
		ok: false,
		status: 400,
		message: "Body JSON tidak valid.",
	});
	assert.deepEqual(await readLimitedJson(jsonRequest("")), {
		ok: false,
		status: 400,
		message: "Body JSON wajib diisi.",
	});
});

test("readLimitedFormData parses multipart uploads and enforces type and size", async () => {
	const form = new FormData();
	form.append("file", new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }), "a.png");
	const request = new Request("https://example.test/upload", {
		method: "POST",
		body: form,
	});
	assert.equal(isMultipartFormData(request), true);

	const parsed = await readLimitedFormData(request, 64 * 1024);
	assert.equal(parsed.ok, true);
	if (parsed.ok) {
		const entry = parsed.formData.get("file");
		assert.ok(entry instanceof Blob);
		assert.equal((entry as File).name, "a.png");
		assert.deepEqual(Array.from(new Uint8Array(await entry.arrayBuffer())), [1, 2, 3]);
	}

	const wrongType = await readLimitedFormData(
		new Request("https://example.test/upload", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: "{}",
		}),
		1024,
	);
	assert.equal(wrongType.ok, false);
	if (!wrongType.ok) assert.equal(wrongType.status, 415);

	const tooLarge = await readLimitedFormData(
		new Request("https://example.test/upload", { method: "POST", body: form }),
		10,
	);
	assert.equal(tooLarge.ok, false);
	if (!tooLarge.ok) assert.equal(tooLarge.status, 413);
});
