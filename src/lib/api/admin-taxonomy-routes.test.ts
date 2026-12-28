import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as categoriesRoute from "../../pages/api/admin/categories/index.ts";
import * as categoryRoute from "../../pages/api/admin/categories/[id].ts";
import * as brandsRoute from "../../pages/api/admin/brands/index.ts";
import * as brandRoute from "../../pages/api/admin/brands/[id].ts";
import * as tagsRoute from "../../pages/api/admin/tags/index.ts";
import * as tagRoute from "../../pages/api/admin/tags/[id].ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";
const ADMIN_USER = {
	id: "user-1",
	email: "admin@example.test",
	role: "admin" as const,
	isActive: true,
};
const EDITOR_USER = { ...ADMIN_USER, role: "editor" as const };

function makeContext(options: {
	locals?: { authUser?: App.Locals["authUser"] };
	url?: string;
	request?: Request;
	params?: Record<string, string | undefined>;
}): APIContext {
	const url = new URL(options.url ?? "http://localhost/api/admin/categories");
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

test("taxonomy routes require an active admin account", async () => {
	const requests = [
		{
			url: "http://localhost/api/admin/categories",
			body: {
				kind: "product",
				name: "CCTV",
				slug: "cctv",
				isPublished: true,
			},
			list: categoriesRoute,
			item: categoryRoute,
		},
		{
			url: "http://localhost/api/admin/brands",
			body: { name: "Brand", slug: "brand", isPublished: false },
			list: brandsRoute,
			item: brandRoute,
		},
		{
			url: "http://localhost/api/admin/tags",
			body: { name: "Tips", slug: "tips" },
			list: tagsRoute,
			item: tagRoute,
		},
	];

	for (const locals of [
		{},
		{ authUser: EDITOR_USER },
		{ authUser: { ...ADMIN_USER, isActive: false } },
	]) {
		for (const entry of requests) {
			assert.equal(
				(await entry.list.GET(makeContext({ locals, url: entry.url }))).status,
				403,
			);
			assert.equal(
				(
					await entry.list.POST(
						makeContext({
							locals,
							url: entry.url,
							request: jsonRequest(entry.url, "POST", entry.body),
						}),
					)
				).status,
				403,
			);
			for (const handler of [entry.item.GET, entry.item.PUT, entry.item.DELETE]) {
				const response = await handler(
					makeContext({
						locals,
						url: `${entry.url}/${VALID_ID}`,
						params: { id: VALID_ID },
						request: jsonRequest(`${entry.url}/${VALID_ID}`, "PUT", entry.body),
					}),
				);
				assert.equal(response.status, 403);
			}
		}
	}
});

test("taxonomy list routes validate query and return 503 without a database", async () => {
	const locals = { authUser: ADMIN_USER };
	for (const [route, base] of [
		[categoriesRoute, "/api/admin/categories"],
		[brandsRoute, "/api/admin/brands"],
		[tagsRoute, "/api/admin/tags"],
	] as const) {
		for (const query of ["limit=0", "limit=101", "offset=-1"]) {
			const response = await route.GET(
				makeContext({
					locals,
					url: `http://localhost${base}?${query}`,
				}),
			);
			assert.equal(response.status, 400, `${base}?${query}`);
		}
	}

	const badCategoryKind = await categoriesRoute.GET(
		makeContext({
			locals,
			url: "http://localhost/api/admin/categories?kind=x",
		}),
	);
	assert.equal(badCategoryKind.status, 400);

	await withoutDatabaseUrl(async () => {
		for (const [route, base] of [
			[categoriesRoute, "/api/admin/categories"],
			[brandsRoute, "/api/admin/brands"],
			[tagsRoute, "/api/admin/tags"],
		] as const) {
			const response = await route.GET(
				makeContext({ locals, url: `http://localhost${base}` }),
			);
			assert.equal(response.status, 503, base);
			assert.equal(response.headers.get("cache-control"), "no-store");
			assert.equal(response.headers.get("x-content-type-options"), "nosniff");
		}
	});
});

test("taxonomy create routes validate body and reject non-JSON", async () => {
	const locals = { authUser: ADMIN_USER };
	const url = "http://localhost/api/admin/categories";

	const wrongType = await categoriesRoute.POST(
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

	const malformed = await categoriesRoute.POST(
		makeContext({
			locals,
			url,
			request: new Request(url, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: "{",
			}),
		}),
	);
	assert.equal(malformed.status, 400);

	for (const [route, base, invalid] of [
		[categoriesRoute, "/api/admin/categories", { kind: "product", slug: "x" }],
		[brandsRoute, "/api/admin/brands", { name: "B", slug: "b", website: "x" }],
		[tagsRoute, "/api/admin/tags", { name: "", slug: "" }],
	] as const) {
		const target = `http://localhost${base}`;
		const response = await route.POST(
			makeContext({
				locals,
				url: target,
				request: jsonRequest(target, "POST", invalid),
			}),
		);
		assert.equal(response.status, 400, base);
		const body = (await response.json()) as {
			ok: boolean;
			fields?: Record<string, string>;
		};
		assert.equal(body.ok, false);
		assert.ok(body.fields && Object.keys(body.fields).length > 0);
	}

	await withoutDatabaseUrl(async () => {
		const target = "http://localhost/api/admin/categories";
		const response = await categoriesRoute.POST(
			makeContext({
				locals,
				url: target,
				request: jsonRequest(target, "POST", {
					kind: "product",
					name: "CCTV",
					slug: "cctv",
					isPublished: true,
				}),
			}),
		);
		assert.equal(response.status, 503);
	});
});

test("taxonomy item routes reject malformed ids and allow well-formed ids past parsing", async () => {
	const locals = { authUser: ADMIN_USER };
	const url = "http://localhost/api/admin/tags/bad-id";
	const bad = await tagRoute.GET(
		makeContext({ locals, url, params: { id: "bad-id" } }),
	);
	assert.equal(bad.status, 400);

	await withoutDatabaseUrl(async () => {
		const target = `http://localhost/api/admin/tags/${VALID_ID}`;
		const response = await tagRoute.DELETE(
			makeContext({
				locals,
				url: target,
				params: { id: VALID_ID },
			}),
		);
		assert.equal(response.status, 503);
	});
});
