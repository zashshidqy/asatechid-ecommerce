import assert from "node:assert/strict";
import test from "node:test";

import {
	buildPage,
	escapeLikePattern,
	normalizePagination,
} from "./pagination.ts";

test("normalizePagination applies safe defaults and bounds", () => {
	assert.deepEqual(normalizePagination(), { limit: 20, offset: 0 });
	assert.deepEqual(normalizePagination({ limit: 500, offset: -3 }), {
		limit: 50,
		offset: 0,
	});
	assert.deepEqual(
		normalizePagination({ limit: 12, offset: 24 }, { limit: 10, maxLimit: 25 }),
		{ limit: 12, offset: 24 },
	);
	assert.deepEqual(
		normalizePagination({ limit: 999, offset: 10 }, { limit: 10, maxLimit: 25 }),
		{ limit: 25, offset: 10 },
	);
});

test("normalizePagination ignores invalid numbers and caps deep offsets", () => {
	assert.deepEqual(
		normalizePagination({ limit: Number.NaN, offset: Number.POSITIVE_INFINITY }),
		{ limit: 20, offset: 0 },
	);
	assert.deepEqual(normalizePagination({ limit: 0, offset: 0 }), {
		limit: 1,
		offset: 0,
	});
	assert.deepEqual(normalizePagination({ offset: 9_999_999 }), {
		limit: 20,
		offset: 100_000,
	});
	assert.deepEqual(normalizePagination({ offset: 120 }, { maxOffset: 100 }), {
		limit: 20,
		offset: 100,
	});
});

test("buildPage detects a next page from limit + 1 rows", () => {
	assert.deepEqual(buildPage([1, 2, 3], 2, 0), {
		items: [1, 2],
		nextOffset: 2,
	});
	assert.deepEqual(buildPage([1, 2], 2, 0), {
		items: [1, 2],
		nextOffset: null,
	});
});

test("escapeLikePattern neutralizes SQL LIKE wildcards", () => {
	assert.equal(escapeLikePattern("100%_off\\sale"), "100\\%\\_off\\\\sale");
});
