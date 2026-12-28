import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as listRoute from "../../pages/api/admin/pages/index.ts";
import * as itemRoute from "../../pages/api/admin/pages/[id].ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";
const ADMIN_USER = {
	id: "user-1",
	email: "admin@example.test",
	role: "admin" as const,
	isActive: true,
};
const EDITOR_USER = {
	...ADMIN_USER,
	role: "editor" as const,
};
type RouteLocals = { authUser?: App.Locals["authUser"] };

const VALID_INPUT = {
	title: "Tentang Kami",
	slug: "tentang-kami",
	isPublished: true,
	noindex: false,
	seoTitle: "Profil ASATECHID",
	seoDescription: "Deskripsi halaman",
	canonicalUrl: "https://securesystem.id/tentang",
	body: "Halo ASATECHID\n## Layanan\nIsi layanan",
};

function makeContext(options: {
	locals?: RouteLocals;
	url?: string;
	request?: Request;
	params?: Record<string, string | undefined>;
}): APIContext {
	const url = new URL(options.url ?? "http://localhost/api/admin/pages");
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
		body: typeof body === "string" ? body : JSON.stringify(body),
	});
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

test("admin pages routes require an active admin account", async () => {
	for (const locals of [
		{},
		{ authUser: EDITOR_USER },
		{ authUser: { ...ADMIN_USER, isActive: false } },
	]) {
		const getList = await listRoute.GET(makeContext({ locals }));
		assert.equal(getList.status, 403);
		const postList = await listRoute.POST(
			makeContext({
				locals,
				request: jsonRequest(
					"http://localhost/api/admin/pages",
					"POST",
					VALID_INPUT,
				),
			}),
		);
		assert.equal(postList.status, 403);

		for (const handler of [
			itemRoute.GET,
			itemRoute.PUT,
			itemRoute.DELETE,
		]) {
			const response = await handler(
				makeContext({
					locals,
					params: { id: VALID_ID },
					request: jsonRequest(
						`http://localhost/api/admin/pages/${VALID_ID}`,
						"PUT",
						VALID_INPUT,
					),
				}),
			);
			assert.equal(response.status, 403);
		}
	}
});

test("admin pages list validates query and returns 503 without a database", async () => {
	const noAuth = await listRoute.GET(makeContext({}));
	assert.equal(noAuth.status, 403);

	for (const query of ["status=deleted", "limit=0", "limit=51", "offset=-1"]) {
		const response = await listRoute.GET(
			makeContext({
				locals: { authUser: ADMIN_USER },
				url: `http://localhost/api/admin/pages?${query}`,
			}),
		);
		assert.equal(response.status, 400, query);
	}

	await withoutDatabaseUrl(async () => {
		const response = await listRoute.GET(
			makeContext({
				locals: { authUser: ADMIN_USER },
				url: "http://localhost/api/admin/pages?status=published&limit=20",
			}),
		);
		assert.equal(response.status, 503);
		assert.equal(response.headers.get("cache-control"), "no-store");
		assert.equal(response.headers.get("x-content-type-options"), "nosniff");
		const body = (await response.json()) as { ok: boolean };
		assert.equal(body.ok, false);
	});
});

test("admin pages create validates content type, body, and fields", async () => {
	const locals = { authUser: ADMIN_USER };
	const createUrl = "http://localhost/api/admin/pages";

	const wrongType = await listRoute.POST(
		makeContext({
			locals,
			request: jsonRequest(createUrl, "POST", VALID_INPUT, "text/plain"),
		}),
	);
	assert.equal(wrongType.status, 415);

	const malformed = await listRoute.POST(
		makeContext({
			locals,
			request: jsonRequest(createUrl, "POST", "{"),
		}),
	);
	assert.equal(malformed.status, 400);

	const oversized = await listRoute.POST(
		makeContext({
			locals,
			request: jsonRequest(createUrl, "POST", {
				...VALID_INPUT,
				body: "x".repeat(33 * 1024),
			}),
		}),
	);
	assert.equal(oversized.status, 413);

	const invalid = await listRoute.POST(
		makeContext({
			locals,
			request: jsonRequest(createUrl, "POST", {
				title: "",
				slug: "admin",
				isPublished: "true",
				noindex: "false",
				canonicalUrl: "javascript:alert(1)",
				body: 42,
			}),
		}),
	);
	assert.equal(invalid.status, 400);
	const invalidBody = (await invalid.json()) as {
		ok: boolean;
		fields: Record<string, string>;
	};
	assert.equal(invalidBody.ok, false);
	for (const field of [
		"title",
		"slug",
		"isPublished",
		"noindex",
		"canonicalUrl",
		"body",
	]) {
		assert.equal(Boolean(invalidBody.fields[field]), true, field);
	}

	await withoutDatabaseUrl(async () => {
		const valid = await listRoute.POST(
			makeContext({
				locals,
				request: jsonRequest(createUrl, "POST", VALID_INPUT),
			}),
		);
		assert.equal(valid.status, 503);
	});
});

test("admin pages item route validates ids, methods, and payloads", async () => {
	const itemUrl = `http://localhost/api/admin/pages/${VALID_ID}`;

	for (const handler of [
		itemRoute.GET,
		itemRoute.PUT,
		itemRoute.DELETE,
	]) {
		const invalidId = await handler(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: "not-a-uuid" },
			}),
		);
		assert.equal(invalidId.status, 400);
	}

	await withoutDatabaseUrl(async () => {
		const getResponse = await itemRoute.GET(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
			}),
		);
		assert.equal(getResponse.status, 503);

		const deleteResponse = await itemRoute.DELETE(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
			}),
		);
		assert.equal(deleteResponse.status, 503);

		const wrongType = await itemRoute.PUT(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
				request: jsonRequest(itemUrl, "PUT", VALID_INPUT, "text/plain"),
			}),
		);
		assert.equal(wrongType.status, 415);

		const oversized = await itemRoute.PUT(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
				request: jsonRequest(itemUrl, "PUT", {
					...VALID_INPUT,
					body: "x".repeat(33 * 1024),
				}),
			}),
		);
		assert.equal(oversized.status, 413);

		const invalid = await itemRoute.PUT(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
				request: jsonRequest(itemUrl, "PUT", {
					...VALID_INPUT,
					slug: "products",
				}),
			}),
		);
		assert.equal(invalid.status, 400);

		const valid = await itemRoute.PUT(
			makeContext({
				locals: { authUser: ADMIN_USER },
				params: { id: VALID_ID },
				request: jsonRequest(itemUrl, "PUT", VALID_INPUT),
			}),
		);
		assert.equal(valid.status, 503);
	});
});

test("admin pages routes reject unsupported methods with Allow", async () => {
	const listResponse = await listRoute.ALL(makeContext({}));
	assert.equal(listResponse.status, 405);
	assert.equal(listResponse.headers.get("allow"), "GET, POST");

	const itemResponse = await itemRoute.ALL(makeContext({}));
	assert.equal(itemResponse.status, 405);
	assert.equal(itemResponse.headers.get("allow"), "GET, PUT, DELETE");
});
