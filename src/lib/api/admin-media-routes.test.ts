import assert from "node:assert/strict";
import test from "node:test";
import type { APIContext } from "astro";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import * as adminMedia from "../../pages/api/admin/media/index.ts";
import * as adminMediaItem from "../../pages/api/admin/media/[name].ts";
import * as publicMedia from "../../pages/media/[filename].ts";

const PNG_BYTES = new Uint8Array([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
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
	const url = new URL(options.url ?? "http://localhost/api/admin/media");
	return {
		locals: (options.locals ?? {}) as App.Locals,
		url,
		request: options.request ?? new Request(url),
		params: options.params ?? {},
	} as unknown as APIContext;
}

function uploadRequest(bytes: Uint8Array, fileName: string, type = "image/png"): Request {
	const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
	copy.set(bytes);
	const form = new FormData();
	form.append("file", new Blob([copy], { type }), fileName);
	return new Request("http://localhost/api/admin/media", {
		method: "POST",
		body: form,
	});
}

async function withTempMediaDir(run: () => Promise<void>): Promise<void> {
	const dir = await mkdtemp(path.join(os.tmpdir(), "asatech-media-route-"));
	const previous = process.env.MEDIA_STORAGE_DIR;
	process.env.MEDIA_STORAGE_DIR = dir;
	try {
		await run();
	} finally {
		if (previous === undefined) delete process.env.MEDIA_STORAGE_DIR;
		else process.env.MEDIA_STORAGE_DIR = previous;
		await rm(dir, { recursive: true, force: true });
	}
}

test("admin media routes require an active admin account", async () => {
	for (const locals of [
		{},
		{ authUser: EDITOR_USER },
		{ authUser: { ...ADMIN_USER, isActive: false } },
	]) {
		assert.equal(
			(await adminMedia.GET(makeContext({ locals }))).status,
			403,
		);
		assert.equal(
			(
				await adminMedia.POST(
					makeContext({
						locals,
						request: uploadRequest(PNG_BYTES, "a.png"),
					}),
				)
			).status,
			403,
		);
		assert.equal(
			(
				await adminMediaItem.DELETE(
					makeContext({
						locals,
						url: "http://localhost/api/admin/media/a.png",
						params: { name: "a.png" },
					}),
				)
			).status,
			403,
		);
	}
});

test("admin media list validates pagination and works without a database", async () => {
	const locals = { authUser: ADMIN_USER };
	assert.equal(
		(
			await adminMedia.GET(
				makeContext({ locals, url: "http://localhost/api/admin/media?limit=101" }),
			)
		).status,
		400,
	);

	const previousDb = process.env.DATABASE_URL;
	delete process.env.DATABASE_URL;
	try {
		await withTempMediaDir(async () => {
			const response = await adminMedia.GET(makeContext({ locals }));
			assert.equal(response.status, 200);
			const body = (await response.json()) as {
				ok: boolean;
				items: unknown[];
				nextOffset: number | null;
			};
			assert.equal(body.ok, true);
			assert.deepEqual(body.items, []);
			assert.equal(body.nextOffset, null);
		});
	} finally {
		if (previousDb !== undefined) process.env.DATABASE_URL = previousDb;
	}
});

test("admin media upload validates multipart, file type, and persists the file", async () => {
	const locals = { authUser: ADMIN_USER };
	await withTempMediaDir(async () => {
		const wrongType = await adminMedia.POST(
			makeContext({
				locals,
				request: new Request("http://localhost/api/admin/media", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: "{}",
				}),
			}),
		);
		assert.equal(wrongType.status, 415);

		const emptyForm = new FormData();
		const noFile = await adminMedia.POST(
			makeContext({
				locals,
				request: new Request("http://localhost/api/admin/media", {
					method: "POST",
					body: emptyForm,
				}),
			}),
		);
		assert.equal(noFile.status, 400);

		const svg = await adminMedia.POST(
			makeContext({
				locals,
				request: uploadRequest(
					new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'></svg>"),
					"evil.svg",
					"image/svg+xml",
				),
			}),
		);
		assert.equal(svg.status, 400);

		const uploaded = await adminMedia.POST(
			makeContext({ locals, request: uploadRequest(PNG_BYTES, "Kamera Indoor.png") }),
		);
		assert.equal(uploaded.status, 201);
		const payload = (await uploaded.json()) as {
			ok: boolean;
			item: { name: string; url: string; mimeType: string };
		};
		assert.equal(payload.ok, true);
		assert.match(payload.item.name, /^kamera-indoor-[a-f0-9]{16}\.png$/);
		assert.match(payload.item.url, /^\/media\/kamera-indoor-[a-f0-9]{16}~png$/);
		assert.equal(payload.item.mimeType, "image/png");

		const listResponse = await adminMedia.GET(makeContext({ locals }));
		const listBody = (await listResponse.json()) as {
			items: Array<{ name: string }>;
		};
		assert.equal(listBody.items.length, 1);
		assert.equal(listBody.items[0]?.name, payload.item.name);

		const token = payload.item.url.slice("/media/".length);
		const readResponse = await publicMedia.GET(
			makeContext({
				url: `http://localhost${payload.item.url}`,
				params: { filename: token },
			}),
		);
		assert.equal(readResponse.status, 200);
		assert.equal(readResponse.headers.get("content-type"), "image/png");
		assert.equal(
			readResponse.headers.get("cache-control"),
			"public, max-age=31536000, immutable",
		);
		assert.equal(readResponse.headers.get("x-content-type-options"), "nosniff");
		assert.deepEqual(
			Array.from(new Uint8Array(await readResponse.arrayBuffer())),
			Array.from(PNG_BYTES),
		);

		const missing = await publicMedia.GET(
			makeContext({
				url: "http://localhost/media/missing.png",
				params: { filename: "missing.png" },
			}),
		);
		assert.equal(missing.status, 404);

		const badDelete = await adminMediaItem.DELETE(
			makeContext({
				locals,
				url: "http://localhost/api/admin/media/..%2Fevil.png",
				params: { name: "../evil.png" },
			}),
		);
		assert.equal(badDelete.status, 400);

		const deleted = await adminMediaItem.DELETE(
			makeContext({
				locals,
				url: `http://localhost/api/admin/media/${payload.item.name}`,
				params: { name: payload.item.name },
			}),
		);
		assert.equal(deleted.status, 200);
		const deletedAgain = await adminMediaItem.DELETE(
			makeContext({
				locals,
				url: `http://localhost/api/admin/media/${payload.item.name}`,
				params: { name: payload.item.name },
			}),
		);
		assert.equal(deletedAgain.status, 404);
	});
});
