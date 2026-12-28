import assert from "node:assert/strict";
import test from "node:test";

import { createRateLimiter } from "./rate-limit.ts";

test("fixed-window limiter counts requests per key and resets after the window", () => {
	const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });

	assert.deepEqual(limiter.check("a", 1000), {
		allowed: true,
		remaining: 1,
		retryAfterSeconds: 0,
	});
	assert.deepEqual(limiter.check("a", 1100), {
		allowed: true,
		remaining: 0,
		retryAfterSeconds: 0,
	});
	assert.deepEqual(limiter.check("a", 1200), {
		allowed: false,
		remaining: 0,
		retryAfterSeconds: 1,
	});
	assert.deepEqual(limiter.check("b", 1200), {
		allowed: true,
		remaining: 1,
		retryAfterSeconds: 0,
	});
	assert.deepEqual(limiter.check("a", 2001), {
		allowed: true,
		remaining: 1,
		retryAfterSeconds: 0,
	});
});

test("fixed-window limiter bounds the number of tracked keys", () => {
	const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });

	assert.equal(limiter.check("a", 100).allowed, true);
	assert.equal(limiter.check("b", 100).allowed, true);
	// The oldest key is evicted so the map never grows unbounded.
	assert.equal(limiter.check("c", 100).allowed, true);
	assert.equal(limiter.check("a", 150).allowed, true);
});

test("normalizes an empty key without throwing", () => {
	const limiter = createRateLimiter({ limit: 1, windowMs: 1000 });
	assert.equal(limiter.check("", 100).allowed, true);
	assert.equal(limiter.check("", 100).allowed, false);
});
