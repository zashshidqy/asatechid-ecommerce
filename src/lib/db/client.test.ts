import assert from "node:assert/strict";
import test from "node:test";

import { closeDb, getPool, isDatabaseConfigured } from "./client.ts";

test("pool has bounded connection settings and an idle error listener", async () => {
	const previousUrl = process.env.DATABASE_URL;
	const previousMax = process.env.DATABASE_POOL_MAX;
	process.env.DATABASE_URL =
		"postgresql://audit:audit@127.0.0.1:1/audit_never_connected";
	process.env.DATABASE_POOL_MAX = "99";

	try {
		assert.equal(isDatabaseConfigured(), true);
		const pool = getPool();
		assert.equal(pool.options.max, 5);
		assert.equal(pool.options.connectionTimeoutMillis, 5000);
		assert.equal(pool.listenerCount("error"), 1);
	} finally {
		await closeDb().catch(() => undefined);
		if (previousUrl === undefined) delete process.env.DATABASE_URL;
		else process.env.DATABASE_URL = previousUrl;
		if (previousMax === undefined) delete process.env.DATABASE_POOL_MAX;
		else process.env.DATABASE_POOL_MAX = previousMax;
	}
});

test("database is not configured when DATABASE_URL is missing or blank", async () => {
	const previousUrl = process.env.DATABASE_URL;
	delete process.env.DATABASE_URL;
	try {
		assert.equal(isDatabaseConfigured(), false);
		process.env.DATABASE_URL = "   ";
		assert.equal(isDatabaseConfigured(), false);
		assert.throws(() => getPool(), /DATABASE_URL is not configured/);
	} finally {
		await closeDb().catch(() => undefined);
		if (previousUrl === undefined) delete process.env.DATABASE_URL;
		else process.env.DATABASE_URL = previousUrl;
	}
});
