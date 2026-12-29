import { randomUUID } from "node:crypto";
import { asc, desc, eq, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import { cctvPackages, heroSlides } from "../../schema/index.ts";
import { buildPage } from "../pagination.ts";
import { normalizeCctvItems } from "../../../content/cctv-items.ts";
import type {
	AdminCctvPackageInput,
	AdminHeroSlideInput,
	AdminShowcaseListQuery,
} from "../../../api/admin-showcase.ts";

export type AdminHeroSlideRow = typeof heroSlides.$inferSelect;
export type AdminCctvPackageRow = typeof cctvPackages.$inferSelect;

export async function listAdminHeroSlides(
	query: AdminShowcaseListQuery,
	db: Database = getDb(),
) {
	const filters: SQL[] = [];
	if (typeof query.published === "boolean") {
		filters.push(eq(heroSlides.isPublished, query.published));
	}
	const rows = await db
		.select()
		.from(heroSlides)
		.where(filters.length > 0 ? filters[0] : undefined)
		.orderBy(asc(heroSlides.displayOrder), desc(heroSlides.updatedAt))
		.limit(query.limit + 1)
		.offset(query.offset);
	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminHeroSlideById(
	id: string,
	db: Database = getDb(),
): Promise<AdminHeroSlideRow | null> {
	if (!id) return null;
	const [row] = await db
		.select()
		.from(heroSlides)
		.where(eq(heroSlides.id, id))
		.limit(1);
	return row ?? null;
}

export async function createAdminHeroSlide(
	input: AdminHeroSlideInput,
	db: Database = getDb(),
): Promise<AdminHeroSlideRow> {
	const now = new Date();
	const [row] = await db
		.insert(heroSlides)
		.values({
			id: randomUUID(),
			headline: input.headline,
			badge: input.badge,
			subheadline: input.subheadline,
			backgroundImageUrl: input.backgroundImageUrl,
			backgroundImageAlt: input.backgroundImageAlt,
			ctaText: input.ctaText,
			ctaLink: input.ctaLink,
			displayOrder: input.displayOrder,
			isActive: input.isActive,
			isPublished: input.isPublished,
			publishedAt: input.publishedAt ?? null,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	return row;
}

export async function updateAdminHeroSlide(
	id: string,
	input: AdminHeroSlideInput,
	db: Database = getDb(),
): Promise<AdminHeroSlideRow | null> {
	const [row] = await db
		.update(heroSlides)
		.set({
			headline: input.headline,
			badge: input.badge,
			subheadline: input.subheadline,
			backgroundImageUrl: input.backgroundImageUrl,
			backgroundImageAlt: input.backgroundImageAlt,
			ctaText: input.ctaText,
			ctaLink: input.ctaLink,
			displayOrder: input.displayOrder,
			isActive: input.isActive,
			isPublished: input.isPublished,
			publishedAt: input.publishedAt ?? null,
			updatedAt: new Date(),
		})
		.where(eq(heroSlides.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminHeroSlide(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(heroSlides)
		.where(eq(heroSlides.id, id))
		.returning({ id: heroSlides.id });
	return Boolean(row);
}

export async function listAdminCctvPackages(
	query: AdminShowcaseListQuery,
	db: Database = getDb(),
) {
	const filters: SQL[] = [];
	if (typeof query.published === "boolean") {
		filters.push(eq(cctvPackages.isPublished, query.published));
	}
	const rows = await db
		.select()
		.from(cctvPackages)
		.where(filters.length > 0 ? filters[0] : undefined)
		.orderBy(asc(cctvPackages.displayOrder), desc(cctvPackages.updatedAt))
		.limit(query.limit + 1)
		.offset(query.offset);
	const page = buildPage(rows, query.limit, query.offset);
	return {
		...page,
		items: page.items.map((row) => ({
			...row,
			items: normalizeCctvItems(row.items),
		})),
	};
}

export async function getAdminCctvPackageById(
	id: string,
	db: Database = getDb(),
): Promise<AdminCctvPackageRow | null> {
	if (!id) return null;
	const [row] = await db
		.select()
		.from(cctvPackages)
		.where(eq(cctvPackages.id, id))
		.limit(1);
	return row ?? null;
}

export async function createAdminCctvPackage(
	input: AdminCctvPackageInput,
	db: Database = getDb(),
): Promise<AdminCctvPackageRow> {
	const now = new Date();
	const [row] = await db
		.insert(cctvPackages)
		.values({
			id: randomUUID(),
			name: input.name,
			description: input.description,
			imageUrl: input.imageUrl,
			imageAlt: input.imageAlt,
			price: input.price,
			items: input.items,
			installationIncluded: input.installationIncluded,
			displayOrder: input.displayOrder,
			isPublished: input.isPublished,
			publishedAt: input.publishedAt ?? null,
			createdAt: now,
			updatedAt: now,
		})
		.returning();
	return row;
}

export async function updateAdminCctvPackage(
	id: string,
	input: AdminCctvPackageInput,
	db: Database = getDb(),
): Promise<AdminCctvPackageRow | null> {
	const [row] = await db
		.update(cctvPackages)
		.set({
			name: input.name,
			description: input.description,
			imageUrl: input.imageUrl,
			imageAlt: input.imageAlt,
			price: input.price,
			items: input.items,
			installationIncluded: input.installationIncluded,
			displayOrder: input.displayOrder,
			isPublished: input.isPublished,
			publishedAt: input.publishedAt ?? null,
			updatedAt: new Date(),
		})
		.where(eq(cctvPackages.id, id))
		.returning();
	return row ?? null;
}

export async function deleteAdminCctvPackage(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(cctvPackages)
		.where(eq(cctvPackages.id, id))
		.returning({ id: cctvPackages.id });
	return Boolean(row);
}
