import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as listRoute from "../../pages/api/admin/posts/index.ts";
import * as itemRoute from "../../pages/api/admin/posts/[id].ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";
const ADMIN_USER = {
	id: "user-1",
	email: "admin@example.test",
	role: "admin" as const,
	isActive: true,
};
const EDITOR_USER = { ...ADMIN_USER, role: "editor" as const };

const VALID_INPUT = {
	title: "Panduan CCTV",
	slug: "panduan-cctv",
	excerpt: "Ringkasan",
	body: "Paragraf\n## Bagian\nIsi",
	authorId: null,
	authorRole: null,
	categoryId: null,
	featuredImageUrl: null,
	featuredImageAlt: null,
	seoTitle: null,
	seoDescription: null,
	canonicalUrl: null,
	noindex: false,
	status: "published",
	publishedAt: null,
	tagIds: [],
	relatedPostIds: [],
};

function makeContext(options: {
	locals?: { authUser?: App.Locals["authUser"] };
	url?: string;
	request?: Request;
	params?: Record<string, string | undefined>;
}): APIContext {
	const url = new URL(options.url ?? "http://localhost/api/admin/posts");
	return {
		locals: (options.locals ?? {}) as App.Locals,
		url,
		request: options.request ?? new Request(url),
		params: options.params ?? {},
	} as unknown as APIContext;
}

function jsonRequest(url: string, method: string, body: unknown): Request {
	return new Request(url, {
		method,
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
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

test("admin post routes require an active admin account", async () => {
	for (const locals of [
		{},
		{ authUser: EDITOR_USER },
		{ authUser: { ...ADMIN_USER, isActive: false } },
	]) {
		const url = "http://localhost/api/admin/posts";
		assert.equal((await listRoute.GET(makeContext({ locals, url }))).status, 403);
		assert.equal(
			(
				await listRoute.POST(
					makeContext({
						locals,
						url,
						request: jsonRequest(url, "POST", VALID_INPUT),
					}),
				)
			).status,
			403,
		);
		for (const handler of [itemRoute.GET, itemRoute.PUT, itemRoute.DELETE]) {
			const response = await handler(
				makeContext({
					locals,
					url: `${url}/${VALID_ID}`,
					params: { id: VALID_ID },
					request: jsonRequest(`${url}/${VALID_ID}`, "PUT", VALID_INPUT),
				}),
			);
			assert.equal(response.status, 403);
		}
	}
});

test("admin posts list validates query and returns 503 without a database", async () => {
	const locals = { authUser: ADMIN_USER };
	for (const query of ["status=deleted", "limit=0", "limit=51", "offset=-1"]) {
		const response = await listRoute.GET(
			makeContext({
				locals,
				url: `http://localhost/api/admin/posts?${query}`,
			}),
		);
		assert.equal(response.status, 400, query);
	}

	await withoutDatabaseUrl(async () => {
		const response = await listRoute.GET(
			makeContext({
				locals,
				url: "http://localhost/api/admin/posts?status=published",
			}),
		);
		assert.equal(response.status, 503);
		assert.equal(response.headers.get("cache-control"), "no-store");
		assert.equal(response.headers.get("x-content-type-options"), "nosniff");
	});
});

test("admin posts create validates content type, fields, and missing database", async () => {
	const locals = { authUser: ADMIN_USER };
	const url = "http://localhost/api/admin/posts";

	const wrongType = await listRoute.POST(
		makeContext({
			locals,
			url,
			request: new Request(url, {
				method: "POST",
				headers: { "content-type": "text/plain" },
				body: "{}",
			}),
		}),
	);
	assert.equal(wrongType.status, 415);

	const invalid = await listRoute.POST(
		makeContext({
			locals,
			url,
			request: jsonRequest(url, "POST", { title: "", slug: "Bad", status: "x" }),
		}),
	);
	assert.equal(invalid.status, 400);
	const body = (await invalid.json()) as {
		ok: boolean;
		fields?: Record<string, string>;
	};
	assert.equal(body.ok, false);
	assert.ok(body.fields?.title);
	assert.ok(body.fields?.slug);
	assert.ok(body.fields?.status);

	await withoutDatabaseUrl(async () => {
		const response = await listRoute.POST(
			makeContext({
				locals,
				url,
				request: jsonRequest(url, "POST", VALID_INPUT),
			}),
		);
		assert.equal(response.status, 503);
	});
});

test("admin post item routes reject malformed ids and handle missing db", async () => {
	const locals = { authUser: ADMIN_USER };
	const badUrl = "http://localhost/api/admin/posts/bad-id";
	const bad = await itemRoute.GET(
		makeContext({ locals, url: badUrl, params: { id: "bad-id" } }),
	);
	assert.equal(bad.status, 400);

	await withoutDatabaseUrl(async () => {
		const url = `http://localhost/api/admin/posts/${VALID_ID}`;
		for (const handler of [itemRoute.GET, itemRoute.PUT, itemRoute.DELETE]) {
			const response = await handler(
				makeContext({
					locals,
					url,
					params: { id: VALID_ID },
					request: jsonRequest(url, "PUT", VALID_INPUT),
				}),
			);
			assert.equal(response.status, 503);
		}
	});
});
