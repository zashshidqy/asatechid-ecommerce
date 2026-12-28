import { and, eq, isNull, lte, or, type SQL } from "drizzle-orm";
import { brands, pages, posts, products } from "../schema/index.ts";

export interface DateVisibility {
	publishedAt?: Date | string | null;
}

/**
 * Public pages must not expose scheduled content before its publish time.
 * A missing publish date is allowed for already-published legacy rows, which
 * matches the SQL condition used by the repositories (`IS NULL OR <= now`).
 */
export function isVisibleAt(
	publishedAt: Date | string | null | undefined,
	now: Date = new Date(),
): boolean {
	if (publishedAt == null) return true;
	const date = publishedAt instanceof Date ? publishedAt : new Date(publishedAt);
	return Number.isFinite(date.getTime()) && date.getTime() <= now.getTime();
}

export function isPublishedProduct(
	record: { isPublished: boolean } & DateVisibility,
	now: Date = new Date(),
): boolean {
	return record.isPublished && isVisibleAt(record.publishedAt, now);
}

export function isPublishedPost(
	record: { status: "draft" | "published" | "archived" } & DateVisibility,
	now: Date = new Date(),
): boolean {
	return record.status === "published" && isVisibleAt(record.publishedAt, now);
}

export function isPublishedPage(
	record: { isPublished: boolean } & DateVisibility,
	now: Date = new Date(),
): boolean {
	return record.isPublished && isVisibleAt(record.publishedAt, now);
}

export function isPublishedBrand(
	record: { isPublished: boolean } & DateVisibility,
	now: Date = new Date(),
): boolean {
	return record.isPublished && isVisibleAt(record.publishedAt, now);
}

export function publishedProductCondition(now: Date = new Date()): SQL {
	const schedule = or(isNull(products.publishedAt), lte(products.publishedAt, now));
	return and(eq(products.isPublished, true), schedule)!;
}

export function publishedPostCondition(now: Date = new Date()): SQL {
	const schedule = or(isNull(posts.publishedAt), lte(posts.publishedAt, now));
	return and(eq(posts.status, "published"), schedule)!;
}

export function publishedPageCondition(now: Date = new Date()): SQL {
	const schedule = or(isNull(pages.publishedAt), lte(pages.publishedAt, now));
	return and(eq(pages.isPublished, true), schedule)!;
}

export function publishedBrandCondition(now: Date = new Date()): SQL {
	const schedule = or(isNull(brands.publishedAt), lte(brands.publishedAt, now));
	return and(eq(brands.isPublished, true), schedule)!;
}

export interface PublicCategorySummary {
	id: string;
	name: string;
	slug: string;
	description: string | null;
}

export function publicCategorySummary(
	category:
		| {
				id: string;
				name: string;
				slug: string;
				description: string | null;
				isPublished: boolean;
		  }
		| null
		| undefined,
): PublicCategorySummary | null {
	if (!category?.isPublished) return null;
	return {
		id: category.id,
		name: category.name,
		slug: category.slug,
		description: category.description,
	};
}

export interface PublicBrandSummary {
	id: string;
	name: string;
	slug: string;
	description: string | null;
	logoUrl: string | null;
	logoAlt: string | null;
	website: string | null;
}

export function publicBrandSummary(
	brand:
		| {
				id: string;
				name: string;
				slug: string;
				description: string | null;
				logoUrl: string | null;
				logoAlt: string | null;
				website: string | null;
				isPublished: boolean;
				publishedAt?: Date | null;
		  }
		| null
		| undefined,
	now: Date = new Date(),
): PublicBrandSummary | null {
	if (!brand?.isPublished) return null;
	if (!isVisibleAt(brand.publishedAt, now)) return null;
	return {
		id: brand.id,
		name: brand.name,
		slug: brand.slug,
		description: brand.description,
		logoUrl: brand.logoUrl,
		logoAlt: brand.logoAlt,
		website: brand.website,
	};
}
