import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
	MediaStorageError,
	deleteMediaFile,
	listMediaFiles,
	readMediaFile,
	saveMediaFile,
} from "./storage.ts";

const PNG_BYTES = new Uint8Array([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

async function withTempMediaDir(run: (dir: string) => Promise<void>): Promise<void> {
	const dir = await mkdtemp(path.join(os.tmpdir(), "asatech-media-"));
	const previous = process.env.MEDIA_STORAGE_DIR;
	process.env.MEDIA_STORAGE_DIR = dir;
	try {
		await run(dir);
	} finally {
		if (previous === undefined) delete process.env.MEDIA_STORAGE_DIR;
		else process.env.MEDIA_STORAGE_DIR = previous;
		await rm(dir, { recursive: true, force: true });
	}
}

test("media storage saves, lists, reads, and deletes persisted images", async () => {
	await withTempMediaDir(async () => {
		assert.deepEqual(await listMediaFiles({ limit: 24, offset: 0 }), {
			items: [],
			nextOffset: null,
		});

		const first = await saveMediaFile("Kamera Indoor.png", PNG_BYTES);
		assert.match(first.name, /^kamera-indoor-[a-f0-9]{16}\.png$/);
		assert.match(first.url, /^\/media\/kamera-indoor-[a-f0-9]{16}~png$/);
		assert.equal(first.mimeType, "image/png");
		assert.equal(first.size, PNG_BYTES.byteLength);

		const second = await saveMediaFile("kamera indoor.png", PNG_BYTES);
		assert.notEqual(second.name, first.name);

		const page = await listMediaFiles({ limit: 1, offset: 0 });
		assert.equal(page.items.length, 1);
		assert.equal(page.nextOffset, 1);

		const all = await listMediaFiles({ limit: 24, offset: 1 });
		assert.equal(all.items.length, 1);
		assert.equal(all.nextOffset, null);

		const read = await readMediaFile(first.name);
		assert.ok(read);
		assert.equal(read.mimeType, "image/png");
		assert.deepEqual(Array.from(read.bytes), Array.from(PNG_BYTES));

		assert.equal(await readMediaFile("missing.png"), null);
		assert.equal(await readMediaFile("../evil.png"), null);

		assert.equal(await deleteMediaFile(first.name), true);
		assert.equal(await deleteMediaFile(first.name), false);
		await assert.rejects(() => deleteMediaFile("../evil.png"), MediaStorageError);
	});
});

test("media storage rejects unsupported, empty, and oversized files", async () => {
	await withTempMediaDir(async () => {
		await assert.rejects(
			() => saveMediaFile("evil.svg", new TextEncoder().encode("<svg></svg>")),
			(error: unknown) =>
				error instanceof MediaStorageError && error.code === "unsupported_type",
		);
		await assert.rejects(
			() => saveMediaFile("empty.png", new Uint8Array()),
			(error: unknown) => error instanceof MediaStorageError && error.code === "empty",
		);
		await assert.rejects(
			() => saveMediaFile("big.png", new Uint8Array(5 * 1024 * 1024 + 1)),
			(error: unknown) =>
				error instanceof MediaStorageError && error.code === "too_large",
		);
	});
});
