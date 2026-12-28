import { copyFile, mkdir, readFile, stat } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { eq } from "drizzle-orm";
import { getDb } from "../src/lib/db/client.ts";
import {
	authors,
	brands,
	categories,
	cctvPackages,
	heroSlides,
	pages,
	postTags,
	posts,	productImages,
	products,
	siteSettings,	tags,
} from "../src/lib/db/schema/index.ts";

const sourcePath = resolve(process.env.EMDASH_IMPORT_SOURCE ?? "data.db");
const uploadRoot = resolve(process.env.EMDASH_IMPORT_UPLOADS ?? "uploads");
const mediaRoot = resolve(process.env.MEDIA_STORAGE_DIR ?? "media-library");
const apply = process.argv.includes("--apply");
const sourceBackup = `${sourcePath}.import-backup-${new Date().toISOString().replaceAll(/[:.]/g, "-")}`;

type Row = Record<string, unknown>;
const db = new DatabaseSync(sourcePath, { readOnly: true });
const rows = (table: string): Row[] => db.prepare(`SELECT * FROM "${table.replaceAll('"', '""')}"`).all() as Row[];
const count = (table: string) => Number(db.prepare(`SELECT count(*) AS count FROM "${table}"`).get()?.count ?? 0);
const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const bool = (value: unknown): boolean => value === true || value === 1 || value === "1" || value === "true";
const date = (value: unknown): Date | null => { const parsed = text(value); if (!parsed) return null; const result = new Date(parsed); return Number.isNaN(result.getTime()) ? null : result; };
const json = (value: unknown): unknown => { if (value == null) return null; if (typeof value !== "string") return value; try { return JSON.parse(value); } catch { return null; } };
const published = (row: Row): boolean => text(row.status) === "published" && !row.deleted_at && (!row.scheduled_at || (date(row.scheduled_at)?.getTime() ?? Infinity) <= Date.now());
const id = (value: unknown): string => text(value) ?? randomUUID();
const slug = (value: unknown, fallback: string): string => text(value) ?? (fallback.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || randomUUID());
const body = (value: unknown): unknown[] => { const parsed = json(value); return Array.isArray(parsed) ? parsed : []; };

function mediaId(value: unknown): string | null {
	const parsed = json(value);
	if (typeof parsed === "string") return parsed;
	if (parsed && typeof parsed === "object") {
		const row = parsed as Row;
		return text(row.id) ?? text(row.mediaId) ?? text(row.media_id) ?? text(row.storageKey) ?? text(row.storage_key);
	}
	return null;
}

const mediaRows = new Map(rows("media").map((row) => [id(row.id), row]));
const copiedMedia = new Map<string, string>();
async function publicMedia(value: unknown): Promise<string | null> {
	const key = mediaId(value);
	if (!key) return null;
	if (copiedMedia.has(key)) return copiedMedia.get(key)!;
	const media = mediaRows.get(key) ?? [...mediaRows.values()].find((row) => row.storage_key === key);
	if (!media) return null;
	const storageKey = text(media.storage_key);
	if (!storageKey) return null;
	const source = resolve(uploadRoot, storageKey);
	try { await stat(source); } catch { return null; }
	const extension = extname(text(media.filename) ?? storageKey).toLowerCase() || ".bin";
	const targetName = `${key.replace(/[^a-zA-Z0-9_-]/g, "") || randomUUID()}${extension}`;
	const target = join(mediaRoot, targetName);
	await mkdir(mediaRoot, { recursive: true });
	try { await copyFile(source, target); } catch { return null; }
	const url = `/media/${encodeURIComponent(targetName)}`;
	copiedMedia.set(key, url);
	return url;
}

const tableCounts = ["ec_products", "ec_posts", "ec_pages", "ec_brands", "ec_cctv_packages", "ec_hero_slides", "taxonomies", "content_taxonomies", "media"]
	.map((table) => `${table}=${count(table)}`).join(" ");
console.log(`Source: ${sourcePath}`);
console.log(`Rows: ${tableCounts}`);
console.log(`Mode: ${apply ? "APPLY" : "DRY-RUN"}`);
if (!apply) { console.log("No database writes. Run with --apply after reviewing source and backup plan."); process.exit(0); }
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for --apply.");
await copyFile(sourcePath, sourceBackup);
console.log(`Source backup: ${sourceBackup}`);

const categoryRows = rows("taxonomies");
const taxonomyMap = new Map(categoryRows.map((row) => [id(row.id), row]));
const categoryIds = new Map<string, string>();
const dbx = getDb();
await dbx.transaction(async (tx) => {
	for (const row of categoryRows) {
		const name = text(row.label) ?? text(row.name); const rowSlug = text(row.slug); if (!name || !rowSlug) continue;
		const usedBy = rows("content_taxonomies").filter((link) => link.taxonomy_id === row.id).map((link) => link.collection);
		const kind = usedBy.some((collection) => collection === "ec_products") ? "product" : "post";
		const categoryId = id(row.id); categoryIds.set(categoryId, categoryId);
		await tx.insert(categories).values({ id: categoryId, kind, name, slug: rowSlug, description: text(row.description), isPublished: true }).onConflictDoNothing();
	}
	for (const row of rows("ec_brands")) {
		await tx.insert(brands).values({ id: id(row.id), name: text(row.name) ?? "", slug: slug(row.slug, text(row.name) ?? id(row.id)), description: text(row.description), logoUrl: await publicMedia(row.logo), logoAlt: text(row.name), website: text(row.website), isPublished: published(row), publishedAt: date(row.published_at) }).onConflictDoNothing();
	}
	for (const row of rows("_emdash_bylines")) {
		await tx.insert(authors).values({ id: id(row.id), slug: slug(row.slug, text(row.display_name) ?? id(row.id)), displayName: text(row.display_name) ?? "", bio: text(row.bio), avatarUrl: await publicMedia(row.avatar_media_id) }).onConflictDoNothing();
	}
	const productLinks = rows("content_taxonomies");
	for (const row of rows("ec_products")) {
		const productId = id(row.id); const productName = text(row.title) ?? ""; const link = productLinks.find((item) => item.collection === "ec_products" && item.entry_id === row.id);
		const categoryId = link ? categoryIds.get(id(link.taxonomy_id)) ?? null : null;
		await tx.insert(products).values({ id: productId, name: productName, slug: slug(row.slug, productName), excerpt: text(row.excerpt), description: body(row.description), sku: text(row.sku), price: typeof row.price === "number" ? row.price : null, currency: text(row.currency), stock: typeof row.stock === "number" ? Math.trunc(row.stock) : null, availability: text(row.availability), specifications: (json(row.specifications) as Array<{label:string;value:string}> | null), shopeeUrl: text(row.shopee_url), tokopediaUrl: text(row.tokopedia_url), featured: bool(row.featured), isPublished: published(row), categoryId, brandId: null, seoTitle: null, seoDescription: null, canonicalUrl: null, noindex: false, publishedAt: date(row.published_at) }).onConflictDoNothing();
		const imageUrl = await publicMedia(row.featured_image); if (imageUrl) await tx.insert(productImages).values({ id: randomUUID(), productId, url: imageUrl, alt: productName, sortOrder: 0 }).onConflictDoNothing();
	}
	for (const row of rows("ec_posts")) {
		const postId = id(row.id); const title = text(row.title) ?? ""; const link = productLinks.find((item) => item.collection === "ec_posts" && item.entry_id === row.id); const categoryId = link ? categoryIds.get(id(link.taxonomy_id)) ?? null : null;
		await tx.insert(posts).values({ id: postId, title, slug: slug(row.slug, title), excerpt: text(row.excerpt), body: body(row.content), authorId: text(row.primary_byline_id), authorRole: null, categoryId, featuredImageUrl: await publicMedia(row.featured_image), featuredImageAlt: title, status: published(row) ? "published" : "draft", publishedAt: date(row.published_at) }).onConflictDoNothing();
	}
	for (const row of rows("ec_pages")) await tx.insert(pages).values({ id: id(row.id), title: text(row.title) ?? "", slug: slug(row.slug, text(row.title) ?? id(row.id)), body: body(row.content), isPublished: published(row), publishedAt: date(row.published_at) }).onConflictDoNothing();
	for (const row of rows("ec_cctv_packages")) await tx.insert(cctvPackages).values({ id: id(row.id), name: text(row.name) ?? "", description: text(row.description) ?? "", imageUrl: await publicMedia(row.featured_image), imageAlt: text(row.name), price: typeof row.price === "number" ? row.price : null, items: (json(row.items) as string[] | null) ?? [], installationIncluded: bool(row.installation_included), displayOrder: typeof row.display_order === "number" ? Math.trunc(row.display_order) : 0, isPublished: published(row), publishedAt: date(row.published_at) }).onConflictDoNothing();
	for (const row of rows("ec_hero_slides")) await tx.insert(heroSlides).values({ id: id(row.id), headline: text(row.headline) ?? "", badge: text(row.badge), subheadline: text(row.subheadline), backgroundImageUrl: await publicMedia(row.background_image), backgroundImageAlt: text(row.headline), ctaText: text(row.cta_text), ctaLink: text(row.cta_link), displayOrder: typeof row.display_order === "number" ? Math.trunc(row.display_order) : 0, isActive: bool(row.is_active), isPublished: published(row), publishedAt: date(row.published_at) }).onConflictDoNothing();
	const settingsTitle = json(rows("options").find((row) => row.name === "site:title")?.value); const settingsTagline = json(rows("options").find((row) => row.name === "site:tagline")?.value);
	await tx.insert(siteSettings).values({ id: "default", title: typeof settingsTitle === "string" ? settingsTitle : "ASATECHID", tagline: typeof settingsTagline === "string" ? settingsTagline : null, url: process.env.SITE_URL ?? null }).onConflictDoNothing();
});
console.log(`Imported. Media copied: ${copiedMedia.size}`);
