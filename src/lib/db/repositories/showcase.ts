import { and, asc, eq, isNull, lte, or } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { cctvPackages, heroSlides } from "../schema/index.ts";
import { normalizeCctvItems } from "../../content/cctv-items.ts";

export type CctvPackageRow = typeof cctvPackages.$inferSelect;
export type HeroSlideRow = typeof heroSlides.$inferSelect;

function clampLimit(limit: number, fallback: number): number {
	const value = Math.trunc(limit);
	if (!Number.isFinite(value)) return fallback;
	return Math.min(50, Math.max(1, value || fallback));
}

export async function listPublishedCctvPackages(
	limit = 20,
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<CctvPackageRow[]> {
	const safeLimit = clampLimit(limit, 20);
	const rows = await db
		.select()
		.from(cctvPackages)
		.where(
			and(
				eq(cctvPackages.isPublished, true),
				or(isNull(cctvPackages.publishedAt), lte(cctvPackages.publishedAt, now)),
			),
		)
		.orderBy(asc(cctvPackages.displayOrder), asc(cctvPackages.name))
		.limit(safeLimit);
	return rows.map((row) => ({
		...row,
		items: normalizeCctvItems(row.items),
	}));
}

export async function listPublishedHeroSlides(
	limit = 10,
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<HeroSlideRow[]> {
	const safeLimit = clampLimit(limit, 10);
	return db
		.select()
		.from(heroSlides)
		.where(
			and(
				eq(heroSlides.isPublished, true),
				eq(heroSlides.isActive, true),
				or(isNull(heroSlides.publishedAt), lte(heroSlides.publishedAt, now)),
			),
		)
		.orderBy(asc(heroSlides.displayOrder), asc(heroSlides.headline))
		.limit(safeLimit);
}
