import assert from "node:assert/strict";
import test from "node:test";

import {
	canonicalMediaUrl,
	detectImageExtension,
	getMediaMimeTypeFromName,
	isValidMediaFileName,
	mediaUrlForName,
	parseMediaListQuery,
	resolveMediaFileName,
	sanitizeMediaBaseName,
} from "./admin-media.ts";

function bytes(...values: number[]): Uint8Array {
	return new Uint8Array(values);
}

function ascii(text: string, pad = 16): Uint8Array {
	const result = new Uint8Array(pad);
	for (let i = 0; i < text.length && i < pad; i += 1) {
		result[i] = text.charCodeAt(i);
	}
	return result;
}

test("detectImageExtension reads magic bytes for supported formats", () => {
	assert.equal(detectImageExtension(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0)), "jpg");
	assert.equal(
		detectImageExtension(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0)),
		"png",
	);
	assert.equal(detectImageExtension(ascii("GIF89a")), "gif");

	const webp = new Uint8Array(16);
	webp.set(new TextEncoder().encode("RIFF"), 0);
	webp.set(new TextEncoder().encode("WEBP"), 8);
	assert.equal(detectImageExtension(webp), "webp");

	const avif = new Uint8Array(16);
	avif.set(new TextEncoder().encode("ftyp"), 4);
	avif.set(new TextEncoder().encode("avif"), 8);
	assert.equal(detectImageExtension(avif), "avif");

	assert.equal(detectImageExtension(ascii("<svg xmlns")), null);
	assert.equal(detectImageExtension(ascii("plain text")), null);
	assert.equal(detectImageExtension(bytes(1, 2, 3)), null);
});

test("media filename validation only allows safe names with supported images", () => {
	assert.equal(isValidMediaFileName("kamera-indoor-a1b2c3d4e5f6a7b8.jpg"), true);
	assert.equal(isValidMediaFileName("logo.png"), true);
	// EmDash-imported media uses uppercase ULID base names.
	assert.equal(isValidMediaFileName("01M83BH46F01D6J2HKM7GMA7WC.png"), true);
	for (const bad of [
		"../secret.jpg",
		"..\\secret.jpg",
		"folder/file.png",
		"/abs.png",
		".hidden.png",
		"file.svg",
		"file.exe",
		"UPPER.PNG",
		"name with space.png",
		"",
	]) {
		assert.equal(isValidMediaFileName(bad), false, bad);
	}
});

test("sanitizeMediaBaseName produces safe URL slugs", () => {
	assert.equal(sanitizeMediaBaseName("Kamera CCTV Indoor 2.png"), "kamera-cctv-indoor-2");
	assert.equal(sanitizeMediaBaseName("../../etc/passwd.jpg"), "etc-passwd");
	assert.equal(sanitizeMediaBaseName(""), "media");
	assert.equal(sanitizeMediaBaseName("..."), "media");
	assert.ok(sanitizeMediaBaseName("A".repeat(200)).length <= 48);
});

test("media URLs are extensionless and round-trip to stored filenames", () => {
	assert.equal(mediaUrlForName("kamera-1.jpg"), "/media/kamera-1~jpg");
	assert.equal(canonicalMediaUrl("/media/kamera-1.jpg"), "/media/kamera-1~jpg");
	assert.equal(canonicalMediaUrl("/media/kamera-2.jpeg"), "/media/kamera-2~jpeg");
	assert.equal(canonicalMediaUrl("/media/not%20valid.jpg"), "/media/not%20valid.jpg");
	assert.equal(canonicalMediaUrl("/media/kamera-1~jpg"), "/media/kamera-1~jpg");
	assert.equal(canonicalMediaUrl("https://example.test/a.jpg"), "https://example.test/a.jpg");
	assert.equal(resolveMediaFileName("kamera-1~jpg"), "kamera-1.jpg");
	assert.equal(resolveMediaFileName("kamera-1.jpg"), "kamera-1.jpg");
	assert.equal(resolveMediaFileName("kamera-2~jpeg"), "kamera-2.jpeg");
	assert.equal(mediaUrlForName("01M83BH46F01D6J2HKM7GMA7WC.png"), "/media/01M83BH46F01D6J2HKM7GMA7WC~png");
	assert.equal(resolveMediaFileName("01M83BH46F01D6J2HKM7GMA7WC~png"), "01M83BH46F01D6J2HKM7GMA7WC.png");
	assert.equal(getMediaMimeTypeFromName("kamera-2.jpeg"), "image/jpeg");
	assert.equal(resolveMediaFileName("../secret~jpg"), null);
	assert.equal(resolveMediaFileName("file~svg"), null);
});

test("media mime lookup and list query validation", () => {
	assert.equal(getMediaMimeTypeFromName("a.webp"), "image/webp");
	assert.equal(getMediaMimeTypeFromName("a.svg"), null);
	assert.equal(getMediaMimeTypeFromName("noext"), null);

	const parsed = parseMediaListQuery(new URLSearchParams("limit=30&offset=10"));
	assert.equal(parsed.ok, true);
	if (parsed.ok) assert.deepEqual(parsed.query, { limit: 30, offset: 10 });
	assert.equal(parseMediaListQuery(new URLSearchParams("limit=101")).ok, false);
	assert.equal(parseMediaListQuery(new URLSearchParams("limit=0")).ok, false);
	assert.equal(parseMediaListQuery(new URLSearchParams("offset=-1")).ok, false);
});
