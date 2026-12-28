import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";

import * as settingsRoute from "../../pages/api/admin/settings.ts";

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
}): APIContext {
	const url = new URL(options.url ?? "http://localhost/api/admin/settings");
	return {
		locals: (options.locals ?? {}) as App.Locals,
		url,
		request: options.request ?? new Request(url),
		params: {},
	} as unknown as APIContext;
}

function putRequest(body: string, contentType = "application/json"): Request {
	return new Request("http://localhost/api/admin/settings", {
		method: "PUT",
		headers: { "content-type": contentType },
		body,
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

test("admin settings route requires admin role for GET and PUT", async () => {
	for (const locals of [
		{},
		{ authUser: { ...ADMIN_USER, role: "editor" as const } },
		{ authUser: { ...ADMIN_USER, isActive: false } },
	]) {
		const getResponse = await settingsRoute.GET(makeContext({ locals }));
		assert.equal(getResponse.status, 403);
		const putResponse = await settingsRoute.PUT(makeContext({ locals }));
		assert.equal(putResponse.status, 403);
	}
});

test("admin settings GET returns 503 without a database", async () => {
	await withoutDatabaseUrl(async () => {
		const response = await settingsRoute.GET(
			makeContext({ locals: { authUser: ADMIN_USER } }),
		);
		assert.equal(response.status, 503);
		const body = (await response.json()) as { ok: boolean };
		assert.equal(body.ok, false);
	});
});

test("admin settings PUT validates content type, size, and fields before database", async () => {
	const locals = { authUser: ADMIN_USER };

	const wrongType = await settingsRoute.PUT(
		makeContext({ locals, request: putRequest("{}", "text/plain") }),
	);
	assert.equal(wrongType.status, 415);

	const malformed = await settingsRoute.PUT(
		makeContext({ locals, request: putRequest("{") }),
	);
	assert.equal(malformed.status, 400);

	const oversized = await settingsRoute.PUT(
		makeContext({
			locals,
			request: putRequest(
				JSON.stringify({ title: "x".repeat(9 * 1024), titleSeparator: " — " }),
			),
		}),
	);
	assert.equal(oversized.status, 413);

	const invalidFields = await settingsRoute.PUT(
		makeContext({
			locals,
			request: putRequest(JSON.stringify({ title: "", titleSeparator: "" })),
		}),
	);
	assert.equal(invalidFields.status, 400);
	const body = (await invalidFields.json()) as {
		ok: boolean;
		fields: Record<string, string>;
	};
	assert.equal(body.ok, false);
	assert.equal(Boolean(body.fields.title), true);
	assert.equal(Boolean(body.fields.titleSeparator), true);
});

test("admin settings PUT returns 503 for valid input without a database", async () => {
	await withoutDatabaseUrl(async () => {
		const response = await settingsRoute.PUT(
			makeContext({
				locals: { authUser: ADMIN_USER },
				request: putRequest(
					JSON.stringify({
						title: "ASATECHID",
						tagline: "",
						url: "https://securesystem.id",
						defaultOgImageUrl: "/og-default.jpg",
						titleSeparator: " — ",
					}),
				),
			}),
		);
		assert.equal(response.status, 503);
	});
});

test("admin settings route rejects unsupported methods with Allow", async () => {
	const response = await settingsRoute.ALL(makeContext({}));
	assert.equal(response.status, 405);
	assert.equal(response.headers.get("allow"), "GET, PUT");
});
