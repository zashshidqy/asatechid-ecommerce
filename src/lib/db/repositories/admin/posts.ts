import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../../client.ts";
import {
	postRelated,
	postTags,
	posts,
	tags,
} from "../../schema/index.ts";
import { buildPage, escapeLikePattern } from "../pagination.ts";
import type {
	AdminPostListQuery,
	PostStatusValue,
} from "../../../api/admin-posts.ts";

export type AdminPostRow = typeof posts.$inferSelect;

export interface AdminPostWriteInput {
	title: string;
	slug: string;
	excerpt: string | null;
	/** `undefined` preserves the stored body on update. */
	body?: unknown[];
	authorId: string | null;
	authorRole: string | null;
	categoryId: string | null;
	featuredImageUrl: string | null;
	featuredImageAlt: string | null;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
	status: PostStatusValue;
	publishedAt: Date | null;
	tagIds: string[];
	relatedPostIds: string[];
}

export async function listAdminPosts(
	query: AdminPostListQuery,
	db: Database = getDb(),
) {
	const filters: SQL[] = [];
	if (query.status) filters.push(eq(posts.status, query.status));
	const search = query.search?.trim();
	if (search) {
		const pattern = `%${escapeLikePattern(search)}%`;
		const filter = or(
			ilike(posts.title, pattern),
			ilike(posts.slug, pattern),
			ilike(posts.excerpt, pattern),
		);
		if (filter) filters.push(filter);
	}

	const rows = await db.query.posts.findMany({
		where: filters.length > 0 ? and(...filters) : undefined,
		orderBy: [desc(posts.updatedAt), asc(posts.title)],
		limit: query.limit + 1,
		offset: query.offset,
		with: {
			category: true,
			author: true,
		},
	});

	return buildPage(rows, query.limit, query.offset);
}

export async function getAdminPostById(id: string, db: Database = getDb()) {
	if (!id) return null;
	return db.query.posts.findFirst({
		where: eq(posts.id, id),
		with: {
			category: true,
			author: true,
			tags: {
				with: { tag: true },
			},
			related: {
				orderBy: [asc(postRelated.sortOrder)],
			},
		},
	});
}

export async function findAdminPostBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<AdminPostRow | null> {
	if (!slug) return null;
	const [row] = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1);
	return row ?? null;
}

export async function findExistingPostIds(
	ids: string[],
	db: Database = getDb(),
): Promise<Set<string>> {
	if (ids.length === 0) return new Set();
	const rows = await db
		.select({ id: posts.id })
		.from(posts)
		.where(inArray(posts.id, ids));
	return new Set(rows.map((row) => row.id));
}

export async function findExistingTagIds(
	ids: string[],
	db: Database = getDb(),
): Promise<Set<string>> {
	if (ids.length === 0) return new Set();
	const rows = await db
		.select({ id: tags.id })
		.from(tags)
		.where(inArray(tags.id, ids));
	return new Set(rows.map((row) => row.id));
}

export async function createAdminPost(
	input: AdminPostWriteInput,
	db: Database = getDb(),
) {
	const now = new Date();
	const id = randomUUID();
	await db.transaction(async (tx) => {
		await tx.insert(posts).values({
			id,
			title: input.title,
			slug: input.slug,
			excerpt: input.excerpt,
			body: input.body ?? [],
			authorId: input.authorId,
			authorRole: input.authorRole,
			categoryId: input.categoryId,
			featuredImageUrl: input.featuredImageUrl,
			featuredImageAlt: input.featuredImageAlt,
			seoTitle: input.seoTitle,
			seoDescription: input.seoDescription,
			canonicalUrl: input.canonicalUrl,
			noindex: input.noindex,
			status: input.status,
			publishedAt: input.publishedAt,
			createdAt: now,
			updatedAt: now,
		});
		if (input.tagIds.length > 0) {
			await tx
				.insert(postTags)
				.values(input.tagIds.map((tagId) => ({ postId: id, tagId })));
		}
		if (input.relatedPostIds.length > 0) {
			await tx.insert(postRelated).values(
				input.relatedPostIds.map((relatedPostId, index) => ({
					postId: id,
					relatedPostId,
					sortOrder: index,
				})),
			);
		}
	});
	return getAdminPostById(id, db);
}

export async function updateAdminPost(
	id: string,
	input: AdminPostWriteInput,
	db: Database = getDb(),
) {
	const now = new Date();
	await db.transaction(async (tx) => {
		const values: {
			title: string;
			slug: string;
			excerpt: string | null;
			body?: unknown[];
			authorId: string | null;
			authorRole: string | null;
			categoryId: string | null;
			featuredImageUrl: string | null;
			featuredImageAlt: string | null;
			seoTitle: string | null;
			seoDescription: string | null;
			canonicalUrl: string | null;
			noindex: boolean;
			status: PostStatusValue;
			publishedAt: Date | null;
			updatedAt: Date;
		} = {
			title: input.title,
			slug: input.slug,
			excerpt: input.excerpt,
			authorId: input.authorId,
			authorRole: input.authorRole,
			categoryId: input.categoryId,
			featuredImageUrl: input.featuredImageUrl,
			featuredImageAlt: input.featuredImageAlt,
			seoTitle: input.seoTitle,
			seoDescription: input.seoDescription,
			canonicalUrl: input.canonicalUrl,
			noindex: input.noindex,
			status: input.status,
			publishedAt: input.publishedAt,
			updatedAt: now,
		};
		if (input.body !== undefined) values.body = input.body;

		const updated = await tx
			.update(posts)
			.set(values)
			.where(eq(posts.id, id))
			.returning({ id: posts.id });
		if (updated.length === 0) return;

		await tx.delete(postTags).where(eq(postTags.postId, id));
		if (input.tagIds.length > 0) {
			await tx
				.insert(postTags)
				.values(input.tagIds.map((tagId) => ({ postId: id, tagId })));
		}

		await tx.delete(postRelated).where(eq(postRelated.postId, id));
		if (input.relatedPostIds.length > 0) {
			await tx.insert(postRelated).values(
				input.relatedPostIds.map((relatedPostId, index) => ({
					postId: id,
					relatedPostId,
					sortOrder: index,
				})),
			);
		}
	});
	return getAdminPostById(id, db);
}

export async function deleteAdminPost(
	id: string,
	db: Database = getDb(),
): Promise<boolean> {
	const [row] = await db
		.delete(posts)
		.where(eq(posts.id, id))
		.returning({ id: posts.id });
	return Boolean(row);
}
