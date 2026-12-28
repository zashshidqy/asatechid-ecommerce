import { and, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import {
	postRelated,
	postTags,
	posts,
	tags,
} from "../schema/index.ts";
import {
	buildPage,
	escapeLikePattern,
	normalizePagination,
	type PaginationInput,
} from "./pagination.ts";
import {
	publicCategorySummary,
	publishedPostCondition,
} from "./visibility.ts";

export type PostRow = typeof posts.$inferSelect;
export type TagRow = typeof tags.$inferSelect;

export interface PostListOptions extends PaginationInput {
	categoryId?: string;
	tagId?: string;
	search?: string;
}

export interface PublicTagWithCount extends TagRow {
	count: number;
}

type CategoryRelation = Parameters<typeof publicCategorySummary>[0];

function withPublicPostCategory<T extends { category: CategoryRelation }>(row: T) {
	return { ...row, category: publicCategorySummary(row.category) };
}

/** Public editorial listing; draft, archived, and scheduled posts never leave SQL. */
export async function listPublishedPosts(
	options: PostListOptions = {},
	db: Database = getDb(),
	now: Date = new Date(),
) {
	const { limit, offset } = normalizePagination(options, {
		limit: 12,
		maxLimit: 50,
	});

	const filters: SQL[] = [publishedPostCondition(now)];
	if (options.categoryId) filters.push(eq(posts.categoryId, options.categoryId));
	if (options.tagId) {
		filters.push(
			inArray(
				posts.id,
				db
					.select({ id: postTags.postId })
					.from(postTags)
					.where(eq(postTags.tagId, options.tagId)),
			),
		);
	}
	const searchTerm = options.search?.trim();
	if (searchTerm) {
		const pattern = `%${escapeLikePattern(searchTerm)}%`;
		filters.push(or(ilike(posts.title, pattern), ilike(posts.excerpt, pattern))!);
	}

	const rows = await db.query.posts.findMany({
		where: and(...filters)!,
		orderBy: [sql`${posts.publishedAt} desc nulls last`, posts.title],
		limit: limit + 1,
		offset,
		with: {
			author: true,
			category: true,
		},
	});

	const page = buildPage(rows, limit, offset);
	return {
		items: page.items.map(withPublicPostCategory),
		nextOffset: page.nextOffset,
	};
}

export async function getPublishedPostBySlug(
	slug: string,
	db: Database = getDb(),
	now: Date = new Date(),
) {
	if (!slug) return null;

	const post = await db.query.posts.findFirst({
		where: and(eq(posts.slug, slug), publishedPostCondition(now))!,
		with: {
			author: true,
			category: true,
			tags: {
				with: { tag: true },
			},
		},
	});
	if (!post) return null;

	return {
		...post,
		category: publicCategorySummary(post.category),
		tags: post.tags.map((link) => link.tag),
	};
}

export async function listPublishedRelatedPosts(
	postId: string,
	limit = 3,
	db: Database = getDb(),
	now: Date = new Date(),
) {
	const safeLimit = Math.min(20, Math.max(1, Math.trunc(limit) || 3));
	const links = await db
		.select({ relatedPostId: postRelated.relatedPostId })
		.from(postRelated)
		.where(eq(postRelated.postId, postId))
		.orderBy(postRelated.sortOrder)
		.limit(50);

	const relatedIds = links.map((link) => link.relatedPostId);
	if (relatedIds.length === 0) return [];

	const rows = await db.query.posts.findMany({
		where: and(
			inArray(posts.id, relatedIds),
			publishedPostCondition(now),
		)!,
		with: {
			author: true,
			category: true,
		},
	});

	const byId = new Map(rows.map((row) => [row.id, row]));
	return relatedIds
		.map((id) => byId.get(id))
		.filter((row): row is NonNullable<typeof row> => Boolean(row))
		.map(withPublicPostCategory)
		.slice(0, safeLimit);
}

export async function listPublishedTagsWithCounts(
	db: Database = getDb(),
	now: Date = new Date(),
): Promise<PublicTagWithCount[]> {
	const rows = await db
		.select({
			id: tags.id,
			name: tags.name,
			slug: tags.slug,
			count: sql<number>`count(${posts.id})::int`,
		})
		.from(tags)
		.leftJoin(postTags, eq(postTags.tagId, tags.id))
		.leftJoin(
			posts,
			and(eq(posts.id, postTags.postId), publishedPostCondition(now)),
		)
		.groupBy(tags.id, tags.name, tags.slug)
		.orderBy(tags.name);

	return rows.map((row) => ({ ...row, count: Number(row.count) }));
}

export async function getTagBySlug(
	slug: string,
	db: Database = getDb(),
): Promise<TagRow | null> {
	if (!slug) return null;
	const [tag] = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1);
	return tag ?? null;
}
