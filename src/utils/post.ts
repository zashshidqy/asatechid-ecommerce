import type { PublicImage, PublicTerm } from "./product";

export const POST_CATEGORY_TAXONOMY = "category";
export const POST_TAG_TAXONOMY = "tag";

export type PortableTextBlock = Record<string, unknown>;

export interface PublicAuthor {
	displayName: string;
	bio?: string | null;
	avatarUrl?: string | null;
}

export interface PostCardEntry {
	id: string;
	data: {
		id: string;
		title: string;
		slug?: string;
		excerpt?: string | null;
		content?: PortableTextBlock[] | null;
		featured_image?: PublicImage | null;
		publishedAt?: Date | null;
		bylines?: Array<{ byline: PublicAuthor; roleLabel?: string | null }> | null;
		terms?: Record<string, PublicTerm[]> | null;
	};
}

export interface PostHeading {
	id: string;
	text: string;
	level: 2 | 3;
}

export type TocBlock = PortableTextBlock & { _tocId?: string };

export function normalizePortableTextBlocks(
	blocks?: PortableTextBlock[] | null,
): PortableTextBlock[] {
	if (!blocks) return [];
	return blocks.flat(Infinity).filter((block): block is PortableTextBlock => {
		return Boolean(block && typeof block === "object" && "_type" in block);
	});
}

export function getPostCategories(terms?: Record<string, PublicTerm[]> | null): PublicTerm[] {
	return terms?.[POST_CATEGORY_TAXONOMY] ?? [];
}

export function getPostTags(terms?: Record<string, PublicTerm[]> | null): PublicTerm[] {
	return terms?.[POST_TAG_TAXONOMY] ?? [];
}

export function formatPostDate(date?: Date | null, style: "long" | "short" = "long"): string | null {
	if (!date) return null;
	return date.toLocaleDateString("id-ID", {
		year: "numeric",
		month: style === "long" ? "long" : "short",
		day: "numeric",
	});
}

export function wasUpdated(updatedAt?: Date | null, publishedAt?: Date | null): boolean {
	if (!updatedAt || !publishedAt || updatedAt.getTime() <= publishedAt.getTime()) return false;
	return formatPostDate(updatedAt, "short") !== formatPostDate(publishedAt, "short");
}

function nodeText(node: unknown): string {
	if (!node || typeof node !== "object") return "";
	const record = node as { text?: unknown; children?: unknown };
	if (typeof record.text === "string") return record.text;
	return Array.isArray(record.children) ? record.children.map(nodeText).join("") : "";
}

export function portableTextToPlainText(block: unknown): string {
	return nodeText(block).replace(/\s+/g, " ").trim();
}

export function getReadingTime(content?: PortableTextBlock[] | null, wordsPerMinute = 200): number {
	if (!content?.length) return 0;
	const words = content.map(portableTextToPlainText).join(" ").split(/\s+/).filter(Boolean).length;
	return words ? Math.max(1, Math.round(words / wordsPerMinute)) : 0;
}

function slugify(text: string): string {
	return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "bagian";
}

export function annotateHeadings(blocks?: PortableTextBlock[] | null): { blocks: TocBlock[]; headings: PostHeading[] } {
	const headings: PostHeading[] = [];
	const usedIds = new Set<string>();
	const annotated = normalizePortableTextBlocks(blocks).map((block) => {
		const style = typeof block.style === "string" ? block.style : "";
		if (style !== "h2" && style !== "h3") return block;
		const text = portableTextToPlainText(block);
		if (!text) return block;
		const base = slugify(text);
		let id = base;
		let counter = 1;
		while (usedIds.has(id)) id = `${base}-${++counter}`;
		usedIds.add(id);
		headings.push({ id, text, level: style === "h2" ? 2 : 3 });
		return { ...block, _tocId: id };
	});
	return { blocks: annotated, headings };
}
