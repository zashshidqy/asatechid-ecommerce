import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as listRoute from "../../pages/api/admin/redirects/index.ts";
import * as itemRoute from "../../pages/api/admin/redirects/[id].ts";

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
	const url = new URL(options.url ?? "http://localhost/api/admin/redirects");
	return {
		locals: (options.locals ?? {}) as App.Locals,
		url,
		request: options.request ?? new Request(url),
		params: options.params ?? {},
	} as unknown as APIContext;
}

function jsonRequest(
	url: string,
	method: string,
	body: unknown,
	contentType = "application/json",
): Request {
	return new Request(url, {
		method,
		headers: { "content-type": contentType },
		body: JSON.stringify(body),
	});
}

const VALID_INPUT = {
	fromPath: "/produk-lama",
	toPath: "/products/baru",
	statusCode: 301,
	isActive: true,
};

async function withoutDatabaseUrl(run: () => Promise<void>): Promise<void> {
	const previous = process.env.DATABASE_URL;
	delete process.env.DATABASE_URL;
	try {
		await run();
	} finally {
		if (previous !== undefined) process.env.DATABASE_URL = previous;
	}
}

test("admin redirects list route enforces admin role, query, and database", async () => {
	const noAuth = await listRoute.GET(makeContext({}));
	assert.equal(noAuth.status, 403);

	const invalidQuery = await listRoute.GET(
		makeContext({
			locals: { authUser: ADMIN_USER },
			url: "http://localhost/api/admin/redirects?active=maybe",
		}),
	);
	assert.equal(invalidQuery.status, 400);

	await withoutDatabaseUrl(async () => {
		const response = await listRoute.GET(
			makeContext({ locals: { authUser: ADMIN_USER } }),
		);
		assert.equal(response.status, 503);
	});
});

test("admin redirects create route validates input before database access", async () => {
	const noAuth = await listRoute.POST(makeContext({}));
	assert.equal(noAuth.status, 403);

	const wrongType = await listRoute.POST(
		makeContext({
			locals: { authUser: ADMIN_USER },
			request: jsonRequest(
				"http://localhost/api/admin/redirects",
				"POST",
				VALID_INPUT,
				"text/plain",
			),
		}),
	);
	assert.equal(wrongType.status, 415);

	const invalid = await listRoute.POST(
		makeContext({
			locals: { authUser: ADMIN_USER },
			request: jsonRequest("http://localhost/api/admin/redirects", "POST", {
				fromPath: "/admin",
				toPath: "javascript:alert(1)",
				statusCode: 200,
				isActive: "yes",
			}),
		}),
	);
	assert.equal(invalid.status, 400);
	const invalidBody = (await invalid.json()) as {
		fields: Record<string, string>;
	};
	assert.deepEqual(Object.keys(invalidBody.fields).sort(), [
		"fromPath",
		"isActive",
		"statusCode",
		"toPath",
	]);

	const selfRedirect = await listRoute.POST(
		makeContext({
			locals: { authUser: ADMIN_USER },
			request: jsonRequest("http://localhost/api/admin/redirects", "POST", {
				...VALID_INPUT,
				toPath: "/produk-lama",
			}),
		}),
	);
	assert.equal(selfRedirect.status, 400);
	const selfBody = (await selfRedirect.json()) as {
		fields: Record<string, string>;
	};
	assert.equal(Boolean(selfBody.fields.toPath), true);
});

test("admin redirects create route returns 503 for valid input without database", async () => {
	await withoutDatabaseUrl(async () => {
		const response = await listRoute.POST(
			makeContext({
				locals: { authUser: ADMIN_USER },
				request: jsonRequest(
					"http://localhost/api/admin/redirects",
					"POST",
					VALID_INPUT,
				),
			}),
		);
		assert.equal(response.status, 503);
	});
});

test("admin redirects item route enforces auth, id, and methods", async () => {
	const itemUrl = `http://localhost/api/admin/redirects/${VALID_ID}`;

	for (const handler of [
		itemRoute.GET,
		itemRoute.PUT,
		itemRoute.DELETE,
	]) {
		const response = await handler(makeContext({ params: { id: VALID_ID } }));
		assert.equal(response.status, 403);
	}

	const invalidId = await itemRoute.GET(
		makeContext({
			locals: { authUser: ADMIN_USER },
			params: { id: "bad-id" },
		}),
	);
	assert.equal(invalidId.status, 400);

	await withoutDatabaseUrl(async () => {
		const localContext = (request?: Request) =>
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
				request,
			});

		const getResponse = await itemRoute.GET(localContext());
		assert.equal(getResponse.status, 503);

		const deleteResponse = await itemRoute.DELETE(localContext());
		assert.equal(deleteResponse.status, 503);

		const wrongType = await itemRoute.PUT(
			localContext(
				jsonRequest(itemUrl, "PUT", VALID_INPUT, "text/plain"),
			),
		);
		assert.equal(wrongType.status, 415);

		const invalidInput = await itemRoute.PUT(
			localContext(
				jsonRequest(itemUrl, "PUT", {
					...VALID_INPUT,
					statusCode: 404,
				}),
			),
		);
		assert.equal(invalidInput.status, 400);

		const selfRedirect = await itemRoute.PUT(
			localContext(
				jsonRequest(itemUrl, "PUT", {
					...VALID_INPUT,
					toPath: "/produk-lama/",
				}),
			),
		);
		assert.equal(selfRedirect.status, 400);

		const valid = await itemRoute.PUT(
			localContext(jsonRequest(itemUrl, "PUT", VALID_INPUT)),
		);
		assert.equal(valid.status, 503);
	});
});

test("admin redirects routes reject unsupported methods with Allow", async () => {
	const list = await listRoute.ALL(makeContext({}));
	assert.equal(list.status, 405);
	assert.equal(list.headers.get("allow"), "GET, POST");

	const item = await itemRoute.ALL(makeContext({}));
	assert.equal(item.status, 405);
	assert.equal(item.headers.get("allow"), "GET, PUT, DELETE");
});
