import { parseLimitOffsetQuery } from "./admin-validation.ts";

export const MEDIA_MAX_FILE_BYTES = 5 * 1024 * 1024;
/** Multipart overhead allowance on top of the file size limit. */
export const MEDIA_UPLOAD_BODY_LIMIT_BYTES = MEDIA_MAX_FILE_BYTES + 64 * 1024;
export const MEDIA_LIST_DEFAULT_LIMIT = 24;
export const MEDIA_LIST_MAX_LIMIT = 100;

export type MediaExtension = "jpg" | "png" | "webp" | "gif" | "avif";

export const MEDIA_MIME_BY_EXTENSION: Record<MediaExtension, string> = {
	jpg: "image/jpeg",
	png: "image/png",
	webp: "image/webp",
	gif: "image/gif",
	avif: "image/avif",
};

const MEDIA_FILENAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,150}$/;
const MEDIA_BASE_MAX_LENGTH = 48;

function ascii(bytes: Uint8Array, start: number, length: number): string {
	let result = "";
	const end = Math.min(bytes.length, start + length);
	for (let i = start; i < end; i += 1) {
		result += String.fromCharCode(bytes[i] ?? 0);
	}
	return result;
}

/** Detects a supported image type from magic bytes (never trusts the client). */
export function detectImageExtension(bytes: Uint8Array): MediaExtension | null {
	if (bytes.length < 12) return null;

	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";

	if (
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47 &&
		bytes[4] === 0x0d &&
		bytes[5] === 0x0a &&
		bytes[6] === 0x1a &&
		bytes[7] === 0x0a
	) {
		return "png";
	}

	const gifHeader = ascii(bytes, 0, 6);
	if (gifHeader === "GIF87a" || gifHeader === "GIF89a") return "gif";

	if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") {
		return "webp";
	}

	if (ascii(bytes, 4, 4) === "ftyp") {
		const brand = ascii(bytes, 8, 4);
		if (brand === "avif" || brand === "avis") return "avif";
	}

	return null;
}

export function getMediaMimeTypeFromName(name: string): string | null {
	const dot = name.lastIndexOf(".");
	if (dot <= 0 || dot === name.length - 1) return null;
	const ext = name.slice(dot + 1).toLowerCase();
	if (!Object.prototype.hasOwnProperty.call(MEDIA_MIME_BY_EXTENSION, ext)) {
		return null;
	}
	return MEDIA_MIME_BY_EXTENSION[ext as MediaExtension];
}

/** Returns the validated extension for a stored media filename, or null. */
export function getMediaExtensionFromName(
	name: string,
): MediaExtension | null {
	const dot = name.lastIndexOf(".");
	if (dot <= 0 || dot === name.length - 1) return null;
	const ext = name.slice(dot + 1).toLowerCase();
	if (!Object.prototype.hasOwnProperty.call(MEDIA_MIME_BY_EXTENSION, ext)) {
		return null;
	}
	return ext as MediaExtension;
}

export function isValidMediaFileName(name: string): boolean {
	if (!MEDIA_FILENAME_PATTERN.test(name)) return false;
	if (name.includes("..") || name.includes("\\") || name.includes("/")) {
		return false;
	}
	return getMediaExtensionFromName(name) !== null;
}

/** Produces a safe URL/file base name from an uploaded original filename. */
export function sanitizeMediaBaseName(originalName: string): string {
	const withoutExt = originalName.replace(/\.[^./\\]+$/, "");
	const normalized = withoutExt
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, MEDIA_BASE_MAX_LENGTH)
		.replace(/-+$/g, "");
	return normalized || "media";
}

export interface AdminMediaItem {
	name: string;
	url: string;
	mimeType: string;
	extension: MediaExtension;
	size: number;
	updatedAt: string;
}

export interface AdminMediaListQuery {
	limit: number;
	offset: number;
}

export function parseMediaListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminMediaListQuery } | { ok: false; message: string } {
	return parseLimitOffsetQuery(searchParams, {
		defaultLimit: MEDIA_LIST_DEFAULT_LIMIT,
		maxLimit: MEDIA_LIST_MAX_LIMIT,
	});
}

export function mediaUrlForName(name: string): string {
	return `/media/${name}`;
}
