import type { PublicImage, PublicTerm, ProductCardEntry } from "./product";
import type { PostCardEntry, PublicAuthor } from "./post";

interface CategoryLike { name: string; slug: string; }
interface ImageLike { url: string; alt?: string | null; }

export function productCardFromRow(row: {
	id: string;
	slug: string;
	name: string;
	excerpt: string | null;
	price: number | null;
	currency: string | null;
	availability: string | null;
	images?: ImageLike[];
	category?: CategoryLike | null;
}): ProductCardEntry {
	return {
		id: row.id,
		data: {
			title: row.name,
			slug: row.slug,
			excerpt: row.excerpt,
			price: row.price,
			currency: row.currency,
			availability: row.availability,
			featured_image: imageFromRow(row.images?.[0]),
			terms: row.category ? { product_category: [termFromRow(row.category)] } : {},
		},
	};
}

export function postCardFromRow(row: {
	id: string;
	slug: string;
	title: string;
	excerpt: string | null;
	body?: unknown[];
	publishedAt: Date | null;
	author?: { displayName: string; bio: string | null; avatarUrl: string | null } | null;
	category?: CategoryLike | null;
}): PostCardEntry {
	const byline = row.author
		? [{ byline: row.author as PublicAuthor, roleLabel: null }]
		: [];
	return {
		id: row.id,
		data: {
			id: row.id,
			title: row.title,
			slug: row.slug,
			excerpt: row.excerpt,
			content: (row.body ?? []) as Record<string, unknown>[],
			publishedAt: row.publishedAt,
			bylines: byline,
			terms: row.category ? { category: [termFromRow(row.category)] } : {},
		},
	};
}

export function termFromRow(row: CategoryLike & { count?: number }): PublicTerm {
	return { label: row.name, slug: row.slug, count: row.count };
}

export function imageFromRow(row?: ImageLike | null): PublicImage | null {
	return row?.url ? { url: row.url, alt: row.alt } : null;
}
