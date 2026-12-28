import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as heroList from "../../pages/api/admin/hero/index.ts";
import * as heroItem from "../../pages/api/admin/hero/[id].ts";
import * as cctvList from "../../pages/api/admin/cctv/index.ts";
import * as cctvItem from "../../pages/api/admin/cctv/[id].ts";

const VALID_ID = "8f14e45f-ceea-467a-9a1e-0c1a2b3c4d5e";
const ADMIN_USER = {
	id: "user-1",
	email: "admin@example.test",
	role: "admin" as const,
	isActive: true,
};
const EDITOR_USER = { ...ADMIN_USER, role: "editor" as const };

const HERO_INPUT = {
	headline: "Solusi CCTV",
	badge: null,
	subheadline: null,
	backgroundImageUrl: null,
	backgroundImageAlt: null,
	ctaText: null,
	ctaLink: null,
	displayOrder: 0,
	isActive: true,
	isPublished: true,
	publishedAt: null,
};
const CCTV_INPUT = {
	name: "Paket Hemat",
	description: "4 kamera",
	imageUrl: null,
	imageAlt: null,
	price: 100,
	items: ["4 kamera"],
	installationIncluded: true,
	displayOrder: 0,
	isPublished: true,
	publishedAt: null,
};

function makeContext(options: {
	locals?: { authUser?: App.Locals["authUser"] };
	url?: string;
	request?: Request;
	params?: Record<string, string | undefined>;
}): APIContext {
	const url = new URL(options.url ?? "http://localhost/api/admin/hero");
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

test("hero and cctv routes require an active admin account", async () => {
	for (const locals of [
		{},
		{ authUser: EDITOR_USER },
		{ authUser: { ...ADMIN_USER, isActive: false } },
	]) {
		for (const [listRoute, itemRoute, baseUrl, input] of [
			[heroList, heroItem, "http://localhost/api/admin/hero", HERO_INPUT],
			[cctvList, cctvItem, "http://localhost/api/admin/cctv", CCTV_INPUT],
		] as const) {
			assert.equal(
				(await listRoute.GET(makeContext({ locals, url: baseUrl }))).status,
				403,
			);
			assert.equal(
				(
					await listRoute.POST(
						makeContext({
							locals,
							url: baseUrl,
							request: jsonRequest(baseUrl, "POST", input),
						}),
					)
				).status,
				403,
			);
			for (const handler of [itemRoute.GET, itemRoute.PUT, itemRoute.DELETE]) {
				const response = await handler(
					makeContext({
						locals,
						url: `${baseUrl}/${VALID_ID}`,
						params: { id: VALID_ID },
						request: jsonRequest(`${baseUrl}/${VALID_ID}`, "PUT", input),
					}),
				);
				assert.equal(response.status, 403);
			}
		}
	}
});

test("showcase list routes validate query and handle missing database", async () => {
	const locals = { authUser: ADMIN_USER };
	for (const [listRoute, baseUrl] of [
		[heroList, "http://localhost/api/admin/hero"],
		[cctvList, "http://localhost/api/admin/cctv"],
	] as const) {
		const bad = await listRoute.GET(
			makeContext({ locals, url: `${baseUrl}?status=deleted` }),
		);
		assert.equal(bad.status, 400);

		await withoutDatabaseUrl(async () => {
			const response = await listRoute.GET(
				makeContext({ locals, url: `${baseUrl}?status=published` }),
			);
			assert.equal(response.status, 503);
			assert.equal(response.headers.get("cache-control"), "no-store");
		});
	}
});

test("showcase create routes validate body and handle missing database", async () => {
	const locals = { authUser: ADMIN_USER };
	for (const [listRoute, baseUrl, input, missingField] of [
		[heroList, "http://localhost/api/admin/hero", HERO_INPUT, "headline"],
		[cctvList, "http://localhost/api/admin/cctv", CCTV_INPUT, "name"],
	] as const) {
		const wrongType = await listRoute.POST(
			makeContext({
				locals,
				url: baseUrl,
				request: new Request(baseUrl, {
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
				url: baseUrl,
				request: jsonRequest(baseUrl, "POST", { [missingField]: "" }),
			}),
		);
		assert.equal(invalid.status, 400);
		const body = (await invalid.json()) as {
			ok: boolean;
			fields?: Record<string, string>;
		};
		assert.equal(body.ok, false);
		assert.ok(body.fields?.[missingField]);

		await withoutDatabaseUrl(async () => {
			const response = await listRoute.POST(
				makeContext({
					locals,
					url: baseUrl,
					request: jsonRequest(baseUrl, "POST", input),
				}),
			);
			assert.equal(response.status, 503);
		});
	}
});

test("showcase item routes reject malformed ids and handle missing database", async () => {
	const locals = { authUser: ADMIN_USER };
	for (const [itemRoute, baseUrl, input] of [
		[heroItem, "http://localhost/api/admin/hero", HERO_INPUT],
		[cctvItem, "http://localhost/api/admin/cctv", CCTV_INPUT],
	] as const) {
		const bad = await itemRoute.GET(
			makeContext({ locals, url: `${baseUrl}/bad-id`, params: { id: "bad-id" } }),
		);
		assert.equal(bad.status, 400);

		await withoutDatabaseUrl(async () => {
			const url = `${baseUrl}/${VALID_ID}`;
			for (const handler of [itemRoute.GET, itemRoute.PUT, itemRoute.DELETE]) {
				const response = await handler(
					makeContext({
						locals,
						url,
						params: { id: VALID_ID },
						request: jsonRequest(url, "PUT", input),
					}),
				);
				assert.equal(response.status, 503);
			}
		});
	}
});
