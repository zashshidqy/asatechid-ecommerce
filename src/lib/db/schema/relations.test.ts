import assert from "node:assert/strict";
import test from "node:test";
import { drizzle } from "drizzle-orm/pg-proxy";
import * as schema from "./index.ts";

function createQueryOnlyDb() {
	const calls: string[] = [];
	const db = drizzle(
		async (sql) => {
			calls.push(sql);
			return { rows: [] };
		},
		{ schema },
	);
	return { db, calls };
}

test("relational product detail query with related rows builds a valid query", async () => {
	const { db, calls } = createQueryOnlyDb();
	const result = await db.query.products.findFirst({
		with: {
			category: true,
			brand: true,
			images: true,
			related: true,
		},
	});
	assert.equal(result, undefined);
	assert.equal(calls.length, 1);
	assert.match(calls[0], /product_related/);
});

test("relational post detail query with related rows builds a valid query", async () => {
	const { db, calls } = createQueryOnlyDb();
	const result = await db.query.posts.findFirst({
		with: {
			category: true,
			author: true,
			tags: { with: { tag: true } },
			related: true,
		},
	});
	assert.equal(result, undefined);
	assert.equal(calls.length, 1);
	assert.match(calls[0], /post_related/);
});
