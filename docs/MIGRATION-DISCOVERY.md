# Migration Discovery — EmDash ke Astro + Drizzle + PostgreSQL

Status: Fase 0–6b selesai sebagian (database, repository, API, auth/admin awal, proteksi Origin/CSRF, admin inquiry, admin pengaturan situs & redirect, admin halaman statis); route publik masih memakai EmDash.
Tanggal: 2026-12-27

## Kondisi repo

- Astro 7, TypeScript strict, Node adapter.
- `pg` sudah ada.
- EmDash masih runtime backend aktif.
- SQLite lokal dan storage EmDash masih dipakai saat non-Vercel.
- Tidak ada Drizzle, custom API, custom admin, atau custom auth.
- Git working tree bersih sebelum perubahan migrasi.

## Import dan query EmDash

Import/query aktif ditemukan pada:

- Config/runtime: `astro.config.mjs`, `src/live.config.ts`, `emdash-env.d.ts`.
- Layout: `src/layouts/Base.astro`.
- Public pages: `src/pages/index.astro`, `src/pages/[slug].astro`, `src/pages/products/index.astro`, `src/pages/products/[slug].astro`, `src/pages/products/category/[slug].astro`, `src/pages/products/brand/[id].astro`, `src/pages/posts/index.astro`, `src/pages/posts/[slug].astro`, `src/pages/category/[slug].astro`, `src/pages/tag/[slug].astro`.
- Components: `SiteHeader.astro`, `ProductCard.astro`, `PostCard.astro`, `BrandTile.astro`, `CctvPackageCard.astro`, `HeroSection.astro`, `AuthorByline.astro`, `TaxonomyNav.astro`.
- Utilities/tests: `src/utils/product.ts`, `src/utils/post.ts`, `src/lib/content/portable-text.test.ts`.
- SEO plugin: `src/plugins/seo-review/*`, `src/lib/seo-review/review.ts`.
- Scripts/middleware: `src/middleware.ts`, `scripts/site-audit.mjs`, `scripts/launch-check.ts`, `scripts/verify-deploy.mjs`.

## Data used by current UI

- Products: title/name, slug, excerpt, description, featured image, price, currency, availability, stock, SKU, specifications, featured, marketplace URLs, categories, brand, related products, SEO.
- Categories: product taxonomy label, slug, hierarchy/count; post category taxonomy.
- Brands: ID, name, logo, description, website, product relation.
- Posts: title, slug, excerpt, portable text body, featured image, author/byline, dates, category, tags, related posts, SEO.
- Media: EmDash image objects and `/_emdash/api/media/file/*` URLs.
- Homepage extras: `cctv_packages`, `hero_slides`.
- Pages: title/body and SEO.
- Redirects: EmDash redirect records.
- Inquiry: custom `POST /api/inquiry` tersedia; halaman publik masih memakai CTA konfigurasi.
- Admin/auth: EmDash auth/passkey masih dipakai untuk `/_emdash/*`; custom `/api/auth/*` dan `/admin/*` minimal sudah tersedia dengan Argon2id + session database.

## Route dependencies

- Homepage reads posts, products, product categories, brands, CCTV packages, hero slides, site settings, inquiry config.
- Product listing/category/brand/detail read products, categories, brands, references, SEO.
- Blog listing/detail/category/tag read posts, taxonomies, bylines, references, SEO.
- `[slug]` reads pages and portable text.
- Base layout reads site settings and emits EmDash head/body hooks.
- Header reads categories/menu and uses EmDash LiveSearch.
- SEO review reads EmDash content/revision data and is not portable yet.

## Target custom model

Schema custom (18 tabel) sudah dibuat dan mencakup MVP data tanpa menyalin internal EmDash:

- `users`, `sessions`
- `categories`, `brands`, `products`, `product_images`, `product_related`
- `authors`, `posts`, `tags`, `post_tags`, `post_related`
- `pages`, `cctv_packages`, `hero_slides`, `site_settings`
- `inquiries`, `redirects`

Homepage-only `cctv_packages`, `hero_slides`, pages/site-settings, authors, dan media tetap dipetakan eksplisit; strategi URL media persisten belum diputuskan.

## Planned files

### Add

- `drizzle.config.ts`
- `src/lib/db/client.ts`
- `src/lib/db/schema/*`
- `src/lib/db/repositories/*`
- `drizzle/*`
- `src/lib/auth/*`
- `src/pages/api/*`
- `src/pages/admin/*`
- migration scripts, only after mapping is verified.

### Change later

- `astro.config.mjs`
- `package.json` and lockfile
- public pages/layout/components/utilities
- SEO helpers/plugin
- middleware and deployment scripts
- `README.md` and docs.

### Remove only after migration

- EmDash integration/config and `src/live.config.ts`
- `emdash-env.d.ts`
- EmDash imports/query helpers
- EmDash-specific media/search/head/admin code
- `seed/seed.json`, only when replacement seed/import path is verified
- unused EmDash dependencies.

## Risks and owner decisions

- Portable text body format must be retained as JSON or converted safely; no speculative conversion now.
- EmDash media URLs cannot remain after EmDash removal; migration needs a storage mapping.
- EmDash passkey/password data cannot be copied without format verification; custom admin needs new provisioning.
- `cctv_packages` and `hero_slides` are used by homepage and need a retain/remove decision.
- Preview, revisions, scheduling, and SEO review currently depend on EmDash; MVP custom scope must be approved before replacement.
- cPanel PostgreSQL availability and `DATABASE_URL` are not verified in this workstation.
- Existing EmDash database must be backed up before any export/import; no destructive migration is run by this slice.

## Current slice

Fase 0–6b: schema PostgreSQL custom, migration awal, pooled client lazy, repository publik/admin (termasuk admin inquiry, settings, redirect, dan halaman statis), API `/api/health`, `/api/inquiry`, `/api/admin/pages`, auth/session custom (Argon2id via `@node-rs/argon2`, token sesi HMAC, cookie HttpOnly/Secure/SameSite=Strict), guard middleware untuk `/admin/*` dan `/api/admin/*`, proteksi Origin/CSRF, halaman `/admin/login`, `/admin`, `/admin/inquiries`, `/admin/settings`, `/admin/redirects`, `/admin/pages`, serta script `npm run admin:create`. Seluruh fitur baru memiliki unit test tanpa DB dan sudah di-smoke-test pada build produksi (tanpa sesi login nyata).

Remaining before route switch: verifikasi PostgreSQL nyata (`DATABASE_URL` belum tersedia), strategi media/upload persisten, keputusan cakupan preview/revisi/penjadwalan, CRUD admin produk/artikel/media dan editor Portable Text lanjutan, lalu pemindahan route publik per irisan. Pengaturan situs, redirect, dan halaman statis baru tersimpan di backend custom; ketiganya belum dipakai route publik (head/SEO, resolusi redirect, dan `[slug].astro`). Tidak ada route publik yang dialihkan pada irisan ini dan EmDash tetap aktif agar semua route lama tetap buildable.
