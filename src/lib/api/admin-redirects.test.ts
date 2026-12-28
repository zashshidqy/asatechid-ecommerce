import assert from "node:assert/strict";
import test from "node:test";

import { isUniqueViolation } from "../db/errors.ts";
import { isUuid } from "./identifiers.ts";
import {
	isSelfRedirect,
	parseRedirectInput,
	parseRedirectListQuery,
	serializeRedirect,
} from "./admin-redirects.ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";

test("parseRedirectInput normalizes internal paths and accepts supported status codes", () => {
	const result = parseRedirectInput({
		fromPath: "  /produk-lama/  ",
		toPath: "  /products/baru?ref=lama#detail  ",
		statusCode: 301,
		isActive: true,
	});
	assert.deepEqual(result, {
		ok: true,
		data: {
			fromPath: "/produk-lama",
			toPath: "/products/baru?ref=lama#detail",
			statusCode: 301,
			isActive: true,
		},
	});

	for (const statusCode of [301, 302, 307, 308]) {
		assert.equal(
			parseRedirectInput({
				fromPath: "/lama",
				toPath: "/baru",
				statusCode,
				isActive: false,
			}).ok,
			true,
		);
	}
});

test("parseRedirectInput accepts external http(s) destinations", () => {
	const external = parseRedirectInput({
		fromPath: "/toko",
		toPath: "https://shopee.co.id/contoh",
		statusCode: 302,
		isActive: true,
	});
	assert.equal(external.ok, true);
	if (external.ok) {
		assert.equal(external.data.toPath, "https://shopee.co.id/contoh");
	}

	const http = parseRedirectInput({
		fromPath: "/lokal",
		toPath: "http://localhost:4321/tujuan",
		statusCode: 307,
		isActive: true,
	});
	assert.equal(http.ok, true);
});

test("parseRedirectInput rejects unsafe or reserved fromPath values", () => {
	const invalidFromPaths = [
		"",
		"/",
		"no-slash",
		"//evil.example/path",
		"/path?query=1",
		"/path#hash",
		"/bad path",
		"/bad\\path",
		"/a//b",
		"/a/../b",
		"/a/%2e%2e/b",
		"/a%2fb",
		"/a%5cb",
		"/bad%ZZ",
		"/admin",
		"/admin/login",
		"/api/inquiry",
		"/media/file.jpg",
		"/_emdash/admin",
		`/${"a".repeat(300)}`,
	];
	for (const fromPath of invalidFromPaths) {
		const result = parseRedirectInput({
			fromPath,
			toPath: "/tujuan",
			statusCode: 301,
			isActive: true,
		});
		assert.equal(result.ok, false, `fromPath ${fromPath}`);
		if (!result.ok) {
			assert.equal(Boolean(result.errors.fromPath), true, `fromPath ${fromPath}`);
		}
	}
});

test("parseRedirectInput rejects unsafe destinations", () => {
	const invalidToPaths = [
		"",
		"relative/path",
		"//evil.example/path",
		"/bad\\path",
		"/bad path",
		"/a/../b",
		"/a/%2e%2e/b",
		"/a%2fb",
		"/bad%ZZ",
		"javascript:alert(1)",
		"data:text/html,hello",
		"https://user:pass@example.com/path",
		"ftp://example.com/file",
	];
	for (const toPath of invalidToPaths) {
		const result = parseRedirectInput({
			fromPath: "/lama",
			toPath,
			statusCode: 301,
			isActive: true,
		});
		assert.equal(result.ok, false, `toPath ${toPath}`);
		if (!result.ok) {
			assert.equal(Boolean(result.errors.toPath), true, `toPath ${toPath}`);
		}
	}
});

test("parseRedirectInput validates status code, active flag, and object body", () => {
	const invalid = parseRedirectInput({
		fromPath: "/lama",
		toPath: "/baru",
		statusCode: 200,
		isActive: "yes",
	});
	assert.equal(invalid.ok, false);
	if (!invalid.ok) {
		assert.deepEqual(Object.keys(invalid.errors).sort(), [
			"isActive",
			"statusCode",
		]);
	}

	for (const input of [null, [], "text", 42]) {
		assert.equal(parseRedirectInput(input).ok, false);
	}
});

test("parseRedirectListQuery handles active filter and pagination", () => {
	assert.deepEqual(parseRedirectListQuery(new URLSearchParams()), {
		ok: true,
		query: { limit: 20, offset: 0 },
	});
	assert.deepEqual(
		parseRedirectListQuery(
			new URLSearchParams({ active: "false", limit: "50", offset: "100" }),
		),
		{
			ok: true,
			query: { active: false, limit: 50, offset: 100 },
		},
	);
	const invalidQueries: Array<Record<string, string>> = [
		{ active: "1" },
		{ limit: "0" },
		{ limit: "51" },
		{ limit: "abc" },
		{ offset: "-1" },
		{ offset: "1.5" },
	];
	for (const params of invalidQueries) {
		assert.equal(
			parseRedirectListQuery(new URLSearchParams(params)).ok,
			false,
			JSON.stringify(params),
		);
	}
});

test("isSelfRedirect detects same-path loops only", () => {
	assert.equal(isSelfRedirect({ fromPath: "/lama", toPath: "/lama" }), true);
	assert.equal(isSelfRedirect({ fromPath: "/lama", toPath: "/lama/" }), true);
	assert.equal(isSelfRedirect({ fromPath: "/lama", toPath: "/lama?x=1" }), true);
	assert.equal(isSelfRedirect({ fromPath: "/lama", toPath: "/baru" }), false);
	assert.equal(isSelfRedirect({ fromPath: "/Lama", toPath: "/lama" }), false);
	assert.equal(
		isSelfRedirect({ fromPath: "/lama", toPath: "https://example.com/lama" }),
		false,
	);
});

test("serializeRedirect emits ISO createdAt and helper validators work", () => {
	const item = serializeRedirect({
		id: VALID_ID,
		fromPath: "/lama",
		toPath: "/baru",
		statusCode: 301,
		isActive: true,
		createdAt: new Date("2026-12-26T11:00:00.000Z"),
	});
	assert.deepEqual(item, {
		id: VALID_ID,
		fromPath: "/lama",
		toPath: "/baru",
		statusCode: 301,
		isActive: true,
		createdAt: "2026-12-26T11:00:00.000Z",
	});
	assert.equal(isUuid(VALID_ID), true);
	assert.equal(isUuid("not-a-uuid"), false);
	assert.equal(isUniqueViolation({ code: "23505" }), true);
	assert.equal(isUniqueViolation({ code: "23503" }), false);
	assert.equal(isUniqueViolation(null), false);
});
