import assert from "node:assert/strict";
import test from "node:test";

import {
	allowedOriginsForRequest,
	checkSameOrigin,
	normalizeOrigin,
} from "./origin.ts";

function requestWith(
	url: string,
	headers: Record<string, string> = {},
): Request {
	return new Request(url, { headers });
}

test("normalizeOrigin accepts only absolute http(s) origins", () => {
	assert.equal(
		normalizeOrigin("https://securesystem.id/path?q=1"),
		"https://securesystem.id",
	);
	assert.equal(normalizeOrigin("http://localhost:4321/"), "http://localhost:4321");
	assert.equal(normalizeOrigin("null"), null);
	assert.equal(normalizeOrigin(""), null);
	assert.equal(normalizeOrigin("javascript:alert(1)"), null);
	assert.equal(normalizeOrigin("not a url"), null);
});

test("allowed origins include configured SITE_URL and request host", () => {
	const request = requestWith("http://internal.local/api/auth/login", {
		host: "securesystem.id",
		"x-forwarded-proto": "https",
	});
	const origins = allowedOriginsForRequest(request, new URL(request.url), {
		siteUrl: "https://securesystem.id",
	});
	assert.deepEqual(origins.sort(), ["https://securesystem.id"]);
});

test("allowed origins ignore configured SITE_URL when disabled", () => {
	const request = requestWith("http://localhost:4321/api/auth/login");
	const origins = allowedOriginsForRequest(request, new URL(request.url), {
		siteUrl: null,
	});
	assert.deepEqual(origins, ["http://localhost:4321"]);
});

test("checkSameOrigin accepts a matching Origin header", () => {
	const request = requestWith("https://securesystem.id/api/admin/inquiries", {
		origin: "https://securesystem.id",
	});
	const result = checkSameOrigin(request, new URL(request.url), {
		siteUrl: "https://securesystem.id",
	});
	assert.deepEqual(result, { ok: true });
});

test("checkSameOrigin accepts canonical SITE_URL behind a proxy host", () => {
	const request = requestWith("http://internal.local/api/auth/login", {
		host: "internal.local",
		origin: "https://securesystem.id",
	});
	const result = checkSameOrigin(request, new URL(request.url), {
		siteUrl: "https://securesystem.id",
	});
	assert.deepEqual(result, { ok: true });
});

test("checkSameOrigin rejects foreign and opaque origins", () => {
	const foreign = requestWith("https://securesystem.id/api/admin/inquiries", {
		origin: "https://evil.example",
	});
	assert.equal(
		checkSameOrigin(foreign, new URL(foreign.url), {
			siteUrl: "https://securesystem.id",
		}).ok,
		false,
	);

	const opaque = requestWith("https://securesystem.id/api/admin/inquiries", {
		origin: "null",
	});
	assert.equal(
		checkSameOrigin(opaque, new URL(opaque.url), {
			siteUrl: "https://securesystem.id",
		}).ok,
		false,
	);
});

test("checkSameOrigin rejects cross-site Fetch Metadata even with matching Origin", () => {
	const request = requestWith("https://securesystem.id/api/admin/inquiries", {
		origin: "https://securesystem.id",
		"sec-fetch-site": "cross-site",
	});
	const result = checkSameOrigin(request, new URL(request.url), {
		siteUrl: "https://securesystem.id",
	});
	assert.equal(result.ok, false);
});

test("checkSameOrigin requires Origin, same-origin Referer, or same-origin Fetch Metadata", () => {
	const bare = requestWith("https://securesystem.id/api/admin/inquiries");
	assert.equal(
		checkSameOrigin(bare, new URL(bare.url), {
			siteUrl: "https://securesystem.id",
		}).ok,
		false,
	);

	const sameOriginFetch = requestWith(
		"https://securesystem.id/api/admin/inquiries",
		{ "sec-fetch-site": "same-origin" },
	);
	assert.equal(
		checkSameOrigin(sameOriginFetch, new URL(sameOriginFetch.url), {
			siteUrl: "https://securesystem.id",
		}).ok,
		true,
	);

	const sameReferer = requestWith(
		"https://securesystem.id/api/admin/inquiries",
		{ referer: "https://securesystem.id/admin/inquiries" },
	);
	assert.equal(
		checkSameOrigin(sameReferer, new URL(sameReferer.url), {
			siteUrl: "https://securesystem.id",
		}).ok,
		true,
	);

	const foreignReferer = requestWith(
		"https://securesystem.id/api/admin/inquiries",
		{ referer: "https://evil.example/page" },
	);
	assert.equal(
		checkSameOrigin(foreignReferer, new URL(foreignReferer.url), {
			siteUrl: "https://securesystem.id",
		}).ok,
		false,
	);
});
