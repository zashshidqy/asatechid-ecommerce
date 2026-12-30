import assert from "node:assert/strict";
import test from "node:test";

import {
	buildRedirectLocation,
	normalizeRedirectLookupPath,
	resolvePublicRedirect,
	shouldResolvePublicRedirect,
} from "./public-redirects.ts";

const BASE_ROW = {
	fromPath: "/produk-lama",
	toPath: "/products",
	statusCode: 301 as const,
	isActive: true,
};

test("public redirect resolution only runs for GET/HEAD on eligible paths", () => {
	assert.equal(shouldResolvePublicRedirect("GET", "/produk-lama"), true);
	assert.equal(shouldResolvePublicRedirect("HEAD", "/produk-lama/"), true);
	assert.equal(shouldResolvePublicRedirect("POST", "/produk-lama"), false);
	assert.equal(shouldResolvePublicRedirect("GET", "/"), false);
	assert.equal(shouldResolvePublicRedirect("GET", "/_emdash"), false);
	assert.equal(shouldResolvePublicRedirect("GET", "/_emdash/legacy"), false);
	for (const path of [
		"/admin",
		"/admin/login",
		"/api/health",
		"/media/x.png",
		"/_astro/app.js",
		"/_emdash/admin",
	]) {
		assert.equal(shouldResolvePublicRedirect("GET", path), false, path);
	}
});

test("lookup paths normalize trailing slashes like the admin validator", () => {
	assert.equal(normalizeRedirectLookupPath("/produk-lama/"), "/produk-lama");
	assert.equal(normalizeRedirectLookupPath("/produk-lama///"), "/produk-lama");
	assert.equal(normalizeRedirectLookupPath("/"), "/");
});

test("active redirect matches and preserves query string and target fragment", () => {
	assert.deepEqual(
		resolvePublicRedirect(BASE_ROW, {
			pathname: "/produk-lama/",
			search: "?utm=abc&x=1",
		}),
		{
			status: 301,
			location: "/products?utm=abc&x=1",
			fromPath: "/produk-lama",
		},
	);

	assert.equal(
		buildRedirectLocation("/products#katalog", "?a=1"),
		"/products?a=1#katalog",
	);
	assert.equal(
		buildRedirectLocation("/products?sort=baru", "?a=1"),
		"/products?sort=baru&a=1",
	);
	assert.equal(
		buildRedirectLocation("https://example.com/baru?x=1#bagian", "?a=1"),
		"https://example.com/baru?x=1&a=1#bagian",
	);
});

test("inactive, mismatched, self-loop, unsafe, and unsupported redirects are ignored", () => {
	assert.equal(
		resolvePublicRedirect({ ...BASE_ROW, isActive: false }, { pathname: "/produk-lama", search: "" }),
		null,
	);
	assert.equal(
		resolvePublicRedirect(BASE_ROW, { pathname: "/lain", search: "" }),
		null,
	);
	assert.equal(
		resolvePublicRedirect({ ...BASE_ROW, statusCode: 200 }, { pathname: "/produk-lama", search: "" }),
		null,
	);
	assert.equal(
		resolvePublicRedirect({ ...BASE_ROW, toPath: "/produk-lama/" }, { pathname: "/produk-lama", search: "" }),
		null,
	);
	assert.equal(
		resolvePublicRedirect({ ...BASE_ROW, toPath: "javascript:alert(1)" }, { pathname: "/produk-lama", search: "" }),
		null,
	);
	assert.equal(buildRedirectLocation("/ok\r\nLocation: https://evil", ""), null);
	assert.equal(buildRedirectLocation("//evil.example/x", ""), null);
});

test("external redirect stays valid and extracts the incoming query", () => {
	assert.deepEqual(
		resolvePublicRedirect(
			{ ...BASE_ROW, toPath: "https://example.com/new", statusCode: 308 },
			{ pathname: "/produk-lama", search: "?ref=1" },
		),
		{
			status: 308,
			location: "https://example.com/new?ref=1",
			fromPath: "/produk-lama",
		},
	);
});
