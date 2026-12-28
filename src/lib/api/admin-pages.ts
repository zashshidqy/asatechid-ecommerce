import { randomBytes } from "node:crypto";

export const PAGE_BODY_LIMIT_BYTES = 32 * 1024;
export const PAGE_TITLE_MAX_LENGTH = 160;
export const PAGE_SLUG_MAX_LENGTH = 100;
export const PAGE_SEO_TITLE_MAX_LENGTH = 160;
export const PAGE_SEO_DESCRIPTION_MAX_LENGTH = 320;
export const PAGE_CANONICAL_URL_MAX_LENGTH = 500;
export const PAGE_BODY_MAX_INPUT_CHARS = 20_000;
export const PAGE_BODY_MAX_BLOCKS = 200;
export const PAGE_BODY_MAX_BLOCK_CHARS = 4_000;

export const PAGE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Top-level routes and future fixed routes that a catch-all page slug must
 * never shadow. Static files with dots are already rejected by the slug
 * pattern, as are underscore-prefixed framework paths.
 */
export const RESERVED_PAGE_SLUGS: ReadonlySet<string> = new Set([
	"admin",
	"api",
	"media",
	"products",
	"posts",
	"category",
	"tag",
	"contact",
	"404",
	"500",
	"index",
	"search",
]);

export type PageBlockStyle = "normal" | "h2" | "h3";

export interface PortableTextSpan {
	_type: "span";
	_key: string;
	text: string;
	marks: string[];
}

export interface PortableTextBlock {
	_type: "block";
	_key: string;
	style: PageBlockStyle;
	markDefs: unknown[];
	children: PortableTextSpan[];
}

export interface AdminPageInput {
	title: string;
	slug: string;
	isPublished: boolean;
	noindex: boolean;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	/** Omitted on update to keep the existing body untouched. */
	body?: PortableTextBlock[];
}

export type AdminPageValidationResult =
	| { ok: true; data: AdminPageInput }
	| { ok: false; errors: Record<string, string> };

export interface AdminPageListQuery {
	published?: boolean;
	limit: number;
	offset: number;
}

export type AdminPageListQueryResult =
	| { ok: true; query: AdminPageListQuery }
	| { ok: false; message: string };

export interface PageBodyAnalysis {
	editable: boolean;
	text: string | null;
	blockCount: number;
}

export type PageBodyParseResult =
	| { ok: true; blocks: PortableTextBlock[] }
	| { ok: false; message: string };

export interface AdminPageSummary {
	id: string;
	title: string;
	slug: string;
	isPublished: boolean;
	noindex: boolean;
	publishedAt: string | null;
	updatedAt: string;
}

export interface AdminPageItem extends AdminPageSummary {
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	bodyText: string | null;
	bodyEditable: boolean;
	bodyBlockCount: number;
	createdAt: string;
}

export interface PageSummaryRowLike {
	id: string;
	title: string;
	slug: string;
	isPublished: boolean;
	noindex: boolean;
	publishedAt: Date | null;
	updatedAt: Date;
}

export interface PageRowLike extends PageSummaryRowLike {
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	body: unknown;
	createdAt: Date;
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const WHITESPACE = /\s/;
const BODY_CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const INTEGER_PATTERN = /^\d+$/;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOptionalString(
	value: unknown,
	field: string,
	maxLength: number,
	errors: Record<string, string>,
): string | null {
	if (value === undefined || value === null) return null;
	if (typeof value !== "string") {
		errors[field] = "Nilai tidak valid.";
		return null;
	}
	const trimmed = value.trim();
	if (!trimmed) return null;
	if (trimmed.length > maxLength) {
		errors[field] = `Maksimal ${maxLength} karakter.`;
		return null;
	}
	if (CONTROL_CHARS.test(trimmed)) {
		errors[field] = "Nilai mengandung karakter yang tidak diizinkan.";
		return null;
	}
	return trimmed;
}

function parseCanonicalUrl(
	raw: string | null,
	errors: Record<string, string>,
): string | null {
	if (!raw) return null;
	if (raw.length > PAGE_CANONICAL_URL_MAX_LENGTH) {
		errors.canonicalUrl = `Maksimal ${PAGE_CANONICAL_URL_MAX_LENGTH} karakter.`;
		return null;
	}
	if (CONTROL_CHARS.test(raw) || WHITESPACE.test(raw) || raw.includes("\\")) {
		errors.canonicalUrl = "URL kanonis tidak boleh mengandung spasi, backslash, atau karakter kontrol.";
		return null;
	}
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			errors.canonicalUrl = "URL kanonis harus memakai http atau https.";
			return null;
		}
		if (parsed.username || parsed.password) {
			errors.canonicalUrl = "URL kanonis tidak boleh berisi kredensial.";
			return null;
		}
		if (parsed.hash) {
			errors.canonicalUrl = "URL kanonis tidak boleh memiliki fragmen.";
			return null;
		}
		return parsed.href;
	} catch {
		errors.canonicalUrl = "URL kanonis tidak valid.";
		return null;
	}
}

function createBlockKey(): string {
	return randomBytes(6).toString("hex");
}

/**
 * Converts the minimal admin text editor format into Portable Text blocks.
 * One non-empty line is one block; `## ` maps to h2 and `### ` maps to h3.
 */
export function parsePageBodyText(text: string): PageBodyParseResult {
	if (typeof text !== "string") {
		return { ok: false, message: "Konten halaman harus berupa teks." };
	}
	const normalized = text.replace(/\r\n?/g, "\n");
	if (normalized.length > PAGE_BODY_MAX_INPUT_CHARS) {
		return {
			ok: false,
			message: `Konten halaman maksimal ${PAGE_BODY_MAX_INPUT_CHARS} karakter.`,
		};
	}
	if (BODY_CONTROL_CHARS.test(normalized)) {
		return {
			ok: false,
			message: "Konten halaman mengandung karakter yang tidak diizinkan.",
		};
	}

	const blocks: PortableTextBlock[] = [];
	for (const rawLine of normalized.split("\n")) {
		const line = rawLine.trim();
		if (!line) continue;
		if (blocks.length >= PAGE_BODY_MAX_BLOCKS) {
			return {
				ok: false,
				message: `Konten halaman maksimal ${PAGE_BODY_MAX_BLOCKS} blok.`,
			};
		}

		let style: PageBlockStyle = "normal";
		let content = line;
		if (line === "###" || line.startsWith("### ")) {
			style = "h3";
			content = line.slice(3).trim();
		} else if (line === "##" || line.startsWith("## ")) {
			style = "h2";
			content = line.slice(2).trim();
		}
		if (!content) {
			return {
				ok: false,
				message: "Judul bagian pada konten halaman wajib diisi.",
			};
		}
		if (content.length > PAGE_BODY_MAX_BLOCK_CHARS) {
			return {
				ok: false,
				message: `Setiap blok konten maksimal ${PAGE_BODY_MAX_BLOCK_CHARS} karakter.`,
			};
		}

		const blockKey = createBlockKey();
		blocks.push({
			_type: "block",
			_key: blockKey,
			style,
			markDefs: [],
			children: [
				{
					_type: "span",
					_key: `${blockKey}-s0`,
					text: content,
					marks: [],
				},
			],
		});
	}

	return { ok: true, blocks };
}

function editableBlockText(block: unknown): string | null {
	if (!isPlainObject(block)) return null;
	if (block._type !== "block") return null;
	const style = block.style;
	if (style !== "normal" && style !== "h2" && style !== "h3") return null;
	if (block.listItem !== undefined && block.listItem !== null) return null;
	if (block.level !== undefined && block.level !== null) return null;
	if (block.markDefs !== undefined) {
		if (!Array.isArray(block.markDefs) || block.markDefs.length > 0) return null;
	}
	if (!Array.isArray(block.children) || block.children.length === 0) return null;

	let text = "";
	for (const child of block.children) {
		if (!isPlainObject(child)) return null;
		if (child._type !== "span" || typeof child.text !== "string") return null;
		if (child.marks !== undefined) {
			if (!Array.isArray(child.marks) || child.marks.length > 0) return null;
		}
		if (/[\r\n]/.test(child.text) || BODY_CONTROL_CHARS.test(child.text)) {
			return null;
		}
		text += child.text;
	}

	if (!text || text !== text.trim()) return null;
	if (text.length > PAGE_BODY_MAX_BLOCK_CHARS) return null;
	if (
		style === "normal" &&
		(
			text === "##" ||
			text === "###" ||
			text.startsWith("## ") ||
			text.startsWith("### ")
		)
	) {
		return null;
	}
	if (style === "h2") return `## ${text}`;
	if (style === "h3") return `### ${text}`;
	return text;
}

/**
 * Reports whether existing stored Portable Text can be round-tripped through
 * the minimal text editor without losing formatting or block types.
 */
export function analyzePageBody(blocks: unknown): PageBodyAnalysis {
	if (!Array.isArray(blocks)) {
		return { editable: false, text: null, blockCount: 0 };
	}
	if (blocks.length > PAGE_BODY_MAX_BLOCKS) {
		return { editable: false, text: null, blockCount: blocks.length };
	}

	const lines: string[] = [];
	for (const block of blocks) {
		const line = editableBlockText(block);
		if (line === null) {
			return { editable: false, text: null, blockCount: blocks.length };
		}
		lines.push(line);
	}
	return { editable: true, text: lines.join("\n"), blockCount: blocks.length };
}

export function parsePageInput(input: unknown): AdminPageValidationResult {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}

	const errors: Record<string, string> = {};

	const title = typeof input.title === "string" ? input.title.trim() : "";
	if (!title) {
		errors.title = "Judul halaman wajib diisi.";
	} else if (title.length > PAGE_TITLE_MAX_LENGTH) {
		errors.title = `Judul halaman maksimal ${PAGE_TITLE_MAX_LENGTH} karakter.`;
	} else if (CONTROL_CHARS.test(title)) {
		errors.title = "Judul halaman mengandung karakter yang tidak diizinkan.";
	}

	const slug = typeof input.slug === "string" ? input.slug.trim() : "";
	if (!slug) {
		errors.slug = "Slug halaman wajib diisi.";
	} else if (slug.length > PAGE_SLUG_MAX_LENGTH) {
		errors.slug = `Slug halaman maksimal ${PAGE_SLUG_MAX_LENGTH} karakter.`;
	} else if (!PAGE_SLUG_PATTERN.test(slug)) {
		errors.slug =
			"Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung tunggal.";
	} else if (RESERVED_PAGE_SLUGS.has(slug)) {
		errors.slug = "Slug tersebut dipakai oleh route sistem dan tidak dapat digunakan.";
	}

	const isPublished =
		typeof input.isPublished === "boolean" ? input.isPublished : null;
	if (isPublished === null) {
		errors.isPublished = "Status terbit tidak valid.";
	}

	const noindex = typeof input.noindex === "boolean" ? input.noindex : null;
	if (noindex === null) {
		errors.noindex = "Status noindex tidak valid.";
	}

	const seoTitle = parseOptionalString(
		input.seoTitle,
		"seoTitle",
		PAGE_SEO_TITLE_MAX_LENGTH,
		errors,
	);
	const seoDescription = parseOptionalString(
		input.seoDescription,
		"seoDescription",
		PAGE_SEO_DESCRIPTION_MAX_LENGTH,
		errors,
	);
	const canonicalRaw = parseOptionalString(
		input.canonicalUrl,
		"canonicalUrl",
		PAGE_CANONICAL_URL_MAX_LENGTH,
		errors,
	);
	const canonicalUrl = parseCanonicalUrl(canonicalRaw, errors);

	let bodyBlocks: PortableTextBlock[] | undefined;
	if (
		Object.prototype.hasOwnProperty.call(input, "body") &&
		input.body !== undefined
	) {
		if (typeof input.body !== "string") {
			errors.body = "Konten halaman harus berupa teks.";
		} else {
			const parsedBody = parsePageBodyText(input.body);
			if (!parsedBody.ok) {
				errors.body = parsedBody.message;
			} else {
				bodyBlocks = parsedBody.blocks;
			}
		}
	}

	if (Object.keys(errors).length > 0) {
		return { ok: false, errors };
	}

	const data: AdminPageInput = {
		title,
		slug,
		isPublished: isPublished ?? false,
		noindex: noindex ?? false,
		seoTitle,
		seoDescription,
		canonicalUrl,
	};
	if (bodyBlocks !== undefined) data.body = bodyBlocks;
	return { ok: true, data };
}

export function parsePageListQuery(
	searchParams: URLSearchParams,
): AdminPageListQueryResult {
	const statusRaw = searchParams.get("status")?.trim();
	let published: boolean | undefined;
	if (statusRaw) {
		if (statusRaw === "published") published = true;
		else if (statusRaw === "draft") published = false;
		else return { ok: false, message: "Filter status tidak valid." };
	}

	const limitRaw = searchParams.get("limit")?.trim();
	let limit = DEFAULT_LIMIT;
	if (limitRaw) {
		if (!INTEGER_PATTERN.test(limitRaw)) {
			return { ok: false, message: "Parameter limit tidak valid." };
		}
		const parsed = Number(limitRaw);
		if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > MAX_LIMIT) {
			return { ok: false, message: "Parameter limit tidak valid." };
		}
		limit = parsed;
	}

	const offsetRaw = searchParams.get("offset")?.trim();
	let offset = 0;
	if (offsetRaw) {
		if (!INTEGER_PATTERN.test(offsetRaw)) {
			return { ok: false, message: "Parameter offset tidak valid." };
		}
		const parsed = Number(offsetRaw);
		if (!Number.isSafeInteger(parsed) || parsed < 0) {
			return { ok: false, message: "Parameter offset tidak valid." };
		}
		offset = parsed;
	}

	const query: AdminPageListQuery = { limit, offset };
	if (published !== undefined) query.published = published;
	return { ok: true, query };
}

export function serializePageSummary(row: PageSummaryRowLike): AdminPageSummary {
	return {
		id: row.id,
		title: row.title,
		slug: row.slug,
		isPublished: row.isPublished,
		noindex: row.noindex,
		publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function serializePageItem(row: PageRowLike): AdminPageItem {
	const analysis = analyzePageBody(row.body);
	return {
		...serializePageSummary(row),
		seoTitle: row.seoTitle,
		seoDescription: row.seoDescription,
		canonicalUrl: row.canonicalUrl,
		bodyText: analysis.text,
		bodyEditable: analysis.editable,
		bodyBlockCount: analysis.blockCount,
		createdAt: row.createdAt.toISOString(),
	};
}
