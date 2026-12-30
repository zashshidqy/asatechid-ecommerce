import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	jsonb,
	numeric,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["admin", "editor"]);
export const categoryKind = pgEnum("category_kind", ["product", "post"]);
export const postStatus = pgEnum("post_status", ["draft", "published", "archived"]);
export const inquiryStatus = pgEnum("inquiry_status", ["new", "contacted", "closed", "spam"]);

const timestamps = {
	createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const users = pgTable(
	"users",
	{
		id: text("id").primaryKey(),
		email: text("email").notNull(),
		passwordHash: text("password_hash").notNull(),
		role: userRole("role").notNull().default("editor"),
		isActive: boolean("is_active").notNull().default(true),
		...timestamps,
		lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
	},
	(table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const sessions = pgTable(
	"sessions",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => users.id, { onDelete: "cascade" }),
		tokenHash: text("token_hash").notNull(),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
		index("sessions_user_id_idx").on(table.userId),
		index("sessions_expires_at_idx").on(table.expiresAt),
	],
);

export const categories = pgTable(
	"categories",
	{
		id: text("id").primaryKey(),
		kind: categoryKind("kind").notNull(),
		name: text("name").notNull(),
		slug: text("slug").notNull(),
		description: text("description"),
		isPublished: boolean("is_published").notNull().default(false),
		...timestamps,
	},
	(table) => [
		uniqueIndex("categories_kind_slug_unique").on(table.kind, table.slug),
		index("categories_kind_published_idx").on(table.kind, table.isPublished),
	],
);

export const brands = pgTable(
	"brands",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		slug: text("slug").notNull(),
		description: text("description"),
		logoUrl: text("logo_url"),
		logoAlt: text("logo_alt"),
		website: text("website"),
		isPublished: boolean("is_published").notNull().default(false),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		...timestamps,
	},
	(table) => [
		uniqueIndex("brands_slug_unique").on(table.slug),
		index("brands_published_at_idx").on(table.isPublished, table.publishedAt),
	],
);

export const products = pgTable(
	"products",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		slug: text("slug").notNull(),
		excerpt: text("excerpt"),
		/** Portable-text-compatible JSON blocks retained from the EmDash export. */
		description: jsonb("description").$type<unknown[] | null>(),
		sku: text("sku"),
		price: numeric("price", { precision: 14, scale: 2, mode: "number" }),
		currency: text("currency"),
		stock: integer("stock"),
		stockStatus: text("stock_status"),
		availability: text("availability"),
		specifications:
			jsonb("specifications").$type<Array<{ label: string; value: string }> | null>(),
		shopeeUrl: text("shopee_url"),
		tokopediaUrl: text("tokopedia_url"),
		featured: boolean("featured").notNull().default(false),
		isPublished: boolean("is_published").notNull().default(false),
		categoryId: text("category_id").references(() => categories.id, {
			onDelete: "set null",
		}),
		brandId: text("brand_id").references(() => brands.id, { onDelete: "set null" }),
		seoTitle: text("seo_title"),
		seoDescription: text("seo_description"),
		canonicalUrl: text("canonical_url"),
		noindex: boolean("noindex").notNull().default(false),
		...timestamps,
		publishedAt: timestamp("published_at", { withTimezone: true }),
	},
	(table) => [
		uniqueIndex("products_slug_unique").on(table.slug),
		index("products_published_idx").on(table.isPublished),
		index("products_published_at_idx").on(table.publishedAt),
		index("products_category_id_idx").on(table.categoryId),
		index("products_brand_id_idx").on(table.brandId),
		index("products_featured_idx").on(table.isPublished, table.featured),
	],
);

export const productImages = pgTable(
	"product_images",
	{
		id: text("id").primaryKey(),
		productId: text("product_id")
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		url: text("url").notNull(),
		alt: text("alt").notNull(),
		sortOrder: integer("sort_order").notNull().default(0),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [index("product_images_product_id_idx").on(table.productId)],
);

export const productRelated = pgTable(
	"product_related",
	{
		productId: text("product_id")
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		relatedProductId: text("related_product_id")
			.notNull()
			.references(() => products.id, { onDelete: "cascade" }),
		sortOrder: integer("sort_order").notNull().default(0),
	},
	(table) => [
		uniqueIndex("product_related_unique").on(table.productId, table.relatedProductId),
		index("product_related_related_idx").on(table.relatedProductId),
	],
);

export const authors = pgTable(
	"authors",
	{
		id: text("id").primaryKey(),
		slug: text("slug").notNull(),
		displayName: text("display_name").notNull(),
		bio: text("bio"),
		avatarUrl: text("avatar_url"),
		...timestamps,
	},
	(table) => [uniqueIndex("authors_slug_unique").on(table.slug)],
);

export const posts = pgTable(
	"posts",
	{
		id: text("id").primaryKey(),
		title: text("title").notNull(),
		slug: text("slug").notNull(),
		excerpt: text("excerpt"),
		/** Portable-text-compatible JSON blocks retained from the EmDash export. */
		body: jsonb("body").$type<unknown[]>().notNull(),
		authorId: text("author_id").references(() => authors.id, { onDelete: "set null" }),
		authorRole: text("author_role"),
		categoryId: text("category_id").references(() => categories.id, {
			onDelete: "set null",
		}),
		featuredImageUrl: text("featured_image_url"),
		featuredImageAlt: text("featured_image_alt"),
		seoTitle: text("seo_title"),
		seoDescription: text("seo_description"),
		canonicalUrl: text("canonical_url"),
		noindex: boolean("noindex").notNull().default(false),
		status: postStatus("status").notNull().default("draft"),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		...timestamps,
	},
	(table) => [
		uniqueIndex("posts_slug_unique").on(table.slug),
		index("posts_status_idx").on(table.status),
		index("posts_published_at_idx").on(table.publishedAt),
		index("posts_category_id_idx").on(table.categoryId),
		index("posts_author_id_idx").on(table.authorId),
	],
);

export const tags = pgTable(
	"tags",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		slug: text("slug").notNull(),
	},
	(table) => [uniqueIndex("tags_slug_unique").on(table.slug)],
);

export const postTags = pgTable(
	"post_tags",
	{
		postId: text("post_id")
			.notNull()
			.references(() => posts.id, { onDelete: "cascade" }),
		tagId: text("tag_id")
			.notNull()
			.references(() => tags.id, { onDelete: "cascade" }),
	},
	(table) => [
		uniqueIndex("post_tags_unique").on(table.postId, table.tagId),
		index("post_tags_tag_idx").on(table.tagId),
	],
);

export const postRelated = pgTable(
	"post_related",
	{
		postId: text("post_id")
			.notNull()
			.references(() => posts.id, { onDelete: "cascade" }),
		relatedPostId: text("related_post_id")
			.notNull()
			.references(() => posts.id, { onDelete: "cascade" }),
		sortOrder: integer("sort_order").notNull().default(0),
	},
	(table) => [
		uniqueIndex("post_related_unique").on(table.postId, table.relatedPostId),
		index("post_related_related_idx").on(table.relatedPostId),
	],
);

export const pages = pgTable(
	"pages",
	{
		id: text("id").primaryKey(),
		title: text("title").notNull(),
		slug: text("slug").notNull(),
		body: jsonb("body").$type<unknown[]>().notNull(),
		isPublished: boolean("is_published").notNull().default(false),
		seoTitle: text("seo_title"),
		seoDescription: text("seo_description"),
		canonicalUrl: text("canonical_url"),
		noindex: boolean("noindex").notNull().default(false),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		...timestamps,
	},
	(table) => [
		uniqueIndex("pages_slug_unique").on(table.slug),
		index("pages_published_idx").on(table.isPublished),
	],
);

export const cctvPackages = pgTable(
	"cctv_packages",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		description: text("description").notNull(),
		imageUrl: text("image_url"),
		imageAlt: text("image_alt"),
		price: numeric("price", { precision: 14, scale: 2, mode: "number" }),
		items: jsonb("items").$type<string[]>().notNull().default([]),
		installationIncluded: boolean("installation_included").notNull().default(false),
		displayOrder: integer("display_order").notNull().default(0),
		isPublished: boolean("is_published").notNull().default(false),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		...timestamps,
	},
	(table) => [
		index("cctv_packages_order_idx").on(table.isPublished, table.displayOrder),
	],
);

export const heroSlides = pgTable(
	"hero_slides",
	{
		id: text("id").primaryKey(),
		headline: text("headline").notNull(),
		badge: text("badge"),
		subheadline: text("subheadline"),
		backgroundImageUrl: text("background_image_url"),
		backgroundImageAlt: text("background_image_alt"),
		ctaText: text("cta_text"),
		ctaLink: text("cta_link"),
		displayOrder: integer("display_order").notNull().default(0),
		isActive: boolean("is_active").notNull().default(true),
		isPublished: boolean("is_published").notNull().default(false),
		publishedAt: timestamp("published_at", { withTimezone: true }),
		...timestamps,
	},
	(table) => [index("hero_slides_order_idx").on(table.isPublished, table.isActive, table.displayOrder)],
);

export const siteSettings = pgTable("site_settings", {
	id: text("id").primaryKey(),
	title: text("title").notNull(),
	tagline: text("tagline"),
	url: text("url"),
	defaultOgImageUrl: text("default_og_image_url"),
	titleSeparator: text("title_separator").notNull().default(" — "),
	updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const inquiries = pgTable(
	"inquiries",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		email: text("email"),
		phone: text("phone"),
		message: text("message").notNull(),
		productId: text("product_id").references(() => products.id, {
			onDelete: "set null",
		}),
		sourceUrl: text("source_url"),
		status: inquiryStatus("status").notNull().default("new"),
		consentAt: timestamp("consent_at", { withTimezone: true }),
		...timestamps,
	},
	(table) => [
		index("inquiries_status_idx").on(table.status),
		index("inquiries_created_at_idx").on(table.createdAt),
		index("inquiries_product_id_idx").on(table.productId),
	],
);

export const redirects = pgTable(
	"redirects",
	{
		id: text("id").primaryKey(),
		fromPath: text("from_path").notNull(),
		toPath: text("to_path").notNull(),
		statusCode: integer("status_code").notNull().default(301),
		isActive: boolean("is_active").notNull().default(true),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		uniqueIndex("redirects_from_path_unique").on(table.fromPath),
		index("redirects_active_idx").on(table.isActive),
	],
);

export const usersRelations = relations(users, ({ many }) => ({
	sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
	user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
	products: many(products),
	posts: many(posts),
}));

export const brandsRelations = relations(brands, ({ many }) => ({
	products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
	category: one(categories, {
		fields: [products.categoryId],
		references: [categories.id],
	}),
	brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
	images: many(productImages),
	related: many(productRelated, { relationName: "product_related_source" }),
	inquiries: many(inquiries),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
	product: one(products, {
		fields: [productImages.productId],
		references: [products.id],
	}),
}));

export const productRelatedRelations = relations(productRelated, ({ one }) => ({
	product: one(products, {
		fields: [productRelated.productId],
		references: [products.id],
		relationName: "product_related_source",
	}),
	relatedProduct: one(products, {
		fields: [productRelated.relatedProductId],
		references: [products.id],
		relationName: "product_related_target",
	}),
}));

export const authorsRelations = relations(authors, ({ many }) => ({
	posts: many(posts),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
	author: one(authors, { fields: [posts.authorId], references: [authors.id] }),
	category: one(categories, {
		fields: [posts.categoryId],
		references: [categories.id],
	}),
	tags: many(postTags),
	related: many(postRelated, { relationName: "post_related_source" }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
	posts: many(postTags),
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
	post: one(posts, { fields: [postTags.postId], references: [posts.id] }),
	tag: one(tags, { fields: [postTags.tagId], references: [tags.id] }),
}));

export const postRelatedRelations = relations(postRelated, ({ one }) => ({
	post: one(posts, {
		fields: [postRelated.postId],
		references: [posts.id],
		relationName: "post_related_source",
	}),
	relatedPost: one(posts, {
		fields: [postRelated.relatedPostId],
		references: [posts.id],
		relationName: "post_related_target",
	}),
}));

export const inquiriesRelations = relations(inquiries, ({ one }) => ({
	product: one(products, {
		fields: [inquiries.productId],
		references: [products.id],
	}),
}));
