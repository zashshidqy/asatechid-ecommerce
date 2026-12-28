import { randomBytes } from "node:crypto";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import {
	MEDIA_MAX_FILE_BYTES,
	MEDIA_MIME_BY_EXTENSION,
	detectImageExtension,
	getMediaExtensionFromName,
	getMediaMimeTypeFromName,
	isValidMediaFileName,
	mediaUrlForName,
	sanitizeMediaBaseName,
	type AdminMediaItem,
	type AdminMediaListQuery,
	type MediaExtension,
} from "../api/admin-media.ts";

export class MediaStorageError extends Error {
	code: "empty" | "too_large" | "unsupported_type" | "invalid_name";
	constructor(
		code: MediaStorageError["code"],
		message: string,
	) {
		super(message);
		this.name = "MediaStorageError";
		this.code = code;
	}
}

/** Root directory for the persistent custom media library. */
export function getMediaRootDir(): string {
	const configured = process.env.MEDIA_STORAGE_DIR?.trim();
	if (configured) return path.resolve(configured);
	return path.resolve(process.cwd(), "media-library");
}

function itemFromStat(name: string, mtime: Date, size: number): AdminMediaItem | null {
	const extension = getMediaExtensionFromName(name);
	const mimeType = getMediaMimeTypeFromName(name);
	if (!extension || !mimeType) return null;
	return {
		name,
		url: mediaUrlForName(name),
		mimeType,
		extension,
		size,
		updatedAt: mtime.toISOString(),
	};
}

export async function saveMediaFile(
	originalName: string,
	bytes: Uint8Array,
): Promise<AdminMediaItem> {
	if (bytes.byteLength === 0) {
		throw new MediaStorageError("empty", "File kosong.");
	}
	if (bytes.byteLength > MEDIA_MAX_FILE_BYTES) {
		throw new MediaStorageError(
			"too_large",
			`Ukuran file maksimal ${Math.round(MEDIA_MAX_FILE_BYTES / (1024 * 1024))} MB.`,
		);
	}
	const extension = detectImageExtension(bytes);
	if (!extension) {
		throw new MediaStorageError(
			"unsupported_type",
			"Format file harus JPG, PNG, WebP, GIF, atau AVIF.",
		);
	}
	const base = sanitizeMediaBaseName(originalName);
	const storedName = `${base}-${randomBytes(8).toString("hex")}.${extension}`;
	const root = getMediaRootDir();
	await mkdir(root, { recursive: true });
	const filePath = path.join(root, storedName);
	await writeFile(filePath, bytes, { flag: "wx" });
	const info = await stat(filePath);
	const item = itemFromStat(storedName, info.mtime, info.size);
	if (!item) {
		throw new MediaStorageError("unsupported_type", "Format file tidak didukung.");
	}
	return item;
}

export async function listMediaFiles(
	query: AdminMediaListQuery,
): Promise<{ items: AdminMediaItem[]; nextOffset: number | null }> {
	const root = getMediaRootDir();
	let entries: string[];
	try {
		const dirents = await readdir(root, { withFileTypes: true });
		entries = dirents
			.filter((entry) => entry.isFile() && isValidMediaFileName(entry.name))
			.map((entry) => entry.name);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return { items: [], nextOffset: null };
		}
		throw error;
	}

	const stats = await Promise.all(
		entries.map(async (name) => {
			try {
				const info = await stat(path.join(root, name));
				return itemFromStat(name, info.mtime, info.size);
			} catch {
				return null;
			}
		}),
	);
	const all = stats
		.filter((item): item is AdminMediaItem => item !== null)
		.sort((a, b) => {
			const diff = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
			if (diff !== 0) return diff;
			return a.name.localeCompare(b.name);
		});

	const items = all.slice(query.offset, query.offset + query.limit);
	const next = query.offset + query.limit;
	return {
		items,
		nextOffset: next < all.length ? next : null,
	};
}

export async function deleteMediaFile(name: string): Promise<boolean> {
	if (!isValidMediaFileName(name)) {
		throw new MediaStorageError("invalid_name", "Nama file media tidak valid.");
	}
	const filePath = path.join(getMediaRootDir(), name);
	try {
		await unlink(filePath);
		return true;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}
}

export async function readMediaFile(name: string): Promise<{
	bytes: Uint8Array<ArrayBuffer>;
	mimeType: string;
	extension: MediaExtension;
} | null> {
	if (!isValidMediaFileName(name)) return null;
	const extension = getMediaExtensionFromName(name);
	const mimeType = getMediaMimeTypeFromName(name);
	if (!extension || !mimeType) return null;
	try {
		const raw = await readFile(path.join(getMediaRootDir(), name));
		const bytes = new Uint8Array(new ArrayBuffer(raw.byteLength));
		bytes.set(raw);
		return { bytes, mimeType, extension };
	} catch (error) {
		const code = (error as NodeJS.ErrnoException).code;
		if (code === "ENOENT" || code === "EISDIR") return null;
		throw error;
	}
}

export function mediaMimeTypeForExtension(extension: MediaExtension): string {
	return MEDIA_MIME_BY_EXTENSION[extension];
}
