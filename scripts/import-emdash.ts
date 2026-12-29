import { copyFile, mkdir, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../src/lib/db/client.ts";
import { canonicalMediaUrl, mediaUrlForName } from "../src/lib/api/admin-media.ts";
import { normalizeCctvItems } from "../src/lib/content/cctv-items.ts";
import {
	authors,
	brands,
	categories,
	cctvPackages,
	heroSlides,
	pages,
	postRelated,
	postTags,
	posts,
	productImages,
	productRelated,
	products,
	siteSettings,
	tags,
} from "../src/lib/db/schema/index.ts";

const sourcePath = resolve(process.env.EMDASH_IMPORT_SOURCE ?? "data.db");
const uploadRoot = resolve(process.env.EMDASH_IMPORT_UPLOADS ?? "uploads");
const mediaRoot = resolve(process.env.MEDIA_STORAGE_DIR ?? "media-library");
const apply = process.argv.includes("--apply");
const sourceBackup = `${sourcePath}.import-backup-${new Date().toISOString().replaceAll(/[:.]/g, "-")}`;

type Row = Record<string, unknown>;
const sqlite = new DatabaseSync(sourcePath, { readOnly: true });
const rows = (table: string): Row[] => {
	try {
		return sqlite.prepare(`SELECT * FROM "${table.replaceAll('"', '""')}"`).all() as Row[];
	} catch {
		return [];
	}
};
const count = (table: string) => {
	try {
		return Number(sqlite.prepare(`SELECT count(*) AS count FROM "${table}"`).get()?.count ?? 0);
	} catch {
		return 0;
	}
};
const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const number = (value: unknown): number | null => {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string" && value.trim()) {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) return parsed;
	}
	return null;
};
const bool = (value: unknown): boolean => value === true || value === 1 || value === "1" || value === "true";
const date = (value: unknown): Date | null => {
	const parsed = text(value);
	if (!parsed) return null;
	const result = new Date(parsed);
	return Number.isNaN(result.getTime()) ? null : result;
};
const json = (value: unknown): unknown => {
	if (value == null) return null;
	if (typeof value !== "string") return value;
	const trimmed = value.trim();
	if (!trimmed) return null;
	try {
		return JSON.parse(trimmed);
	} catch {
		return value;
	}
};
const body = (value: unknown): unknown[] => {
	const parsed = json(value);
	return Array.isArray(parsed) ? parsed : [];
};
const published = (row: Row): boolean => {
	if (text(row.status) !== "published" || row.deleted_at) return false;
	const scheduled = date(row.scheduled_at);
	return !scheduled || scheduled.getTime() <= Date.now();
};
const id = (value: unknown): string => text(value) ?? randomUUID();
const slug = (value: unknown, fallback: string): string =>
	text(value) ?? (fallback.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || randomUUID());
const collectionSlug = (value: unknown): string | null => {
	const raw = text(value);
	if (!raw) return null;
	return raw.startsWith("ec_") ? raw.slice(3) : raw;
};

function parseSpecifications(value: unknown): Array<{ label: string; value: string }> | null {
	const parsed = json(value);
	if (!Array.isArray(parsed)) return null;
	const result: Array<{ label: string; value: string }> = [];
	for (const entry of parsed) {
		if (!entry || typeof entry !== "object") continue;
		const record = entry as Row;
		const label = text(record.label);
		const itemValue = text(record.value);
		if (label && itemValue) result.push({ label, value: itemValue });
	}
	return result.length > 0 ? result : null;
}

// ---------------------------------------------------------------------------
// Media: copy files from EmDash uploads/ into the persistent media library and
// emit extensionless public URLs.
// ---------------------------------------------------------------------------
const mediaRows = rows("media");
const mediaById = new Map<string, Row>();
const mediaByStorageKey = new Map<string, Row>();
for (const media of mediaRows) {
	const rowId = text(media.id);
	if (rowId) mediaById.set(rowId, media);
	const storageKey = text(media.storage_key);
	if (storageKey) mediaByStorageKey.set(storageKey, media);
}
const copiedMedia = new Map<string, string>();
const MEDIA_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif"]);

function decodeMediaValue(value: unknown): unknown {
	if (typeof value !== "string") return value;
	const trimmed = value.trim();
	if (!trimmed) return null;
	if (trimmed.startsWith("{") || trimmed.startsWith("[") || trimmed.startsWith('"')) {
		try {
			return JSON.parse(trimmed);
		} catch {
			return trimmed;
		}
	}
	return trimmed;
}

function directMediaUrl(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (/^https?:\/\//i.test(trimmed)) return trimmed;
	if (trimmed.startsWith("/")) {
		return trimmed.startsWith("/media/") ? canonicalMediaUrl(trimmed) : trimmed;
	}
	return null;
}

function mediaKeyFromParsed(parsed: unknown): string | null {
	if (typeof parsed === "string") return directMediaUrl(parsed) ? null : parsed;
	if (!parsed || typeof parsed !== "object") return null;
	const record = parsed as Row;
	return (
		text(record.id) ??
		text(record.mediaId) ??
		text(record.media_id) ??
		text(record.storageKey) ??
		text(record.storage_key) ??
		null
	);
}

async function publicMedia(value: unknown): Promise<string | null> {
	const parsed = decodeMediaValue(value);
	if (!parsed) return null;
	if (typeof parsed === "string") {
		const direct = directMediaUrl(parsed);
		if (direct) return direct;
	}
	if (parsed && typeof parsed === "object") {
		const record = parsed as Row;
		const direct = directMediaUrl(record.src) ?? directMediaUrl(record.url);
		if (direct) return direct;
	}
	const key = mediaKeyFromParsed(parsed);
	if (!key) return null;
	if (copiedMedia.has(key)) return copiedMedia.get(key)!;
	const media = mediaById.get(key) ?? mediaByStorageKey.get(key);
	if (!media) return null;
	const storageKey = text(media.storage_key);
	if (!storageKey) return null;
	const extension = (extname(text(media.filename) ?? storageKey).toLowerCase().replace(/^\./, "") || "");
	if (!MEDIA_EXTENSIONS.has(extension)) return null;
	const source = resolve(uploadRoot, storageKey);
	let sourceExists = true;
	try {
		await stat(source);
	} catch {
		sourceExists = false;
	}
	const targetName = `${key.replace(/[^a-zA-Z0-9_-]/g, "") || randomUUID()}.${extension}`;
	const target = join(mediaRoot, targetName);
	if (apply) {
		if (sourceExists) {
			await mkdir(mediaRoot, { recursive: true });
			try {
				await copyFile(source, target);
			} catch {
				return null;
			}
		} else {
			try {
				await stat(target);
			} catch {
				return null;
			}
		}
	} else if (!sourceExists) {
		try {
			await stat(target);
		} catch {
			return null;
		}
	}
	const url = mediaUrlForName(targetName);
	copiedMedia.set(key, url);
	return url;
}

// ---------------------------------------------------------------------------
// Source inventory and mapping (reference edges + taxonomies).
// ---------------------------------------------------------------------------
const tableCounts = [
	"ec_products",
	"ec_posts",
	"ec_pages",
	"ec_brands",
	"ec_cctv_packages",
	"ec_hero_slides",
	"taxonomies",
	"content_taxonomies",
	"_emdash_content_references",
	"_emdash_bylines",
	"media",
]
	.map((table) => `${table}=${count(table)}`)
	.join(" ");
console.log(`Source: ${sourcePath}`);
console.log(`Rows: ${tableCounts}`);
console.log(`Mode: ${apply ? "APPLY (upsert/resync)" : "DRY-RUN"}`);

const productRows = rows("ec_products");
const postRows = rows("ec_posts");
const pageRows = rows("ec_pages");
const brandRows = rows("ec_brands");
const cctvRows = rows("ec_cctv_packages");
const heroRows = rows("ec_hero_slides");
const bylineRows = rows("_emdash_bylines");
const contentBylineRows = rows("_emdash_content_bylines");
const taxonomyRows = rows("taxonomies");
const taxonomyDefs = rows("_emdash_taxonomy_defs");
const contentTaxonomyRows = rows("content_taxonomies");
const relationRows = rows("_emdash_relations");
const referenceRows = rows("_emdash_content_references");

const groupKey = (row: Row): string => text(row.translation_group) ?? id(row.id);

function addGroupAliases<T>(map: Map<string, T>, row: Row, value: T) {
	const rowId = id(row.id);
	const group = text(row.translation_group);
	map.set(rowId, value);
	if (group) map.set(group, value);
}

const productIdByGroup = new Map<string, string>();
const postIdByGroup = new Map<string, string>();
const brandIdByGroup = new Map<string, string>();
for (const row of productRows) addGroupAliases(productIdByGroup, row, id(row.id));
for (const row of postRows) addGroupAliases(postIdByGroup, row, id(row.id));
for (const row of brandRows) addGroupAliases(brandIdByGroup, row, id(row.id));

// Relation metadata keyed by relation id.
const relationById = new Map<string, Row>();
for (const relation of relationRows) {
	const relationId = text(relation.id);
	if (relationId) relationById.set(relationId, relation);
}
const brandByProductId = new Map<string, string>();
const productRelatedEdges: Array<{ parentId: string; childId: string; sortOrder: number }> = [];
const postRelatedEdges: Array<{ parentId: string; childId: string; sortOrder: number }> = [];
let brandEdgesMatched = 0;
let brandEdgesUnmatched = 0;
let postRelatedEdgesMatched = 0;
let postRelatedEdgesUnmatched = 0;
let unknownReferenceEdges = 0;
const unmatchedEdgeSamples: string[] = [];

function noteUnmatchedEdge(
	relationSlug: string,
	parentMatched: boolean,
	childMatched: boolean,
): void {
	if (unmatchedEdgeSamples.length >= 5) return;
	unmatchedEdgeSamples.push(
		`${relationSlug || "(tanpa-slug)"} parent=${parentMatched ? "ok" : "missing"} child=${childMatched ? "ok" : "missing"}`,
	);
}

for (const edge of referenceRows) {
	const relation = relationById.get(text(edge.relation_id) ?? "");
	if (!relation) {
		unknownReferenceEdges += 1;
		continue;
	}
	const slugValue = text(relation.slug) ?? "";
	const parentCollection = collectionSlug(relation.parent_collection);
	const childCollection = collectionSlug(relation.child_collection);
	const parentGroup = text(edge.parent_group);
	const childGroup = text(edge.child_group);
	if (!parentGroup || !childGroup) {
		unknownReferenceEdges += 1;
		continue;
	}
	const sortOrder = number(edge.sort_order) ?? 0;

	if (
		slugValue === "products_brand" ||
		(parentCollection === "products" && childCollection === "brands")
	) {
		const productId = productIdByGroup.get(parentGroup);
		const brandId = brandIdByGroup.get(childGroup);
		if (productId && brandId) {
			brandEdgesMatched += 1;
			if (!brandByProductId.has(productId)) {
				brandByProductId.set(productId, brandId);
			}
		} else {
			brandEdgesUnmatched += 1;
			noteUnmatchedEdge(slugValue, Boolean(productId), Boolean(brandId));
		}
		continue;
	}

	if (
		slugValue === "products_related_products" ||
		(parentCollection === "products" &&
			childCollection === "products" &&
			slugValue !== "products_brand")
	) {
		const parentId = productIdByGroup.get(parentGroup);
		const childId = productIdByGroup.get(childGroup);
		if (parentId && childId && parentId !== childId) {
			productRelatedEdges.push({ parentId, childId, sortOrder });
		} else if (!parentId || !childId) {
			noteUnmatchedEdge(slugValue, Boolean(parentId), Boolean(childId));
		}
		continue;
	}

	if (
		slugValue === "posts_related_posts" ||
		(parentCollection === "posts" && childCollection === "posts")
	) {
		const parentId = postIdByGroup.get(parentGroup);
		const childId = postIdByGroup.get(childGroup);
		if (parentId && childId && parentId !== childId) {
			postRelatedEdges.push({ parentId, childId, sortOrder });
			postRelatedEdgesMatched += 1;
		} else if (!parentId || !childId) {
			postRelatedEdgesUnmatched += 1;
			noteUnmatchedEdge(slugValue, Boolean(parentId), Boolean(childId));
		}
		continue;
	}
	unknownReferenceEdges += 1;
}
productRelatedEdges.sort((a, b) => a.sortOrder - b.sortOrder);
postRelatedEdges.sort((a, b) => a.sortOrder - b.sortOrder);

const publishedSummary = [
	`products=${productRows.filter(published).length}/${productRows.length}`,
	`posts=${postRows.filter(published).length}/${postRows.length}`,
	`pages=${pageRows.filter(published).length}/${pageRows.length}`,
	`brands=${brandRows.filter(published).length}/${brandRows.length}`,
	`cctv=${cctvRows.filter(published).length}/${cctvRows.length}`,
	`hero=${heroRows.filter(published).length}/${heroRows.length}`,
].join(" ");
console.log(`Published: ${publishedSummary}`);
console.log(
	`Reference edges: brand=${brandEdgesMatched} matched${
		brandEdgesUnmatched ? ` (${brandEdgesUnmatched} unmatched)` : ""
	} productRelated=${productRelatedEdges.length} postRelated=${postRelatedEdges.length}${
		postRelatedEdgesUnmatched ? ` (${postRelatedEdgesUnmatched} unmatched)` : ""
	}${unknownReferenceEdges ? ` unknown=${unknownReferenceEdges}` : ""}`,
);
if (unmatchedEdgeSamples.length > 0) {
	console.log(`Unmatched edge samples: ${unmatchedEdgeSamples.join("; ")}`);
}

type TermKind = "product_category" | "post_category" | "tag";
interface SourceTerm {
	rowId: string;
	group: string;
	name: string;
	slug: string;
	label: string;
	kind: TermKind;
	description: string | null;
}

const defByKey = new Map<string, Row>();
for (const def of taxonomyDefs) {
	for (const key of [text(def.name), text(def.slug), text(def.id)]) {
		if (key) defByKey.set(key, def);
	}
}

function parseCollections(value: unknown): string[] {
	try {
		const parsed = typeof value === "string" ? JSON.parse(value) : value;
		return Array.isArray(parsed)
			? parsed.map(collectionSlug).filter((entry): entry is string => Boolean(entry))
			: [];
	} catch {
		return [];
	}
}

const termUsages = new Map<string, Set<string>>();
for (const link of contentTaxonomyRows) {
	const taxonomyId = text(link.taxonomy_id);
	const collection = collectionSlug(link.collection);
	if (!taxonomyId || !collection) continue;
	const set = termUsages.get(taxonomyId) ?? new Set<string>();
	set.add(collection);
	termUsages.set(taxonomyId, set);
}

function classifyTerm(row: Row): TermKind {
	const name = text(row.name) ?? "";
	const def = defByKey.get(name) ?? defByKey.get(text(row.slug) ?? "");
	const defName = text(def?.name) ?? text(def?.slug) ?? "";
	const collections = parseCollections(def?.collections ?? null);
	if (name === "tag" || name === "tag_article" || defName === "tag") return "tag";
	if (name === "product_category" || collections.includes("products")) return "product_category";
	if (name === "category" || collections.includes("posts")) return "post_category";
	const group = text(row.translation_group) ?? id(row.id);
	const used = termUsages.get(group) ?? termUsages.get(id(row.id)) ?? new Set<string>();
	if (used.has("products")) return "product_category";
	if (used.has("posts")) return "post_category";
	return "post_category";
}

const seenTermGroups = new Set<string>();
const sourceTerms: SourceTerm[] = [];
for (const row of taxonomyRows) {
	const rowId = id(row.id);
	const group = text(row.translation_group) ?? rowId;
	const dedupeKey = `${group}:${text(row.name) ?? ""}`;
	if (seenTermGroups.has(dedupeKey)) continue;
	seenTermGroups.add(dedupeKey);
	const label = text(row.label) ?? text(row.slug) ?? rowId;
	const termSlug = text(row.slug) ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
	if (!termSlug) continue;
	const data = json(row.data);
	const description =
		data && typeof data === "object" && !Array.isArray(data)
			? text((data as Row).description)
			: null;
	sourceTerms.push({
		rowId,
		group,
		name: text(row.name) ?? "",
		slug: termSlug,
		label,
		kind: classifyTerm(row),
		description,
	});
}

// Map every source taxonomy row id / translation group to the custom record.
const termByKey = new Map<string, { kind: TermKind; targetId: string }>();
const contentLinkKey = (collection: string, entryId: string) => `${collection}:${entryId}`;
const linksByEntry = new Map<string, Array<{ taxonomyId: string; collection: string }>>();
for (const link of contentTaxonomyRows) {
	if (link.deleted_at) continue;
	const entryId = text(link.entry_id);
	const taxonomyId = text(link.taxonomy_id);
	const collection = collectionSlug(link.collection);
	if (!entryId || !taxonomyId || !collection) continue;
	const key = contentLinkKey(collection, entryId);
	const list = linksByEntry.get(key) ?? [];
	list.push({ taxonomyId, collection });
	linksByEntry.set(key, list);
}

function linkedTerms(collection: "products" | "posts", row: Row): Array<{ kind: TermKind; targetId: string }> {
	const rawId = id(row.id);
	const group = groupKey(row);
	const keys = [contentLinkKey(collection, group)];
	if (rawId !== group) keys.push(contentLinkKey(collection, rawId));
	const result: Array<{ kind: TermKind; targetId: string }> = [];
	const seen = new Set<string>();
	for (const key of keys) {
		for (const link of linksByEntry.get(key) ?? []) {
			const term = termByKey.get(link.taxonomyId);
			if (!term) continue;
			const dedupe = `${term.kind}:${term.targetId}`;
			if (seen.has(dedupe)) continue;
			seen.add(dedupe);
			result.push(term);
		}
	}
	return result;
}

// ---------------------------------------------------------------------------
// Apply: categories/terms, authors, brands, products, posts, pages, showcase.
// ---------------------------------------------------------------------------
if (!apply) {
	console.log("No database writes. Run with --apply after reviewing source and backup plan.");
	process.exit(0);
}
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for --apply.");
await copyFile(sourcePath, sourceBackup);
console.log(`Source backup: ${sourceBackup}`);
console.log("APPLY upserts imported records from the EmDash source. Avoid running it after editing these records in admin.");

const dbx = getDb();
let importedCounts = {
	categories: 0,
	tags: 0,
	brands: 0,
	products: 0,
	productImages: 0,
	productRelated: 0,
	posts: 0,
	postTags: 0,
	postRelated: 0,
	pages: 0,
	cctvPackages: 0,
	heroSlides: 0,
	authors: 0,
	mediaUrls: 0,
};

await dbx.transaction(async (tx) => {
	// 1. Categories and tags.
	for (const term of sourceTerms) {
		const now = new Date();
		if (term.kind === "tag") {
			const existingBySlug = (
				await tx.select({ id: tags.id }).from(tags).where(eq(tags.slug, term.slug)).limit(1)
			)[0];
			const existingById = (
				await tx.select({ id: tags.id }).from(tags).where(eq(tags.id, term.rowId)).limit(1)
			)[0];
			const targetId = existingBySlug?.id ?? existingById?.id ?? term.rowId;
			if (existingBySlug || existingById) {
				await tx.update(tags).set({ name: term.label, slug: term.slug }).where(eq(tags.id, targetId));
			} else {
				await tx
					.insert(tags)
					.values({ id: targetId, name: term.label, slug: term.slug })
					.onConflictDoUpdate({ target: tags.id, set: { name: term.label, slug: term.slug } });
			}
			termByKey.set(term.rowId, { kind: "tag", targetId });
			termByKey.set(term.group, { kind: "tag", targetId });
			importedCounts.tags += 1;
			continue;
		}

		const kind = term.kind === "product_category" ? "product" : "post";
		const existingBySlug = (
			await tx
				.select({ id: categories.id })
				.from(categories)
				.where(and(eq(categories.kind, kind), eq(categories.slug, term.slug)))
				.limit(1)
		)[0];
		let targetId: string;
		if (existingBySlug && existingBySlug.id !== term.rowId) {
			targetId = existingBySlug.id;
			await tx
				.update(categories)
				.set({ name: term.label, description: term.description, isPublished: true, updatedAt: now })
				.where(eq(categories.id, targetId));
		} else {
			targetId = term.rowId;
			await tx
				.insert(categories)
				.values({
					id: targetId,
					kind,
					name: term.label,
					slug: term.slug,
					description: term.description,
					isPublished: true,
				})
				.onConflictDoUpdate({
					target: categories.id,
					set: {
						kind,
						name: term.label,
						slug: term.slug,
						description: term.description,
						isPublished: true,
						updatedAt: now,
					},
				});
		}
		termByKey.set(term.rowId, { kind: term.kind, targetId });
		termByKey.set(term.group, { kind: term.kind, targetId });
		importedCounts.categories += 1;
	}

	// Remove stale rows that the old importer created for tag terms in categories.
	const sourceTagRowIds = sourceTerms.filter((term) => term.kind === "tag").map((term) => term.rowId);
	const staleTagCategoryIds = sourceTagRowIds.filter((termId) => !termByKey.get(termId)?.kind.includes("category"));
	if (staleTagCategoryIds.length > 0) {
		await tx.delete(categories).where(inArray(categories.id, staleTagCategoryIds));
	}

	// 2. Authors (EmDash bylines).
	const authorByKey = new Map<string, string>();
	for (const row of bylineRows) {
		const authorId = id(row.id);
		const displayName = text(row.display_name) ?? text(row.slug) ?? authorId;
		const avatarUrl = await publicMedia(row.avatar_media_id);
		const values = {
			slug: slug(row.slug, displayName),
			displayName,
			bio: text(row.bio),
			avatarUrl,
			updatedAt: new Date(),
		};
		await tx
			.insert(authors)
			.values({ id: authorId, ...values })
			.onConflictDoUpdate({ target: authors.id, set: values });
		authorByKey.set(authorId, authorId);
		const translationGroup = text(row.translation_group);
		if (translationGroup) authorByKey.set(translationGroup, authorId);
		importedCounts.authors += 1;
	}

	// 3. Brands.
	for (const row of brandRows) {
		const brandId = id(row.id);
		const name = text(row.name) ?? text(row.slug) ?? brandId;
		const logoUrl = await publicMedia(row.logo);
		const values = {
			name,
			slug: slug(row.slug, name),
			description: text(row.description),
			logoUrl,
			logoAlt: logoUrl ? name : null,
			website: text(row.website),
			isPublished: published(row),
			publishedAt: date(row.published_at),
			updatedAt: new Date(),
		};
		await tx
			.insert(brands)
			.values({ id: brandId, ...values })
			.onConflictDoUpdate({ target: brands.id, set: values });
		importedCounts.brands += 1;
	}

	// 4. Products.
	const productIds = new Set<string>();
	for (const row of productRows) {
		const productId = id(row.id);
		productIds.add(productId);
		const name = text(row.title) ?? text(row.slug) ?? productId;
		const linked = linkedTerms("products", row);
		const productCategory =
			linked.find((term) => term.kind === "product_category") ??
			linked.find((term) => term.kind === "post_category");
		const categoryId = productCategory?.targetId ?? null;
		const brandId = brandByProductId.get(productId) ?? null;
		const featured = bool(row.featured);
		const values = {
			name,
			slug: slug(row.slug, name),
			excerpt: text(row.excerpt),
			description: body(row.description),
			sku: text(row.sku),
			price: number(row.price),
			currency: text(row.currency),
			stock: number(row.stock) === null ? null : Math.trunc(number(row.stock)!),
			availability: text(row.availability),
			specifications: parseSpecifications(row.specifications),
			shopeeUrl: text(row.shopee_url),
			tokopediaUrl: text(row.tokopedia_url),
			featured,
			isPublished: published(row),
			categoryId,
			brandId,
			publishedAt: date(row.published_at),
			updatedAt: new Date(),
		};
		await tx
			.insert(products)
			.values({ id: productId, ...values })
			.onConflictDoUpdate({ target: products.id, set: values });

		const imageUrl = await publicMedia(row.featured_image);
		await tx.delete(productImages).where(eq(productImages.productId, productId));
		if (imageUrl) {
			await tx.insert(productImages).values({
				id: randomUUID(),
				productId,
				url: imageUrl,
				alt: name,
				sortOrder: 0,
			});
			importedCounts.productImages += 1;
		}
		importedCounts.products += 1;
	}

	// 5. Posts.
	const bylinesByContent = new Map<string, Row[]>();
	for (const link of contentBylineRows) {
		if (collectionSlug(link.collection_slug) !== "posts") continue;
		const contentId = text(link.content_id);
		if (!contentId) continue;
		const list = bylinesByContent.get(contentId) ?? [];
		list.push(link);
		bylinesByContent.set(contentId, list);
	}
	for (const list of bylinesByContent.values()) {
		list.sort((a, b) => (number(a.sort_order) ?? 0) - (number(b.sort_order) ?? 0));
	}

	const postIds = new Set<string>();
	for (const row of postRows) {
		const postId = id(row.id);
		postIds.add(postId);
		const title = text(row.title) ?? text(row.slug) ?? postId;
		const linked = linkedTerms("posts", row);
		const postCategory =
			linked.find((term) => term.kind === "post_category") ??
			linked.find((term) => term.kind === "product_category");
		const categoryId = postCategory?.targetId ?? null;
		const linkedTags = linked.filter((term) => term.kind === "tag");

		const contentBylines =
			bylinesByContent.get(postId) ?? bylinesByContent.get(groupKey(row)) ?? [];
		let authorId: string | null = null;
		let authorRole: string | null = null;
		for (const link of contentBylines) {
			const bylineKey = text(link.byline_id);
			const mapped = bylineKey ? authorByKey.get(bylineKey) : undefined;
			if (mapped) {
				authorId = mapped;
				authorRole = text(link.role_label);
				break;
			}
		}
		if (!authorId) {
			const primaryByline = text(row.primary_byline_id);
			authorId = primaryByline ? authorByKey.get(primaryByline) ?? null : null;
		}
		if (authorId && !authorRole) {
			authorRole = text(contentBylines[0]?.role_label) ?? null;
		}

		const featuredImageUrl = await publicMedia(row.featured_image);
		const values = {
			title,
			slug: slug(row.slug, title),
			excerpt: text(row.excerpt),
			body: body(row.content),
			authorId,
			authorRole,
			categoryId,
			featuredImageUrl,
			featuredImageAlt: featuredImageUrl ? title : null,
			status: (published(row) ? "published" : "draft") as "published" | "draft",
			publishedAt: date(row.published_at),
			updatedAt: new Date(),
		};
		await tx
			.insert(posts)
			.values({ id: postId, ...values })
			.onConflictDoUpdate({ target: posts.id, set: values });

		await tx.delete(postTags).where(eq(postTags.postId, postId));
		const uniqueTagIds = [...new Set(linkedTags.map((tag) => tag.targetId))];
		if (uniqueTagIds.length > 0) {
			await tx.insert(postTags).values(uniqueTagIds.map((tagId) => ({ postId, tagId }))).onConflictDoNothing();
			importedCounts.postTags += uniqueTagIds.length;
		}
		importedCounts.posts += 1;
	}

	// Replace related-product / related-post edges with the current source set.
	for (const productId of productIds) {
		await tx.delete(productRelated).where(eq(productRelated.productId, productId));
	}
	const productRelatedOrder = new Map<string, number>();
	for (const edge of productRelatedEdges) {
		if (!productIds.has(edge.parentId) || !productIds.has(edge.childId)) continue;
		const sortOrder = productRelatedOrder.get(edge.parentId) ?? 0;
		productRelatedOrder.set(edge.parentId, sortOrder + 1);
		await tx
			.insert(productRelated)
			.values({ productId: edge.parentId, relatedProductId: edge.childId, sortOrder })
			.onConflictDoNothing();
		importedCounts.productRelated += 1;
	}
	for (const postId of postIds) {
		await tx.delete(postRelated).where(eq(postRelated.postId, postId));
	}
	const postRelatedOrder = new Map<string, number>();
	for (const edge of postRelatedEdges) {
		if (!postIds.has(edge.parentId) || !postIds.has(edge.childId)) continue;
		const sortOrder = postRelatedOrder.get(edge.parentId) ?? 0;
		postRelatedOrder.set(edge.parentId, sortOrder + 1);
		await tx
			.insert(postRelated)
			.values({ postId: edge.parentId, relatedPostId: edge.childId, sortOrder })
			.onConflictDoNothing();
		importedCounts.postRelated += 1;
	}

	// 6. Pages.
	for (const row of pageRows) {
		const pageId = id(row.id);
		const title = text(row.title) ?? text(row.slug) ?? pageId;
		const values = {
			title,
			slug: slug(row.slug, title),
			body: body(row.content),
			isPublished: published(row),
			publishedAt: date(row.published_at),
			updatedAt: new Date(),
		};
		await tx
			.insert(pages)
			.values({ id: pageId, ...values })
			.onConflictDoUpdate({ target: pages.id, set: values });
		importedCounts.pages += 1;
	}

	// 7. CCTV packages.
	for (const row of cctvRows) {
		const packageId = id(row.id);
		const name = text(row.name) ?? packageId;
		const imageUrl = await publicMedia(row.featured_image);
		const values = {
			name,
			description: text(row.description) ?? "",
			imageUrl,
			imageAlt: imageUrl ? name : null,
			price: number(row.price),
			items: normalizeCctvItems(json(row.items)),
			installationIncluded: bool(row.installation_included),
			displayOrder: Math.trunc(number(row.display_order) ?? 0),
			isPublished: published(row),
			publishedAt: date(row.published_at),
			updatedAt: new Date(),
		};
		await tx
			.insert(cctvPackages)
			.values({ id: packageId, ...values })
			.onConflictDoUpdate({ target: cctvPackages.id, set: values });
		importedCounts.cctvPackages += 1;
	}

	// 8. Hero slides.
	for (const row of heroRows) {
		const slideId = id(row.id);
		const headline = text(row.headline) ?? slideId;
		const backgroundImageUrl = await publicMedia(row.background_image);
		const values = {
			headline,
			badge: text(row.badge),
			subheadline: text(row.subheadline),
			backgroundImageUrl,
			backgroundImageAlt: backgroundImageUrl ? headline : null,
			ctaText: text(row.cta_text),
			ctaLink: text(row.cta_link),
			displayOrder: Math.trunc(number(row.display_order) ?? 0),
			isActive: bool(row.is_active),
			isPublished: published(row),
			publishedAt: date(row.published_at),
			updatedAt: new Date(),
		};
		await tx
			.insert(heroSlides)
			.values({ id: slideId, ...values })
			.onConflictDoUpdate({ target: heroSlides.id, set: values });
		importedCounts.heroSlides += 1;
	}

	// 9. Site settings (do not overwrite admin edits if already present).
	const options = rows("options");
	const optionValue = (name: string): unknown => {
		const found = options.find((row) => text(row.name) === name);
		return found ? json(found.value) : null;
	};
	const settingsTitle = optionValue("site:title");
	const settingsTagline = optionValue("site:tagline");
	await tx
		.insert(siteSettings)
		.values({
			id: "default",
			title: typeof settingsTitle === "string" ? settingsTitle : "ASATECHID",
			tagline: typeof settingsTagline === "string" ? settingsTagline : null,
			url: process.env.SITE_URL ?? null,
		})
		.onConflictDoNothing();

	// 10. Rewrite legacy `/media/<file>.<ext>` URLs (including admin/imported rows
	// that predate the extensionless route) to `/media/<base>~<ext>`.
	let migratedUrls = 0;
	const productImageUrlRows = await tx
		.select({ id: productImages.id, url: productImages.url })
		.from(productImages);
	for (const row of productImageUrlRows) {
		const next = canonicalMediaUrl(row.url);
		if (next !== row.url) {
			await tx.update(productImages).set({ url: next }).where(eq(productImages.id, row.id));
			migratedUrls += 1;
		}
	}
	const postImageRows = await tx
		.select({ id: posts.id, url: posts.featuredImageUrl })
		.from(posts);
	for (const row of postImageRows) {
		if (!row.url) continue;
		const next = canonicalMediaUrl(row.url);
		if (next !== row.url) {
			await tx.update(posts).set({ featuredImageUrl: next }).where(eq(posts.id, row.id));
			migratedUrls += 1;
		}
	}
	const brandLogoRows = await tx.select({ id: brands.id, url: brands.logoUrl }).from(brands);
	for (const row of brandLogoRows) {
		if (!row.url) continue;
		const next = canonicalMediaUrl(row.url);
		if (next !== row.url) {
			await tx.update(brands).set({ logoUrl: next }).where(eq(brands.id, row.id));
			migratedUrls += 1;
		}
	}
	const cctvImageRows = await tx
		.select({ id: cctvPackages.id, url: cctvPackages.imageUrl })
		.from(cctvPackages);
	for (const row of cctvImageRows) {
		if (!row.url) continue;
		const next = canonicalMediaUrl(row.url);
		if (next !== row.url) {
			await tx.update(cctvPackages).set({ imageUrl: next }).where(eq(cctvPackages.id, row.id));
			migratedUrls += 1;
		}
	}
	const heroImageRows = await tx
		.select({ id: heroSlides.id, url: heroSlides.backgroundImageUrl })
		.from(heroSlides);
	for (const row of heroImageRows) {
		if (!row.url) continue;
		const next = canonicalMediaUrl(row.url);
		if (next !== row.url) {
			await tx
				.update(heroSlides)
				.set({ backgroundImageUrl: next })
				.where(eq(heroSlides.id, row.id));
			migratedUrls += 1;
		}
	}
	const settingsRows = await tx
		.select({ id: siteSettings.id, url: siteSettings.defaultOgImageUrl })
		.from(siteSettings);
	for (const row of settingsRows) {
		if (!row.url) continue;
		const next = canonicalMediaUrl(row.url);
		if (next !== row.url) {
			await tx
				.update(siteSettings)
				.set({ defaultOgImageUrl: next })
				.where(eq(siteSettings.id, row.id));
			migratedUrls += 1;
		}
	}
	importedCounts = { ...importedCounts, mediaUrls: migratedUrls };
});

console.log(`Imported/resynced: ${JSON.stringify(importedCounts)}`);
console.log(`Media copied/available: ${copiedMedia.size}`);
