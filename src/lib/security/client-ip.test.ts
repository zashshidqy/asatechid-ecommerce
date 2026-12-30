import assert from "node:assert/strict";
import test from "node:test";

import { resolveClientIp, shouldTrustProxy } from "./client-ip.ts";

test("shouldTrustProxy only enables on explicit truthy values", () => {
	assert.equal(shouldTrustProxy({}), false);
	assert.equal(shouldTrustProxy({ TRUST_PROXY: "false" }), false);
	assert.equal(shouldTrustProxy({ TRUST_PROXY: "0" }), false);
	for (const value of ["1", "true", "TRUE", "yes", "on"]) {
		assert.equal(shouldTrustProxy({ TRUST_PROXY: value }), true, value);
	}
});

test("resolveClientIp ignores forwarded headers unless proxy trust is enabled", () => {
	const headers = new Headers({
		"x-forwarded-for": "203.0.113.10",
		"x-real-ip": "203.0.113.11",
	});
	assert.equal(
		resolveClientIp({
			clientAddress: "127.0.0.1",
			headers,
			trustProxy: false,
		}),
		"127.0.0.1",
	);
});

test("resolveClientIp uses the right-most forwarded address behind a trusted proxy", () => {
	const headers = new Headers({
		"x-forwarded-for": "198.51.100.7, 203.0.113.10",
	});
	assert.equal(
		resolveClientIp({
			clientAddress: "127.0.0.1",
			headers,
			trustProxy: true,
		}),
		"203.0.113.10",
	);
});

test("resolveClientIp ignores a spoofed left-most X-Forwarded-For entry behind a trusted proxy", () => {
	const headers = new Headers({
		"x-forwarded-for": "198.51.100.7, 203.0.113.10, 192.0.2.44",
	});
	assert.equal(
		resolveClientIp({
			clientAddress: "127.0.0.1",
			headers,
			trustProxy: true,
		}),
		"192.0.2.44",
	);
});

test("resolveClientIp ignores all forwarded headers when proxy trust is disabled", () => {
	const headers = new Headers({
		"x-forwarded-for": "203.0.113.10, 198.51.100.7",
		"x-real-ip": "203.0.113.11",
	});
	assert.equal(
		resolveClientIp({
			clientAddress: "203.0.113.99",
			headers,
			trustProxy: false,
		}),
		"203.0.113.99",
	);
});

test("resolveClientIp falls back safely and normalizes common formats", () => {
	assert.equal(
		resolveClientIp({
			clientAddress: "[2001:db8::1]:443",
			headers: new Headers(),
			trustProxy: true,
		}),
		"2001:db8::1",
	);
	assert.equal(
		resolveClientIp({
			clientAddress: "127.0.0.1",
			headers: new Headers({ "x-forwarded-for": " , " }),
			trustProxy: true,
		}),
		"127.0.0.1",
	);
	assert.equal(
		resolveClientIp({
			clientAddress: "   ",
			headers: new Headers({ "x-forwarded-for": "bad ip, 203.0.113.5" }),
			trustProxy: true,
		}),
		"203.0.113.5",
	);
	assert.equal(
		resolveClientIp({
			clientAddress: undefined,
			headers: new Headers(),
			trustProxy: false,
		}),
		"unknown",
	);
});
