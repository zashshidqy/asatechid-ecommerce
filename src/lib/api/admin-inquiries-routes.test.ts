import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as listRoute from "../../pages/api/admin/inquiries/index.ts";
import * as itemRoute from "../../pages/api/admin/inquiries/[id].ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";
const ADMIN_USER = {
	id: "user-1",
	email: "admin@example.test",
	role: "admin" as const,
	isActive: true,
};

type RouteLocals = { authUser?: App.Locals["authUser"] };

function makeContext(options: {
	locals?: RouteLocals;
	url?: string;
	request?: Request;
	params?: Record<string, string | undefined>;
}): APIContext {
	const url = new URL(options.url ?? "http://localhost/api/admin/inquiries");
	return {
		locals: (options.locals ?? {}) as App.Locals,
		url,
		request: options.request ?? new Request(url),
		params: options.params ?? {},
	} as unknown as APIContext;
}

async function withoutDatabaseUrl(run: () => Promise<void>): Promise<void> {
	const previous = process.env.DATABASE_URL;
	delete process.env.DATABASE_URL;
	try {
		await run();
	} finally {
		if (previous !== undefined) process.env.DATABASE_URL = previous;
	}
}

test("admin list route rejects missing or non-admin auth", async () => {
	for (const locals of [
		{},
		{
			authUser: { ...ADMIN_USER, role: "editor" as const },
		},
		{
			authUser: { ...ADMIN_USER, isActive: false },
		},
	]) {
		const response = await listRoute.GET(makeContext({ locals }));
		assert.equal(response.status, 403);
	}
});

test("admin list route validates query before touching the database", async () => {
	const response = await listRoute.GET(
		makeContext({
			locals: { authUser: ADMIN_USER },
			url: "http://localhost/api/admin/inquiries?status=deleted",
		}),
	);
	assert.equal(response.status, 400);
	const body = (await response.json()) as { ok: boolean };
	assert.equal(body.ok, false);
});

test("admin list route returns 503 when the database is not configured", async () => {
	await withoutDatabaseUrl(async () => {
		const response = await listRoute.GET(
			makeContext({ locals: { authUser: ADMIN_USER } }),
		);
		assert.equal(response.status, 503);
		const body = (await response.json()) as { ok: boolean; error: string };
		assert.equal(body.ok, false);
		assert.match(body.error, /belum tersedia/i);
	});
});

test("admin list route rejects unsupported methods with Allow", async () => {
	const response = await listRoute.ALL(makeContext({}));
	assert.equal(response.status, 405);
	assert.equal(response.headers.get("allow"), "GET");
});

test("admin status route rejects missing auth and malformed ids", async () => {
	const unauthorized = await itemRoute.PATCH(makeContext({ params: { id: VALID_ID } }));
	assert.equal(unauthorized.status, 403);

	const invalidId = await itemRoute.PATCH(
		makeContext({
			locals: { authUser: ADMIN_USER },
			params: { id: "not-a-uuid" },
		}),
	);
	assert.equal(invalidId.status, 400);
});

test("admin status route validates content type and status value", async () => {
	const wrongType = await itemRoute.PATCH(
		makeContext({
			locals: { authUser: ADMIN_USER },
			params: { id: VALID_ID },
			request: new Request(`http://localhost/api/admin/inquiries/${VALID_ID}`, {
				method: "PATCH",
				headers: { "content-type": "text/plain" },
				body: JSON.stringify({ status: "contacted" }),
			}),
		}),
	);
	assert.equal(wrongType.status, 415);

	const invalidStatus = await itemRoute.PATCH(
		makeContext({
			locals: { authUser: ADMIN_USER },
			params: { id: VALID_ID },
			request: new Request(`http://localhost/api/admin/inquiries/${VALID_ID}`, {
				method: "PATCH",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ status: "archived" }),
			}),
		}),
	);
	assert.equal(invalidStatus.status, 400);
});

test("admin status route returns 503 when the database is not configured", async () => {
	await withoutDatabaseUrl(async () => {
		const response = await itemRoute.PATCH(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
				request: new Request(`http://localhost/api/admin/inquiries/${VALID_ID}`, {
					method: "PATCH",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ status: "contacted" }),
				}),
			}),
		);
		assert.equal(response.status, 503);
	});
});

test("admin status route rejects unsupported methods with Allow", async () => {
	const response = await itemRoute.ALL(makeContext({}));
	assert.equal(response.status, 405);
	assert.equal(response.headers.get("allow"), "PATCH");
});
