# Changelog

## 2026-12-30 — Daftar penuh dan editor terpisah untuk seluruh CRUD admin

- Seluruh halaman daftar admin CRUD (produk, artikel, paket CCTV, hero, kategori, brand, tag, penulis, halaman statis, redirect) kini hanya memuat daftar full-width dengan modifier `adm-collection--list`; form dan script editor tersembunyi dihapus.
- Halaman tambah/edit setiap koleksi memakai workspace editor khusus (`adm-collection--editor`) dengan tautan `Kembali`, tanpa markup/script daftar tersembunyi.
- Halaman statis dan redirect kini juga memiliki route terpisah: `/admin/pages/new`, `/admin/pages/<id>`, `/admin/redirects/new`, dan `/admin/redirects/<id>`. Validasi field, peringatan konten Portable Text lanjutan pada halaman, serta filter/pagination daftar tetap dipertahankan.
- Verifikasi lokal: `npm test` 237/237, `npm run typecheck` 0 error, `npm run build` sukses.

## 2026-12-30 — Form produk: pilihan ketersediaan, IDR tetap, dan tata letak editor

- Ketersediaan produk kini berupa pilihan (`Belum diisi`, `Tersedia`, `Tidak tersedia`, `Pre-order`); nilai lama seperti `tersedia`/`ready` dipetakan otomatis ke pilihan yang sesuai saat edit.
- Harga selalu memakai mata uang `IDR` (field terpisah dihapus, payload mengirim `currency: "IDR"`).
- Field publikasi/SEO, jadwal terbit, dan status stok internal tidak lagi ditampilkan di form produk; nilai lama tetap dipertahankan saat update agar metadata tersimpan tidak terhapus.
- Baris gambar produk mendapat preview thumbnail dan susunan field yang rapi; produk terkait memakai daftar checkbox (maks. 12) alih-alih multi-select native.
- Halaman `/admin/products` kini murni daftar; `/admin/products/new` dan `/admin/products/<id>` menjadi editor khusus tanpa kode daftar tersembunyi.
- Verifikasi lokal: `npm test` 237/237, `npm run typecheck` 0 error, `npm run build` sukses.

## 2026-12-30 — Normalisasi label ketersediaan produk

- `availabilityLabel` kini menerima variasi huruf besar/kecil, spasi berlebih, dan alias umum (`tersedia`, `ready`, `in stock`, `tidak tersedia`, `habis`, `pre-order`, dll.) sehingga nilai admin seperti `tersedia` tampil sebagai `Tersedia` di halaman produk dan kartu katalog.
- Placeholder field ketersediaan di form produk diseragamkan menjadi `mis. tersedia`; data lama tidak perlu diubah.
- Tambah test normalisasi; `npm test` 237/237, typecheck 0 error, build sukses.

## 2026-12-30 — Perbaiki edit produk dan artikel gagal karena relasi ambigu

- Relasi `productRelated`/`postRelated` kini memakai `relationName` eksplisit sehingga query detail produk/artikel tidak lagi gagal dengan `There is not enough information to infer relation` (penyebab respons 500 `Permintaan gagal diproses.` saat edit).
- Tombol Edit di daftar produk membuka route editor `/admin/products/<id>` seperti collection lain; halaman edit memuat opsi kategori/brand/produk terkait sebelum mengisi form tanpa memuat daftar tersembunyi.
- Dua regression test ditambahkan untuk memastikan query relasi produk dan artikel dapat dibangun; `npm test` 236/236, typecheck 0 error, build sukses.

## 2026-12-30 — Audit lanjutan: DEMO, legal, proxy/rate limit, dan klaim a11y/performa

- `scripts/launch-check.ts` kini menggagalkan mode produksi bila `public/og-default-demo.png` masih ada (warning di `--staging`) dan menolak `DATABASE_URL` yang masih berisi placeholder (`USER`/`PASSWORD`/`HOST`/`DATABASE`).
- Unit test `resolveClientIp` ditambah untuk skenario spoofing: entri `X-Forwarded-For` paling kiri palsu diabaikan saat `TRUST_PROXY=true`; seluruh header proxy diabaikan saat `TRUST_PROXY=false` (total 234 test).
- Dokumentasi diperbarui: inventaris DEMO/SEED, halaman legal/privasi yang belum tersedia tidak dikarang, batas rate limit in-memory per proses + setup cPanel/LiteSpeed, dan catatan bahwa axe/Lighthouse/Core Web Vitals belum dijalankan pada audit ini.
- `/search` kini selalu `noindex, nofollow` tanpa canonical; `audit:site` memeriksa `/search`, halaman `/500`, `Disallow: /_emdash/`, dan `Disallow: /search` pada `robots.txt`.
- Teks admin paket CCTV yang masih menyebut beranda membaca EmDash diganti agar sesuai kondisi runtime PostgreSQL saat ini.
- Verifikasi lokal: `npm run db:check` ok; `npm run db:migrate` gagal tanpa `DATABASE_URL`; `check:launch` gagal 5 blocker (env lokal belum diisi + `og-default-demo.png`), 4 warning; `check:launch:staging` gagal 2 blocker (`SESSION_SECRET`, `SITE_URL`), 7 warning; placeholder `DATABASE_URL` ditolak saat diuji dengan env sementara.

## 2026-12-30 — Audit homepage, `/about`, dan route legacy

- Homepage tetap merender tepat satu `<h1>` saat hero kosong atau query PostgreSQL gagal; fallback menyediakan tautan katalog.
- `/about` menjadi route publik eksplisit dengan canonical, metadata, dan state kosong aman tanpa klaim bisnis.
- `scripts/site-audit.mjs` tidak lagi mengasumsikan `/posts/welcome`; route legacy hanya diperiksa lewat `SITE_AUDIT_LEGACY_ROUTES`.
- Middleware menolak `/_emdash/*` dengan HTTP 404; selector pencarian legacy dihapus dari client header.
- `npm run audit:site` lulus pada dev server tanpa DB: semua route canonical 200, metadata lengkap, 1 h1 per halaman, canonical konsisten, sitemap/robots valid, security headers terpasang.

## 2026-12-30 — Pemilih gambar dari Pustaka media admin

- Field gambar produk, artikel, brand, penulis, hero, CCTV, dan OG default kini memakai dialog `Pilih dari media`.
- Input URL gambar dikunci agar gambar hanya dipilih dari media library yang sudah diunggah.

## 2026-12-30 — Route editor terpisah untuk collection admin

- Form tambah/edit artikel, hero, CCTV, kategori, brand, tag, dan penulis dipindahkan dari halaman list ke `/admin/<collection>/new` dan `/admin/<collection>/<id>`.
- Halaman list tidak lagi memuat form tersembunyi; aksi edit membuka route editor dan setiap editor punya tombol `Kembali`.

## 2026-12-30 — Dashboard admin mengikuti referensi teal

- Dashboard admin memakai latar biru muda, sidebar teal gelap, card statistik empat kolom, panel inventory donut, bar konten, dan panel trend.
- Semua angka tetap membaca statistik PostgreSQL yang tersedia; tidak menambahkan data bisnis fiktif.

## 2026-12-30 — Workspace editor admin fokus

- Tombol tambah dan aksi edit pada produk, artikel, hero, CCTV, kategori, brand, tag, dan penulis kini membuka workspace editor fokus lebar; daftar disembunyikan sementara agar form panjang tidak terjepit di panel samping.
- Tombol batal mengembalikan tampilan daftar; layout editor tetap responsif dan form grid memakai dua kolom pada desktop.

## 2026-12-30 — Rapikan seluruh shell admin custom

- Admin shell kini punya hierarki visual lebih jelas: breadcrumb kecil, judul responsif, aksi `Lihat situs` di topbar, panel dengan spacing/border/shadow konsisten, toolbar filter yang mudah dibaca, dan target tombol lebih nyaman.
- Navigasi sidebar mobile menutup otomatis setelah menu dipilih.
- Form legacy `Inquiry`/`Redirect` mendapat styling yang sama dengan halaman collection: card, badge status, pesan inquiry, checkbox, select, dan layout responsif.
- Topbar mobile diringkas agar tidak penuh; panel/form tetap satu kolom pada layar kecil.

## 2026-12-29 — Perjelas UX upload Media admin

- Form upload media kini menampilkan label, status file terpilih (nama + ukuran), memvalidasi ekstensi/ukuran di client, dan menonaktifkan tombol **Unggah** sampai file valid dipilih sehingga tidak lagi membingungkan ketika tombol diklik tanpa file.
- Tombol aktif kembali setelah upload gagal agar bisa dicoba ulang; form direset dan status kembali idle setelah upload sukses.

## 2026-12-29 — Perbaiki audit sitemap untuk urlset custom

- `scripts/site-audit.mjs` kini membaca `/sitemap.xml` baik sebagai sitemap index maupun urlset langsung. Sebelumnya sitemap custom dianggap index sehingga audit melaporkan `0 URL(s) checked` dan melewatkan pengecekan status/canonical seluruh URL konten.

## 2026-12-29 — Perbaiki heading/ID duplikat hero beranda

- Hero carousel kini hanya memakai satu `<h1 id="hero-title">` (slide pertama); slide lain memakai `<h2>` tanpa ID duplikat, sehingga `audit:site` tidak lagi gagal karena 3 `<h1>` dan duplikat `hero-title`.

## 2026-12-29 — Hapus EmDash, sitemap/robots custom, hardening proxy & pagination

- Menghapus EmDash dan dependency terkait (`emdash`, `@emdash-cms/blocks`, `@astrojs/react`, `react`, `react-dom`, `@astrojs/vercel`, `@aws-sdk/*`, `ioredis`), plugin SEO Review EmDash, live config, tipe generated, fallback legacy `[slug].astro`, dan komponen `PortableBlock.astro`. Situs kini 100% Astro SSR + Drizzle/PostgreSQL.
- Menambah sitemap/robots custom dari PostgreSQL (`src/lib/seo/sitemap.ts`, route `sitemap.xml.ts`/`robots.txt.ts`) dan menimpanya pada build lokal.
- Menyesuaikan `scripts/launch-check.ts`, `scripts/verify-deploy.mjs`, `scripts/site-audit.mjs`, dan `.env.example` ke environment custom (PostgreSQL, `SESSION_SECRET`, `SITE_URL`, `MEDIA_STORAGE_DIR`, `TRUST_PROXY`).
- Middleware custom kini memasang baseline header yang sebelumnya datang dari EmDash: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, dan `Permissions-Policy` selain CSP/X-Frame-Options/HSTS yang sudah ada.
- Route publik `products`/`posts` dan header navigasi kini tetap 200 dengan empty state saat database belum dikonfigurasi (sebelumnya 500).
- `docs/08-SECURITY.md`, `docs/09-TESTING.md`, `docs/AGENTS.md`, dan `AGENTS.md` diperbarui ke arsitektur custom aktual.
- `normalizePagination` membatasi offset maksimum (default 100.000) untuk mencegah query offset ekstrem.
- Rate limit login/inquiry memakai `resolveClientIp` (`src/lib/security/client-ip.ts`); `X-Forwarded-For` hanya dipercaya dengan `TRUST_PROXY=true` dan mengambil entri paling kanan. Sesi kedaluwarsa dibersihkan setelah login sukses.
- Dry-run importer menambah ringkasan published/total dan jumlah edge relasi cocok/tidak cocok.
- Override `css-select`/`css-what`/`domutils` menutup advisory runtime; `npm audit --omit=dev` 0 vulnerability (sisa 4 moderate dev-only `drizzle-kit`/esbuild).
- Dokumentasi `docs/10-DEPLOYMENT.md`, `docs/13-CPANEL-UPLOAD.md`, `docs/12-OPEN-DECISIONS.md`, dan `README.md` diperbarui ke arsitektur custom cPanel/PostgreSQL.
- Verifikasi: typecheck 0 error/0 warning/0 hint, `npm test` 232/232 lulus, `npm run build` sukses (warning chunk >500 kB hilang).

## 2026-12-29 — Accept uppercase ULID base names for imported media

- `isValidMediaFileName` now allows uppercase letters in the base name while keeping extensions lowercase; fixes `/media/<ULID>~png` returning 404 for EmDash-imported files in `media-library/`.
- Added regression tests for ULID media filename validation and route token round-trip.
- Verification after deploy: media URL returns 200, admin media list shows imported files.


## 2026-12-29 — Fix production media URLs, import relations, and admin ID validation

- Public media URLs are now extensionless `/media/<base>~<ext>` (`mediaUrlForName`, `resolveMediaFileName`, `canonicalMediaUrl`); physical files remain `<base>.<ext>` in `media-library/`. `jpeg` is supported. Fixes production 404 caused by LiteSpeed intercepting image extensions before Node.
- `scripts/import-emdash.ts` rewritten as an idempotent resync: taxonomy kind mapping (`tags` vs product/post `categories`), brand/related relations from EmDash reference tables, post authors/bylines, legacy media URL rewrite in PostgreSQL, and media reference parsing for ID/JSON/URL values. Apply mode upserts and replaces imported child rows; documented as unsafe to re-run after admin edits.
- Normalized `cctv_packages.items` repeater objects (`{item}`) to `string[]` in importer, public repository, and admin repository; added `normalizeCctvItems` tests.
- Admin identifier validation now accepts UUIDs, ULID/imported legacy IDs, and lowercase short slugs (e.g. `about`) while rejecting malformed IDs/traversal; strict UUID validation kept for inquiry IDs.
- Fixed Astro typecheck errors in home/hero, product/post cards, header, listing/detail pages, and admin media copy.
- Verification: `npm run typecheck` 0 error/0 warning/0 hint, `npm test` 224/224 pass, `npm run build` pass. Production resync/deploy verification pending user cPanel run.


## 2026-12-28 — Accept imported EmDash IDs in admin item routes

- Admin item endpoints now accept UUIDs and safe legacy IDs imported from EmDash (`A–Z`, `a–z`, digits, `_`, `-`, max 128 chars).
- Added identifier tests for UUID, imported IDs, and traversal/space rejection.
- Fixes hero edit/delete returning `ID slide tidak valid.` after data import.


## 2026-12-28 — Admin status copy aligned with custom public backend

- Updated admin dashboard, product, article, and hero notices to state current behavior: PostgreSQL custom content appears publicly when published/active.
- Removed stale notices claiming public routes still use EmDash.


## 2026-12-28 — EmDash import foundation

- Added `scripts/import-emdash.ts` and `npm run db:import:emdash`.
- Default mode is read-only dry-run. `--apply` requires `DATABASE_URL`, backs up `data.db`, imports supported custom collections, and copies referenced local media into `MEDIA_STORAGE_DIR`.
- Local dry-run result: `ec_products=0 ec_posts=0 ec_pages=0 ec_brands=0 ec_cctv_packages=0 ec_hero_slides=0 media=0`; no PostgreSQL write occurred.
- Import remains pending on cPanel until source backup, PostgreSQL migration, and production credentials are available.


## 2026-12-28 — Public routes custom backend slice

- Migrated product/article detail, product category/brand, article category/tag, homepage, hero/CCTV reads, and search to PostgreSQL repositories.
- Added `/search` page and `GET /api/search`; query length bounded and results limited to published products/posts.
- Replaced public Portable Text rendering on product/article detail with `renderPortableTextHtml`; headings use `annotateHeadings` for article TOC.
- Added offset pagination to migrated taxonomy routes.
- Verification: `npm run typecheck`, `npm test` (220/220), `npm run build` pass.
- PostgreSQL integration and production route smoke tests remain pending; no EmDash data import performed.


## 2026-12-28 — Next phase: public catalog foundation

- Added public PostgreSQL mappers in `src/utils/public-mappers.ts` for product/post cards, terms, and media URLs.
- Removed EmDash image/search/menu dependencies from public cards, brand/CCTV/hero media, author avatars, and `SiteHeader`.
- Migrated `/products` and `/posts` listing queries to Drizzle repositories with offset pagination.
- `loadPublicSiteSettings` now uses custom settings/defaults; legacy EmDash settings fallback removed for this slice.
- Added mapper self-check `src/lib/content/public-mappers.test.ts`.
- Remaining: detail routes, taxonomy/brand filters, homepage showcase, custom search, data import, and EmDash removal.


Format ringkas per fase. Tanggal memakai ISO (YYYY-MM-DD).

## 2026-12-28 — Irisan 2 Fase 7: admin custom mirip EmDash, CRUD konten, dan media library

### Added

- Shell admin bersama `src/components/admin/AdminLayout.astro` + `src/styles/admin.css` (sidebar, topbar, grup nav, responsif, `.adm-*`/`body.adm-body`) dan helper klien `src/scripts/admin-ui.ts` (`el`, `requireEl`, `apiJson`, `describeApiError`, `showFeedback`, `bindAutoSlug`, `statusBadge`, helper tanggal).
- `src/lib/db/repositories/admin/dashboard.ts`: agregasi statistik dashboard (produk, artikel, halaman, inquiry, redirect aktif).
- `src/lib/api/admin-validation.ts`: validator bersama (teks wajib/opsional, boolean, URL http(s), URL gambar, tanggal opsional, pagination limit/offset, `ValidationErrors`).
- Taksonomi admin: `src/lib/api/admin-taxonomy.ts`, `src/lib/db/repositories/admin/taxonomy.ts`, API `GET/POST /api/admin/categories|brands|tags` dan `GET/PUT/DELETE .../[id]`, serta halaman `/admin/categories`, `/admin/brands`, `/admin/tags` (kategori mendukung `kind=product|post`).
- Produk admin: `src/lib/api/admin-products.ts`, `src/lib/db/repositories/admin/products.ts` (transaksi produk + `product_images` + `product_related`), API `/api/admin/products` + `[id]`, halaman `/admin/products` (repeater spesifikasi/gambar, multi-select produk terkait, jadwal, SEO, featured, status draft/published/archived).
- Artikel admin: `src/lib/api/admin-posts.ts`, `src/lib/db/repositories/admin/posts.ts` (transaksi + `post_tags` + `post_related`), API `/api/admin/posts` + `[id]`, halaman `/admin/posts` (penulis, kategori `kind=post`, tag, artikel terkait, gambar utama, SEO, jadwal).
- Penulis admin: `src/lib/api/admin-authors.ts`, `src/lib/db/repositories/admin/authors.ts`, API `/api/admin/authors` + `[id]`, halaman `/admin/authors`.
- Hero & paket CCTV admin: `src/lib/api/admin-showcase.ts`, `src/lib/db/repositories/admin/showcase.ts`, API `/api/admin/hero` + `[id]` dan `/api/admin/cctv` + `[id]`, halaman `/admin/hero` dan `/admin/cctv`.
- Media library custom: `src/lib/api/admin-media.ts` (deteksi magic bytes JPG/PNG/WebP/GIF/AVIF, validasi nama file, sanitasi nama dasar), `src/lib/media/storage.ts` (simpan/baca/daftar/hapus file persisten di `MEDIA_STORAGE_DIR` atau `./media-library`), API `GET/POST /api/admin/media` + `DELETE /api/admin/media/[name]`, route publik `GET/HEAD /media/[filename]` dengan `Cache-Control: immutable`, `nosniff`, dan `CORP: same-origin`, serta halaman `/admin/media`.
- `src/lib/http/request.ts`: `readLimitedBytes` streaming dan `readLimitedFormData` (multipart wajib, batas byte streaming + allowance 64 KB).
- Test baru 58 (total 219/219 lulus): `admin-taxonomy*`, `admin-products*`, `admin-posts*`, `admin-authors*`, `admin-showcase*`, `admin-media*`, `media/storage`, dan test `readLimitedFormData`.

### Changed

- `/admin/login`, `/admin`, `/admin/inquiries`, `/admin/pages`, `/admin/settings`, `/admin/redirects` memakai shell/komponen admin baru; tautan navigasi ke seluruh modul konten admin ditambahkan (admin-only).
- `src/middleware.ts`: `ADMIN_ONLY_PAGE_PREFIXES` mencakup `authors`, `products`, `posts`, `categories`, `brands`, `tags`, `media`, `hero`, `cctv` di samping halaman admin sensitif yang sudah ada.
- `.gitignore` mengabaikan `media-library`; `.env.example` mendokumentasikan `MEDIA_STORAGE_DIR`.
- `docs/DECISIONS.md`: ADR-059 (shell/CRUD admin custom) dan ADR-060 (media library berbasis file persisten).

### Security

- Semua endpoint admin baru memeriksa role `admin` di handler (di samping middleware), memakai `readLimitedJson`/`readLimitedFormData` dengan batas byte, error generik tanpa detail database, serta `Cache-Control: no-store` dan `X-Content-Type-Options: nosniff` dari helper JSON.
- Upload media memvalidasi tipe dari magic bytes (bukan `Content-Type`/ekstensi klien), menolak SVG/HTML/teks, membatasi 5 MB secara streaming, menghasilkan nama acak aman (`<slug>-<16 hex>.<ext>`), dan route publik menolak traversal/nama tidak valid.
- UI admin merender seluruh data tidak tepercaya lewat DOM `textContent`/`createElement` tanpa `innerHTML`.
- Slug/relasi self pada produk dan artikel ditolak; duplikat slug mengembalikan 409 termasuk unique violation.

### Verified

- `npm run typecheck`: 0 error, 0 warning, 0 hint (214 file).
- `npm test`: 219/219 lulus.
- `npm run build`: sukses (warning chunk admin EmDash >500 kB tetap ada).
- Belum diuji: login/sesi nyata + PostgreSQL (UI/mutasi CRUD), upload media di production, dan build production cPanel.

### Status

- Admin custom kini mencakup shell, dashboard, produk, artikel, halaman, penulis, taksonomi, hero, CCTV, media, settings, redirect, dan inquiry. Editor body konten masih teks minimal (`##`/`###`/paragraf) → Portable Text; belum ada WYSIWYG, preview draf, revisi, atau unggah media inline di editor.
- Route publik produk/artikel/kategori/tag/brand/beranda/hero/CCTV masih membaca EmDash/SQLite. Media library custom belum terhubung ke field media EmDash lama.
- Production `https://securesystem.id` masih 500 untuk route SSR; restart Passenger/verifikasi log cPanel belum dilakukan.

## 2026-12-28 — Irisan 1 Fase 7: settings, halaman statis, dan redirect custom ke publik

### Added

- `src/lib/content/site-settings.ts`, `load-site-settings.ts`: resolusi settings publik (custom PostgreSQL → fallback EmDash → default) dan normalisasi gambar sosial/OG.
- `src/lib/content/page-seo.ts`: builder SEO halaman custom (`seoTitle`, `seoDescription`, `canonicalUrl`, `noindex`, fallback canonical path).
- `src/lib/content/render-portable-text.ts`: renderer Portable Text aman (escape HTML, allowlist blok/mark/link, skip blok tak dikenal) untuk body halaman custom.
- `src/lib/content/public-page.ts`: decoding slug aman dan klasifikasi baris halaman (terbit vs draft/terjadwal vs tidak ada).
- `src/lib/seo/structured-data.ts`: builder JSON-LD `WebSite`/`BlogPosting` yang membersihkan data tidak valid dan serialisasi aman dari breakout `<script>`.
- `src/lib/http/public-redirects.ts`: normalisasi lookup path, validasi tujuan, penggabungan query string, dan deteksi self-loop untuk redirect publik.
- Repository `pages`: `getPageBySlug` (semua status) untuk membedakan "tidak ada baris custom" (fallback EmDash) dari draft (404).
- Unit test baru: `render-portable-text.test.ts`, `site-settings.test.ts`, `page-seo.test.ts`, `public-page.test.ts`, `structured-data.test.ts`, `public-redirects.test.ts` (24 test baru; total 161).

### Changed

- `src/layouts/Base.astro`: memakai settings custom/fallback, merender head SEO, canonical, Open Graph, Twitter, article meta, dan JSON-LD sendiri dengan nonce CSP; `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd` tidak dipakai di halaman publik.
- `src/pages/[slug].astro`: memprioritaskan halaman custom (terbit tampil, draft/terjadwal 404, slug sama menimpa EmDash); fallback ke EmDash bila baris custom belum ada atau DB gagal; body custom dirender lewat renderer aman.
- `src/middleware.ts`: resolusi redirect aktif untuk `GET`/`HEAD` publik dengan normalisasi trailing slash, query string dipertahankan, prefix sistem dilewati, anti self-loop, dan fail-open saat error DB.
- `src/pages/admin/pages.astro` dan `src/pages/admin/index.astro`: teks status menyatakan halaman custom yang terbit sudah tampil di `/{slug}`.
- `src/styles/global.css`: dukungan class alignment Portable Text (`has-text-align-*`).
- `docs/DECISIONS.md`: ADR-058 mencatat keputusan dan konsekuensi Irisan 1.

### Verified

- `npm test`: 161/161 lulus.
- `npm run typecheck`: 0 error, 0 warning, 0 hint (157 file).
- `npm run build`: sukses (warning chunk admin EmDash >500 kB tetap ada).
- Smoke build produksi lokal (tanpa PostgreSQL): `/`, `/products`, `/posts`, `/contact`, `/admin/login` → 200; `/api/health` → 503 `database: not_configured`; `/about` dan `/halaman-tidak-ada` → 404 (konten EmDash lokal tidak berisi halaman tersebut). Header CSP memuat nonce yang sama dengan JSON-LD `WebSite`; canonical dan OG default benar; tidak ada `EmDashHead/BodyStart/BodyEnd`.

### Status

- Pengujian dengan PostgreSQL nyata (baris settings custom, halaman published/draft/override EmDash, redirect aktif, error DB) belum dijalankan di lokal karena PostgreSQL lokal tidak tersedia; perlu verifikasi di production cPanel setelah deploy.
- `/api/health` lokal 503 hanya karena `DATABASE_URL` tidak ada di lingkungan lokal.

## 2026-12-28 — Batas minimum password admin diturunkan menjadi 8 karakter

### Changed

- `src/lib/auth/password.ts`: `PASSWORD_MIN_LENGTH` diubah dari 12 menjadi 8 karakter atas permintaan pemilik; maksimum tetap 128 karakter.
- `docs/DECISIONS.md`: ADR-057 mencatat keputusan dan risiko penurunan batas minimum password admin.

### Verified

- `npm test`: 137/137 lulus (test batas minimum memakai konstanta `PASSWORD_MIN_LENGTH`).
- `npm run typecheck`: 0 error, 0 warning, 0 hint (144 file).
- `npm run build`: sukses (warning chunk admin EmDash >500 kB tetap ada).

## 2026-12-28 — Sinkronisasi panduan env cPanel untuk backend custom

### Changed

- `docs/13-CPANEL-UPLOAD.md`: menambahkan `DATABASE_URL`, `SESSION_SECRET`, `SITE_URL`, dan `DATABASE_POOL_MAX` ke daftar Environment Variables cPanel serta menghapus larangan lama menambahkan `DATABASE_URL` (tidak berlaku untuk backend custom).

## 2026-12-27 — Admin halaman statis (Fase 6b)

### Added

- `src/lib/db/repositories/admin/pages.ts`: `listAdminPages`, `getAdminPageById`, `findAdminPageBySlug`, `createAdminPage`, `updateAdminPage`, dan `deleteAdminPage` terpisah dari repository publik.
- `src/lib/api/admin-pages.ts`: parser/validator input halaman, parser daftar, serializer ringkasan/item, analisis kelayakan edit body Portable Text, dan parser teks editor minimal (`## ` → `h2`, `### ` → `h3`).
- `GET/POST /api/admin/pages` dan `GET/PUT/DELETE /api/admin/pages/[id]`: guard role `admin` ganda, body JSON maks 32 KB, UUID tervalidasi, filter `status=published|draft` + pagination limit 20/maks 50, slug sistem ditolak, duplikat slug 409 (termasuk unique violation), dan 405 dengan `Allow`.
- Validasi halaman: judul maks 160; slug huruf kecil/angka/tanda hubung tunggal maks 100; `isPublished`/`noindex` boolean; judul SEO maks 160; deskripsi SEO maks 320; URL kanonis http/https tanpa kredensial/fragmen/backslash; body maks 20.000 karakter, 200 blok, 4.000 karakter per blok.
- `PUT` yang mencoba mengubah `body` pada halaman dengan blok lanjutan ditolak 409; update metadata/status tanpa `body` tetap diizinkan dan mempertahankan body lama. `publishedAt` diisi saat pertama terbit, dipertahankan saat tetap terbit, dan dikosongkan saat tidak terbit.
- Halaman `/admin/pages`: form tambah/ubah, error per field, filter status, muat lebih banyak, konfirmasi hapus, peringatan halaman belum tampil di route publik, dan peringatan/textarea nonaktif untuk blok lanjutan. Semua nilai dirender via DOM `textContent` tanpa `innerHTML`.
- Tautan ke `/admin/pages` dari `/admin` hanya untuk role `admin`.
- Unit test `src/lib/api/admin-pages.test.ts` dan `src/lib/api/admin-pages-routes.test.ts` (12 test baru; total 137).

### Changed / Security

- `src/middleware.ts`: `/admin/pages` (beserta subpath) masuk daftar halaman admin-only; mutasi tetap melewati `checkSameOrigin` sebagai bagian `/api/admin/*`.
- Respons error API generik tanpa detail database; `no-store` dan `nosniff` tetap diwarisi helper JSON.
- Route publik tidak diubah; halaman custom belum dibaca `src/pages/[slug].astro` dan baru dapat dikelola di backend custom.

### Verified

- `npm run typecheck`: 0 error, 0 warning, 0 hint (144 file).
- `npm test`: 137/137 lulus.
- `npm run build`: sukses (warning chunk admin EmDash >500 kB tetap ada).
- Smoke test build produksi 13/13: `/admin/pages` dan `/admin/pages/` tanpa sesi → 303 login + `no-store` + CSP/XFO; `GET/POST /api/admin/pages` dan `GET/PUT/DELETE /api/admin/pages/[id]` tanpa sesi → 401 JSON generik + `no-store`/`nosniff`; `/`, `/products`, `/contact` → 200; `/api/health` tanpa DB → 503 generik.

### Status

- CRUD halaman, UI, dan mutasi belum diuji dengan sesi login nyata maupun PostgreSQL; `DATABASE_URL` belum tersedia.
- Editor teks belum mendukung gambar, list, link, mark, atau blok Portable Text lanjutan lain; halaman dengan blok tersebut hanya dapat diubah metadata/statusnya.
- Halaman custom belum dipakai route publik `[slug].astro`/head/SEO; EmDash tetap aktif untuk route publik.

## 2026-12-26 — Admin pengaturan situs dan redirect (Fase 6a)

### Added

- `src/lib/db/repositories/admin/site-settings.ts`: `saveSiteSettings` (upsert satu baris `site_settings` id `default`) untuk admin.
- `src/lib/db/repositories/admin/redirects.ts`: repository admin redirect (`listRedirects`, `getRedirectById`, `findRedirectByFromPath`, `createRedirect`, `updateRedirect`, `deleteRedirect`).
- `src/lib/api/admin-settings.ts` dan `src/lib/api/admin-redirects.ts`: parser/validator ketat, serialisasi tanggal ISO, validasi path dan query pagination.
- `src/lib/api/identifiers.ts` (`isUuid`) dan `src/lib/db/errors.ts` (`isUniqueViolation`) untuk validasi/penanganan constraint bersama.
- `GET/PUT /api/admin/settings`: baca dan simpan identitas/SEO dasar; body maks 8 KB; validasi judul, tagline, URL situs (origin http/https tanpa kredensial/path), gambar OG default, dan pemisah judul.
- `GET/POST /api/admin/redirects` dan `GET/PUT/DELETE /api/admin/redirects/[id]`: daftar dengan filter `active` + pagination, buat/ubah/hapus redirect; UUID tervalidasi; kode status 301/302/307/308; duplikat `fromPath` menghasilkan 409 (termasuk unique violation); self-redirect ditolak.
- Halaman `/admin/settings` dan `/admin/redirects` dengan form, error per field, state loading/kosong/error, edit/hapus redirect, muat lebih banyak, dan logout. Semua data dirender via DOM `textContent` tanpa `innerHTML`.
- Tautan ke pengaturan dan redirect dari `/admin` hanya untuk role `admin`.
- Unit test `admin-settings.test.ts`, `admin-settings-routes.test.ts`, `admin-redirects.test.ts`, `admin-redirects-routes.test.ts` (25 test baru; total 125).

### Changed / Security

- `src/middleware.ts`: `/admin/settings` dan `/admin/redirects` (beserta subpath) ditambahkan ke halaman admin-only; mutasi `/api/admin/*` tetap melewati `checkSameOrigin`.
- Validasi path redirect menolak prefix sistem `/admin`, `/api`, `/media`, `/_astro`, `/_emdash`, segmen `.`/`..`, serta percent-encoded traversal (`%2e`, `%2f`, `%5c`); path asal dinormalkan tanpa trailing slash.
- Validasi gambar OG relatif juga menolak percent-encoded traversal.
- API admin baru selalu memeriksa role di handler (defense-in-depth), mengembalikan error generik, dan memakai `no-store`/`nosniff` dari helper JSON.

### Verified

- `npm run typecheck`: 0 error, 0 warning, 0 hint (137 file).
- `npm test`: 125/125 lulus.
- `npm run build`: sukses (warning chunk admin EmDash >500 kB tetap ada).
- Smoke test build produksi 13/13: `GET/PUT /api/admin/settings`, `GET/POST /api/admin/redirects`, dan `GET/PUT/DELETE /api/admin/redirects/[id]` tanpa sesi mengembalikan 401 + `no-store`/`nosniff`; `/admin/settings`, `/admin/settings/`, `/admin/redirects`, `/admin/redirects/` redirect 303 ke login dengan `no-store`; `/` dan `/products` tetap 200.

### Status

- API/UI settings dan redirect belum diuji dengan sesi login nyata maupun PostgreSQL; `DATABASE_URL` belum tersedia.
- `site_settings` belum dipakai head/SEO publik dan `redirects` belum dipakai resolusi route publik; keduanya dihubungkan saat migrasi route.
- EmDash tetap aktif untuk route publik; CRUD produk, artikel, halaman, dan media belum dibuat.

## 2026-12-26 — Proteksi Origin/CSRF dan admin inquiry minimal (Fase 5b)

### Added

- `src/lib/security/origin.ts`: `normalizeOrigin`, `allowedOriginsForRequest`, dan `checkSameOrigin` untuk memeriksa `Origin`, fallback `Referer`, dan `Sec-Fetch-Site` pada metode tidak aman; origin yang diterima adalah `SITE_URL` (bila diset) dan origin dari Host/protokol request tervalidasi.
- `src/pages/api/admin/inquiries/index.ts`: `GET /api/admin/inquiries` dengan filter status dan pagination ketat, hanya untuk role `admin`, respons `no-store` berisi item inquiry yang diserialisasi.
- `src/pages/api/admin/inquiries/[id].ts`: `PATCH /api/admin/inquiries/[id]` untuk mengubah status (`new`/`contacted`/`closed`/`spam`) dengan validasi UUID, body JSON maks 2 KB, 404 untuk ID tak dikenal, dan error generik.
- `src/pages/admin/inquiries.astro`: halaman admin daftar inquiry, filter status, muat lebih banyak, dan ubah status; konten dirender lewat DOM `textContent` (tanpa `innerHTML`), termasuk state loading/kosong/error.
- Tautan ke `/admin/inquiries` di `/admin` untuk role `admin`.
- Unit test `src/lib/security/origin.test.ts`, `src/lib/api/admin-inquiries.test.ts`, dan `src/lib/api/admin-inquiries-routes.test.ts` (22 test baru; total 100).

### Changed

- `src/lib/api/admin-inquiries.ts`: parser daftar/update status, validasi UUID, tipe item, dan serialisasi tanggal ISO.
- `src/middleware.ts`: menerapkan `checkSameOrigin` pada mutasi `/api/admin/*`, halaman `/admin/inquiries`, `/api/auth/login`, dan `/api/auth/logout`; halaman admin-only `/admin/*` (kecuali `/admin/inquiries`) menggunakan guard role `admin`, sedangkan shell admin tetap menerima staf aktif.
- `/admin/inquiries` juga menolak role `editor` dengan 403 di middleware.

### Verified

- `npm run typecheck` lulus 0 error/0 warning/0 hint (122 file).
- `npm test` lulus 100/100.
- `npm run build` sukses (warning chunk admin EmDash >500 kB tetap ada).
- Smoke test build produksi 14/14: health 503 tanpa DB + header keamanan; `/api/admin/inquiries` GET/PATCH tanpa sesi 401; `/admin/inquiries` 303 ke login dengan `no-store`; `/admin/login` dan `/admin/login/` 200; login cross-site/foreign/missing Origin 403; login same-origin mencapai handler dan 503 generik tanpa membocorkan `DATABASE_URL`/stack; logout foreign Origin 403; logout same-origin 200 dengan cookie `HttpOnly; Secure; SameSite=Strict; Path=/`.

### Status

- Mutasi status inquiry dan seluruh UI admin inquiry belum diuji dengan sesi login nyata dan PostgreSQL; `DATABASE_URL` belum tersedia.
- Kebijakan trusted proxy/IP untuk rate limit masih belum diputuskan (lihat ADR-053).
- EmDash tetap aktif untuk route publik; CRUD admin konten lain belum dibuat.

## 2026-12-26 — Audit backend custom sebelum fase mutasi admin

### Fixed

- `src/lib/db/client.ts`: pool PostgreSQL kini punya `connectionTimeoutMillis` 5000 ms dan listener `error` (log generik) agar error idle client tidak mematikan proses.
- `src/lib/api/inquiry.ts`: tolak karakter kontrol/NUL pada nama/pesan, normalisasi CRLF, tolak `sourceUrl` `//` atau mengandung `\`; validasi `productId` tetap ketat.
- `src/pages/api/inquiry.ts`: `productId` harus merujuk produk published sebelum `createInquiry`; ID tidak dikenal menghasilkan 400 per field, bukan 500 FK.
- `src/lib/db/repositories/visibility.ts` + `products.ts` + `brands.ts`: `publicBrandSummary` menghormati jadwal `publishedAt` sehingga brand terjadwal tidak bocor lewat relasi produk.
- `src/pages/api/auth/logout.ts`: cookie dihapus dengan atribut `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`.
- `src/lib/http/json.ts`: respons JSON menambahkan `X-Content-Type-Options: nosniff`.
- `src/middleware.ts`: trailing slash dinormalkan sebelum klasifikasi path admin, sehingga `/admin/login/` tidak terjebak redirect login.
- Unit test tambahan: validasi kontrol/sourceUrl inquiry, jadwal brand, opsi pool/listener error, header JSON (total 78 test lulus).

### Audit findings (belum diperbaiki)

- `npm audit` melaporkan 23 vulnerability (2 low, 11 moderate, 9 high, 1 critical; 19 pada production dependency): mayoritas berasal dari `emdash` dan `@astrojs/vercel` yang belum dihapus; `drizzle-kit`/`esbuild` dev-only. Tidak dilakukan `audit fix --force`.
- `scripts/launch-check.ts` masih memakai environment EmDash (`EMDASH_ENCRYPTION_KEY`, `S3_*`, `REDIS_URL`) dan belum memeriksa `SESSION_SECRET`; `npm run check:launch` gagal 7 blocker di lingkungan tanpa `.env`.
- Rate limit per-IP bergantung pada `clientAddress` Astro; di Passenger, IP proxy bersama atau spoofing `X-Forwarded-For` perlu kebijakan trusted proxy teruji (lihat ADR-053 dan TODO).
- Belum ada Origin/CSRF eksplisit untuk mutasi admin, CRUD admin konten, integration test PostgreSQL, atau pembersihan sesi kedaluwarsa.

## 2026-12-26 — API custom, auth/session admin, dan admin awal (Fase 3–4)

### Added

- `src/lib/http/request.ts` (`readLimitedJson`, `isJsonContentType`) dan `src/lib/http/json.ts` (`jsonResponse`, `methodNotAllowed`).
- `src/lib/security/rate-limit.ts`: fixed-window limiter in-memory dengan batas jumlah key.
- `src/pages/api/health.ts`: `GET /api/health` dengan cek DB timeout 3 detik.
- `src/pages/api/inquiry.ts` + `src/lib/api/inquiry.ts`: validasi inquiry, batas body 16 KB, content-type JSON, honeypot `website`, rate limit, dan error generik; memakai repository `createInquiry`.
- `@node-rs/argon2` 2.2.2 untuk hash/verifikasi password Argon2id (opsi 19 MiB, 2 pass, 1 lane); `node:crypto` Node 22.23.4 belum menyediakan Argon2.
- `src/lib/auth/password.ts`, `session.ts`, `guard.ts`: hash password, token sesi HMAC-SHA256, cookie HttpOnly/Secure/SameSite=Strict, dan guard role.
- `POST /api/auth/login` dan `POST /api/auth/logout`; login memakai rate limit, body limit, dummy Argon2 verify, dan pesan generik.
- Halaman `src/pages/admin/login.astro` dan `src/pages/admin/index.astro`; middleware melindungi `/admin/*` dan `/api/admin/*`, mengisi `locals.authUser` setelah validasi sesi DB, dan memberi `Cache-Control: no-store` pada halaman admin.
- `scripts/create-admin.ts` + script `npm run admin:create` untuk provisioning akun staf tanpa kredensial default.
- `.env.example` mendokumentasikan `DATABASE_URL`, `DATABASE_POOL_MAX`, `SESSION_SECRET`, dan `SITE_URL` di samping variabel EmDash lama.
- Unit test untuk validasi inquiry, body request, rate limit, password Argon2id, sesi/cookie, dan guard role (25 test baru; total 73).

### Security

- Error API selalu generik; `DATABASE_URL`, stack trace, dan detail internal tidak dikembalikan ke klien.
- Sesi disimpan sebagai HMAC token, bukan plaintext; query sesi tidak memilih `password_hash`.
- Login gagal untuk email tak dikenal tetap menjalankan verifikasi Argon2 terhadap hash dummy.
- `next` redirect admin dibatasi ke path `/admin...`.
- `drizzle-orm` dinaikkan dari `0.44.7` ke `^0.45.4` untuk menutup advisory GHSA-gpj5-g38j-94v9 (SQL identifier escaping). `npm audit` setelah perubahan masih melaporkan 23 vulnerability pada dependency tree lain (2 low, 11 moderate, 9 high, 1 critical); belum diaudit/diperbaiki pada irisan ini.

### Verified

- `npm run typecheck` lulus 0 error/0 warning/0 hint; `npm test` 73/73 lulus; `npm run build` sukses.
- Smoke test build produksi: `/api/health` 503 tanpa DB, `/api/inquiry` 400/413/415/429/200 spam/503 tanpa DB, method salah 405, `/admin` redirect 303, `/api/admin/inquiries` 401, `/api/auth/login` GET 405/503 tanpa konfigurasi, error login dengan DB gagal tidak membocorkan URL/stack, `npm run admin:create` menolak env tidak lengkap/koneksi gagal tanpa mencetak password.
- `npm run db:check` tetap lulus.

### Status

- EmDash belum dihapus dan seluruh route publik masih memakai EmDash.
- Login/session nyata dan integration test terhadap PostgreSQL belum dijalankan karena `DATABASE_URL` belum tersedia.
- Rate limiter bersifat per-proses (cocok untuk satu Passenger process); belum ada penyimpanan terdistribusi.
- Belum ada pemeriksaan Origin/CSRF eksplisit untuk mutasi admin; belum ada CRUD admin konten.

## 2026-12-26 — Database custom dan repository layer (Fase 1–2)

### Added

- `docs/MIGRATION-DISCOVERY.md` berisi inventaris awal import/query EmDash, model data, route, risiko, dan migration map.
- `drizzle.config.ts` untuk schema PostgreSQL custom; `DATABASE_URL` opsional untuk `generate`/`check` dan tetap diperlukan saat `migrate`.
- `src/lib/db/schema/index.ts` dengan 18 tabel custom (users, sessions, categories, brands, products, product images, product relations, authors, posts, tags, post tags, post relations, pages, CCTV packages, hero slides, site settings, inquiries, redirects), enum, index, dan relasi.
- `src/lib/db/client.ts` dengan pool `pg` kecil (default 3, maksimum 5) dan inisialisasi lazy.
- Migration awal `drizzle/0000_init_custom_backend.sql` beserta metadata Drizzle.
- `src/lib/db/repositories/` untuk query publik products, posts, categories, brands, pages, site settings, showcase, dan redirects; repository users, sessions, inquiries; repository admin inquiries terpisah di `admin/inquiries.ts`.
- Helper pagination aman (`normalizePagination`, `buildPage`, `escapeLikePattern`) dan visibilitas publik (`publishedProductCondition`, `publishedPostCondition`, `publicCategorySummary`, `publicBrandSummary`).
- Unit test tanpa DB untuk pagination, visibilitas publik (termasuk SQL filter), dan normalisasi email (9 test baru; total 48).
- Script `db:generate`, `db:migrate`, dan `db:check`; dependency `drizzle-orm`, `drizzle-kit`, `pg`, dan `@types/pg`.

### Status

- EmDash belum dihapus dan seluruh route publik masih memakai EmDash.
- Migration SQL sudah digenerate dan lolos `db:check`, tetapi belum pernah dijalankan ke PostgreSQL karena `DATABASE_URL` belum tersedia.
- Integration test repository terhadap PostgreSQL belum dapat dijalankan karena blocker environment yang sama.
- Repository publik memfilter draft/arsip/jadwal di SQL; `password_hash` tidak pernah dikembalikan oleh query sesi.

## 2026-12-23 - Perbaikan seed relasi `products_brand` (setup admin cPanel)

### Fixed
- `seed/seed.json` kini mendeklarasikan relasi `products_brand` (`parentCollection: products`, `childCollection: brands`, `maxChildrenPerParent: 1`) dan mengikat field `products.brand` (sisi `parent`) serta `brands.products` (sisi `child`) ke relasi tersebut.
- Sebelumnya seed merujuk relasi `products_brand` tanpa mendeklarasikannya, sehingga auto-seed/setup situs baru gagal `SEED_ERROR: SchemaError: Relation "products_brand" not found` dan meninggalkan schema parsial. Database lokal tidak terdampak karena relasi pernah dibuat lewat admin.

### Added
- `docs/13-CPANEL-UPLOAD.md` Troubleshooting I: import EmDash menolak target yang masih berisi `_emdash_relations` dan `_emdash_redirects` seed; backup `data.db`, kosongkan dua tabel itu, lalu ulangi analyze/confirm. Tahap 7 juga diperbarui: paket export membawa media, dan opsi `--use-target-title`/`--map-principal` didokumentasikan.

### Verified
- Reproduksi lokal dan retry pada salinan database parsial: `POST /_emdash/api/setup` mengembalikan HTTP 200, schema lengkap 6 koleksi, 42 field, 3 relasi (`products_brand`, `posts_related_posts`, `products_related_products`).
- Wizard setup admin selesai (`marketing.asatechid@gmail.com`), lalu migrasi konten `emdash site export/import` ke `https://securesystem.id` selesai dan terverifikasi: 31 entry, 24 media, 7 koleksi, 47 field, 14 term, 163 revisi; receipt `sha256:5d62dac49af7a182a3ee3006bbeac8d2bf82ee3c9a450e6cd0cb18ed1c913750`.
- `npm test` 39/39 lulus; `npm run typecheck` 0 error/0 warning/0 hint (73 file); `npm run build` lulus.

## 2026-12-22 - Panduan upload cPanel & status domain

### Added
- `docs/13-CPANEL-UPLOAD.md`: panduan operasional upload/deploy cPanel DomaiNesia (isi zip, perintah build paket, extract, Create Application, env, NPM Install, permission, DNS/SSL, setup admin, migrasi konten, verifikasi, troubleshooting, deploy ulang, checklist).
- `docs/README.md`: mendaftarkan dokumen 13.

### Verified
- Domain `securesystem.id`: `clientHold` sudah dicabut; A record `36.50.77.147`, NS `ns1/ns2.domainesia.net`, HTTPS aktif. Halaman masih placeholder DomaiNesia (aplikasi Node belum melayani domain). `npm run verify:deploy -- https://securesystem.id`: 4/13 PASS — DNS, NS, HTTPS, dan `/` 200 lulus; header keamanan, sitemap, robots, dan rute admin belum (404) karena belum lewat Passenger.
- Akun cPanel aktif dikonfirmasi `securesy` (`/home/securesy`, IP `36.50.77.147`); seluruh path di panduan disesuaikan.
- Perubahan lokal di-commit dan di-push ke `origin/main` (`0ee80ae`, `a6be471..0ee80ae`). Repo GitHub bersifat publik — data `.db` lama masih ada di history dan perlu dibersihkan/di-private-kan.
- Ditambahkan bagian "Alternatif — deploy lewat GitHub dari Terminal" di `docs/13-CPANEL-UPLOAD.md`.

## 2026-12-12 — Dukungan deployment cPanel (Node.js App / Passenger)

### Added
- `app.js` sebagai entry point Passenger yang mengimpor `dist/server/entry.mjs`; cPanel mengisi `PORT`, sedangkan `HOST` diarahkan ke `127.0.0.1`.
- Paket upload siap cPanel di `deploy/` (di-ignore Git): `asatech-cpanel.zip` (dist final + `data.db` kosong ter-migrasi + `uploads/`), `README-cpanel.txt` (langkah cPanel/DomaiNesia), dan `env-cpanel.txt` (nilai environment termasuk kunci enkripsi baru).
- `scripts/verify-deploy.mjs` + `npm run verify:deploy`: pemeriksaan DNS, sertifikat HTTPS, header keamanan, `sitemap.xml`, `robots.txt`, redirect admin, dan halaman setup admin; exit code 1 bila ada kegagalan.
- Bagian 14.4 di `docs/10-DEPLOYMENT.md`: nilai final deployment `securesystem.id` dan cara memakai skrip verifikasi.
- Bagian 14 di `docs/10-DEPLOYMENT.md`: prasyarat (Node >= 22.23.4, Setup Node.js App, HTTPS), alur build/install, environment, migrasi database kosong, migrasi konten lewat `emdash site export/import`, dan daftar kesalahan umum.

### Changed
- Untuk deployment non-Vercel, `cacheDir` diarahkan ke `./.astro` sehingga session filesystem tidak tersimpan di `node_modules` dan tidak hilang saat `npm ci`.
- `.env.example` menambahkan catatan `NODE_ENV`/`HOST` untuk cPanel.

### Preserved
- Konfigurasi Vercel (`VERCEL=1`) tidak berubah. cPanel memakai jalur Node yang sudah ada: adapter Node, SQLite `data.db`, media `uploads/`.

### Verified
- `npm run typecheck` dan `npm run build` dijalankan ulang setelah perubahan konfigurasi (lihat laporan sesi). Deployment cPanel aktual belum diuji karena akses server belum tersedia.

## 2026-12-12 — Perbaikan visibilitas konten Hero Section

### Fixed
- Konten hero (badge, headline, subheadline, CTA) tidak tampil karena aturan tipografi menetapkan `opacity: 0` tanpa state pemulih. Semua elemen kini terlihat secara default sehingga tetap terbaca meski JavaScript gagal.
- Animasi masuk dipindahkan ke CSS (`@keyframes hero-fade-up`) yang dipicu kelas `hero-slide--active`, menghapus ketergantungan pada timing kelas `hero-slide--entering`/`hero-slide--exiting` di JavaScript.
- Menambahkan latar gradien pada `.hero-slide` sebagai fallback ketika slide belum memiliki `background_image`, sehingga teks tetap kontras.
- `prefers-reduced-motion: reduce` tetap mematikan animasi dan menampilkan konten langsung.
- Gambar latar hero memakai `sizes="100vw"` dan `quality={85}` agar browser memilih kandidat `srcset` terbesar untuk area full-bleed, bukan versi 736px.

### Verified
- `npm run typecheck` 0 error (72 file), `npm run build` lulus, dan CSS hasil build tidak lagi memuat `opacity: 0` pada elemen konten hero.

## 2026-11-30 — Persiapan deployment Vercel

### Added
- Konfigurasi bersyarat `VERCEL=1`: adapter Vercel, Neon PostgreSQL untuk database, Cloudflare R2 melalui S3 untuk media, dan Redis untuk session Astro.
- Validasi fail-fast untuk seluruh credential production serta template `.env.example` tanpa secret.
- Panduan migrasi resmi `emdash site export/import`, migrasi schema, Preview, dan pemeriksaan persistence.

### Changed
- Target database Vercel diganti dari Turso/libSQL ke Neon PostgreSQL atas pilihan pemilik; dependency libSQL production diganti driver `pg` dan pool dibatasi lima koneksi per instance.

### Preserved
- Development lokal tetap memakai adapter Node, `data.db`, `uploads/`, dan cache memori; data lokal tidak dimigrasikan atau ditimpa.

### Verified
- Typecheck, 39/39 unit test, build Node lokal, build simulasi Vercel, `npm audit` (0 vulnerability), dan `git diff --check` lulus. Koneksi cloud belum diuji karena credential belum tersedia.

## 2026-11-30 — Motion kartu dan smooth scroll

### Added
- GSAP `ScrollTrigger` memberi reveal sekali pada kartu produk, artikel, paket CCTV, merek, dan kategori saat masuk viewport: fade, lift, scale, tilt, stagger, serta zoom-out media.
- Motion mini memberi hover lift, scale, zoom media, dan tilt responsif terhadap posisi pointer hanya pada perangkat dengan hover/pointer presisi.
- Lenis memberi smooth wheel scrolling dan anchor scrolling, disinkronkan dengan ticker GSAP.

### Accessibility
- `prefers-reduced-motion: reduce` mematikan initializer animasi dan smooth scroll; perilaku native tetap tersedia.
- Touch device tidak menerima hover animation.

### Verified
- Typecheck, 39/39 unit test, build produksi, `npm audit` (0 vulnerability), dan `git diff --check` lulus. Warning chunk admin EmDash >500 kB tetap dikenal.

## 2026-11-25 — CTA tanya dan checkout WhatsApp

### Changed
- Semua detail produk dan kartu paket CCTV kini memiliki dua CTA terpisah: **Tanya via WhatsApp** dan **Checkout via WhatsApp**.
- CTA tanya mengirim konteks nama + tautan produk. CTA checkout memakai template identitas, detail pemesanan, dan ringkasan yang diberikan pemilik.
- Kedua CTA menyesuaikan sapaan saat diklik berdasarkan waktu `Asia/Jakarta`: pagi sebelum 11.00 WIB, siang sebelum 15.00 WIB, lalu sore. Checkout produk mengikuti quantity selector dan menghitung subtotal; paket memakai quantity awal 1. Harga tidak valid tetap kosong.

### Verified
- Typecheck, 39/39 unit test, build produksi, dan `git diff --check` lulus. Build tetap memiliki warning chunk admin EmDash >500 kB yang sudah dikenal.

## 2026-11-25 — Paket CCTV dikelola lewat EmDash

### Added
- Collection non-routable `cctv_packages` dengan nama, deskripsi, foto, harga, isi paket, status jasa pasang, dan urutan tampil.
- Enam paket dari data statis dimigrasikan menjadi konten terbit EmDash tanpa mengubah nama, harga, atau kelengkapan. Tiga foto yang sudah tersedia diunggah ke Media Library dan dipasang pada paket terkait; paket tanpa foto tetap memakai placeholder jujur.
- Beranda membaca paket terbit dari CMS, mengurutkan berdasarkan `display_order`, serta menampilkan empty state bila belum ada paket.

### Removed
- Fitur ikon kategori produk dihapus seluruhnya: collection `product_category_profiles`, query profil, prop/media kategori, fallback SVG `CategoryIcon`, dan menu admin terkait.
- Tile kategori kini hanya menampilkan nama, jumlah produk, dan panah.

### Verified
- Backup DB dibuat di `C:\Users\alfim\AppData\Local\Temp\opencode\asatech-data-before-cctv-cms.db` sebelum migrasi.
- Seed validation, typecheck, 39/39 unit test, build, `git diff --check`, dan production site audit lulus; schema aktif berisi `cctv_packages` dan tidak lagi berisi `product_category_profiles`.
- Chrome/CDP memverifikasi enam paket dalam urutan 1–6, tiga foto CMS + tiga placeholder, CTA WhatsApp aktif pada semua paket, delapan tile kategori tanpa media/ikon, dan tanpa overflow horizontal.

## 2026-11-25 — Quantity selector minimalis

### Added
- `QuantitySelector.astro` reusable memakai Tailwind CSS dan ikon `@lucide/astro`: pill 164×64px, radius 9999px, latar `#F5F5F5`, label 16px, nilai 20px, serta tombol 48px dengan hover/active 150ms.
- Field CMS opsional `products.stock` (angka ≥ 0) menjadi batas maksimum quantity tanpa mengarang stok produk. Schema diterapkan dengan `--no-content`; backup DB dibuat di temp sebelum perubahan.
- Interaksi vanilla JavaScript mendukung tombol minus/plus, minimum 1, maksimum stok bila tersedia, status disabled, dan keyboard native button.

### Changed
- CTA detail produk memakai quantity selector baru; paket CCTV tetap tanpa selector. Quantity masih mengisi template WhatsApp dan menghitung subtotal/total.
- Tailwind CSS 4 terintegrasi lewat plugin Vite resmi; ikon memakai paket resmi `@lucide/astro` setelah paket lama `lucide-astro` terdeteksi deprecated dan langsung dihapus.

### Verified
- Seed validation, typecheck, 39/39 unit test, build produksi, `git diff --check`, dan production site audit lulus.
- Chrome/CDP memverifikasi ukuran 164×64px, radius 9999px, latar `rgb(245, 245, 245)`, jarak label 12px, nilai awal/minimum 1, alur 1 → 3 → 2, tombol plus nonaktif pada maksimum 2, serta pesan WhatsApp tetap menghitung quantity 3 menjadi total Rp 600.000.

## 2026-11-25 — Template pemesanan WhatsApp

### Changed
- Pesan WhatsApp memakai template pemesanan pelanggan dengan bagian identitas, detail produk, quantity, harga, subtotal, ringkasan, serta permintaan konfirmasi pembayaran/pengiriman.
- Detail produk satuan memiliki input quantity minimal 1. Saat WhatsApp diklik, quantity, subtotal, total quantity, dan total harga dihitung dari harga produk dan dimasukkan ke pesan.
- Sapaan dipilih saat klik berdasarkan waktu `Asia/Jakarta`: pagi sebelum 11.00 WIB, siang sebelum 15.00 WIB, lalu sore.
- Nama, tautan, dan harga satuan produk diisi otomatis. Paket CCTV tetap CTA sederhana tanpa input quantity; harga invalid tidak menghasilkan total karangan.

### Verified
- Typecheck, 39/39 unit test, build produksi, dan `git diff --check` lulus.
- Production site audit PASS dengan 16 warning LiveSearch yang sudah dikenal.
- Audit Chrome/CDP mengubah quantity 2 lalu 3 pada CTA yang sama: sapaan WIB terisi, klik berulang tetap memperbarui pesan, dan harga Rp 200.000 menghasilkan subtotal/total Rp 600.000 untuk quantity 3.

## 2026-11-24 — Placeholder button marketplace produk

### Changed
- Detail produk satuan selalu menampilkan button ikon Shopee dan Tokopedia di bawah WhatsApp. Button tetap nonaktif dan berlabel aksesibel saat URL belum diisi; otomatis menjadi tautan saat URL CMS valid tersedia.
- Paket CCTV tidak memakai placeholder marketplace.

### Verified
- Typecheck, 37/37 unit test, dan `git diff --check` lulus.

## 2026-11-24 — Teks pembelian dibatasi ke produk satuan

### Changed
- Detail produk satuan menampilkan heading “Tanya atau beli produk ini” dan teks “Pesan via WhatsApp atau beli melalui marketplace yang tersedia.”
- Kartu paket CCTV memakai teks khusus “Pesan paket ini melalui WhatsApp.” tanpa menyebut marketplace.

### Verified
- Typecheck, 37/37 unit test, dan `git diff --check` lulus.

## 2026-11-24 — Marketplace dipindahkan di bawah WhatsApp

### Changed
- CTA detail produk memakai baris WhatsApp utama; Shopee/Tokopedia tampil pada baris terpisah di bawahnya dengan ikon toko SVG dan nama marketplace.
- Baris marketplace tetap disembunyikan bila produk belum memiliki URL marketplace valid.

### Verified
- Typecheck, 37/37 unit test, dan `git diff --check` lulus.

## 2026-11-24 — Teks CTA produk disederhanakan

### Changed
- Keterangan teknis CTA diganti teks berorientasi tindakan dan menyesuaikan kanal yang tersedia: WhatsApp, marketplace, atau keduanya.

### Verified
- Typecheck, 37/37 unit test, dan `git diff --check` lulus.

## 2026-11-24 — Email dipindahkan dari produk ke footer

### Changed
- CTA detail produk dan paket CCTV tidak lagi menampilkan email; pembelian/inquiry produk memakai WhatsApp dan marketplace yang tersedia.
- Footer menampilkan alamat email tervalidasi dari `INQUIRY_EMAIL` sebagai tautan `mailto:`. Nilai tetap berasal dari environment, bukan source.
- Halaman `/contact` menampilkan email dan WhatsApp resmi dari environment dengan empty state aman bila keduanya tidak tersedia.

### Verified
- Typecheck, 37/37 unit test, build, production site audit, dan `git diff --check` lulus.
- HTML detail produk tidak memiliki button “Kirim email” dan CTA WhatsApp tetap tersedia. Beranda juga tidak lagi menampilkan email pada kartu paket.
- `/contact` mengembalikan 200 serta menampilkan email dan WhatsApp resmi; production site audit tetap PASS.

## 2026-11-24 — Pembelian WhatsApp dan marketplace per produk

### Added
- Produk memiliki field CMS opsional `shopee_url` dan `tokopedia_url`; button hanya tampil pada detail produk bila URL per produk tersedia dan valid.
- URL marketplace dibatasi ke HTTPS dan domain resmi Shopee/Tokopedia. Tautan eksternal memakai `noopener noreferrer sponsored`.
- Pesan WhatsApp tetap dibentuk dari produk yang sedang dipilih: nama produk dan URL canonical detail produk.

### Verified
- Seed schema valid dan diterapkan ke database lokal dengan `--no-content --on-conflict update`; dua field dibuat tanpa mengganti konten produk, setelah backup lokal di temp.
- `npx emdash doctor`, typecheck, 37/37 unit test, build, production site audit, dan `git diff --check` lulus.
- HTML produksi memuat pesan WhatsApp dengan nama + URL produk terpilih; button marketplace tetap tersembunyi saat URL produk belum diisi.

## 2026-11-24 — P1 quality gate responsif dan aksesibilitas

### Fixed
- Target sentuh skip link, breadcrumb, filter katalog, aksi section, taxonomy, tautan kartu produk/artikel, dan navigasi footer dinaikkan ke minimum 44px.
- Focus offset tautan kartu produk diperjelas tanpa menambah JavaScript atau dependency.

### Verified
- Chrome headless/CDP pada 375, 390, 768, 1024, 1280, dan 1440px untuk `/`, `/products`, `/posts`, dan `/about`: tanpa overflow horizontal, ID duplikat, gambar tanpa alt, atau H1 invalid.
- Escape menutup menu mobile dan mengembalikan fokus ke trigger; screenshot beranda, katalog, detail produk, dan detail artikel diperiksa.
- `npm run typecheck`, 35 unit test, build produksi, `npm audit`, `git diff --check`, dan `audit:site --production` lulus. Warning LiveSearch server-side label dan bundle admin >500 kB tetap dikenal.

### Limitations
- Axe/screen reader formal belum tersedia. Media produk/merek EmDash memakai rasio CSS stabil tetapi sebagian elemen `<img>` tidak memiliki atribut HTML width/height; srcset/lazy/LCP aktual masih perlu trace performa.

## 2026-11-24 — P0 aman: kontak, CTA, error handling, dependency

### Added
- Environment lokal terabaikan Git berisi kontak resmi: WhatsApp internasional dan email marketing; nilai kontak tidak dimasukkan ke source atau dokumentasi publik.
- CTA paket CCTV memakai resolver inquiry yang sama dengan detail produk, termasuk judul paket dan URL section beranda.

### Fixed
- Route katalog, merek, kategori produk, artikel, kategori artikel, dan tag kini mengembalikan error 500 saat query taxonomy gagal, bukan menyamarkannya sebagai 404 atau daftar kosong.
- Alt gambar paket Hikvision ColorVu dan HiLook diperbaiki agar merek/konteks tidak keliru.
- `InquiryCta` mendukung heading kontekstual tanpa ID duplikat saat dirender pada enam kartu paket.

### Security
- `npm audit fix` memperbarui Astro ke 7.4.13, `@astrojs/node` ke 11.1.14, Hono ke 4.13.21, dan `@hono/node-server` ke 2.1.11 melalui lockfile; `npm audit` kembali 0 vulnerability.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.
- `npm run audit:site -- --base http://localhost:4331 --production` → PASS.
- Build produksi dengan env kontak merender tautan WhatsApp dan email tervalidasi pada paket CCTV; nilai kontak tetap hanya di environment.
- `npm run check:launch:staging`: encryption key dan dua kanal inquiry PASS; blocker tersisa domain dan `data.db` tracked.

## 2026-11-21 — Merek menggantikan kategori populer

### Changed
- Section “Kategori populer” pada `/products` diganti menjadi grid Merek dari collection `brands`.
- Setiap tile merek membuka daftar produk berdasarkan relasi merek; filter kategori tetap tersedia pada katalog.
- Grid merek memakai kolom adaptif dengan lebar minimum dan tile selebar sel agar layout tetap rata pada mobile, tablet, dan desktop.

## 2026-11-21 — Judul kategori tampil utuh

### Fixed
- Nama pada tile Kategori pilihan tidak lagi dibatasi dua baris; teks panjang membungkus penuh tanpa terpotong.
- Grid desktop dikurangi dari delapan menjadi empat kolom agar judul terbaca mendatar dan kata tidak terpecah.

## 2026-11-21 — Search dan navbar diperbesar

### Changed
- Search mengisi sisa lebar header desktop, memakai tinggi 3rem, focus ring jelas, dan dropdown selebar input.
- Navbar desktop dirapikan dengan tinggi konsisten, area klik lebih besar, active underline, serta tagline hanya pada layar lebar agar menu tidak berhimpitan.
- Trigger menu mobile mendapat ikon dan target sentuh lebih besar; search mobile tetap satu baris penuh.

## 2026-11-21 — Footer katalog terstruktur

### Changed
- Footer publik memakai susunan responsif empat kolom: identitas, ASATECH, Bantuan dan Dukungan, serta Katalog.
- Area copyright dipisahkan seperti footer storefront; kontak dan sosial tetap tidak dirender sampai data resmi tersedia.
- Footer menampilkan metode pembayaran terkonfirmasi BCA, Mandiri, BNI, BRI, dan GoPay serta layanan pengiriman SiCepat, KiriminAja, JNE, dan J&T Express.

## 2026-11-21 — Placeholder foto paket CCTV

### Added
- Kartu paket CCTV memiliki area media 4:3 dengan placeholder kamera SVG, label “Foto segera hadir”, dan label aksesibel spesifik per paket.
- `CctvPackageCard` menerima `image` dan `imageAlt` opsional agar foto aktual dapat dipasang tanpa mengubah layout.

## 2026-11-12 — Paket pemasangan CCTV di beranda

### Added
- `src/components/CctvPackageCard.astro` untuk kartu paket responsif dengan harga, daftar perangkat, status jasa pasang, dan catatan konfirmasi.
- Beranda menampilkan 6 paket CCTV dari brosur pemilik: Hikvision analog 2 MP, Hikvision ColorVu audio 5 MP, Dahua audio 5 MP, Uniview audio 2 MP, HiLook analog 2 MP, dan Hikvision IP 2 MP.

### Safety
- Kamera satuan dan paket CCTV solar panel pada brosur tidak dimasukkan sesuai instruksi pemilik.
- Hanya informasi yang terbaca jelas ditranskripsikan; kode model yang kabur tidak ditebak.
- CTA paket dinonaktifkan sampai kanal penawaran tersedia. Catatan jasa pasang mengikuti keterangan brosur.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-12 — Logo ASATECH pada shell publik

### Changed
- `src/components/Logo.astro` memakai aset `public/LOGO ASATECH.png` sebagai identitas visual di header dan footer, menggantikan wordmark placeholder.
- Logo memiliki dimensi intrinsik, ukuran responsif, alt dari judul situs, dan tautan ke beranda.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-09 — Tile merek hanya menampilkan logo

### Added
- Route `/products/brand/{id}` menampilkan produk terbit yang terhubung ke merek, lengkap dengan empty state dan pagination cursor.
- Field referensi balik `brands.products` memakai relasi `products_brand` yang sudah ada, sehingga filter tidak memerlukan SQL langsung.

### Changed
- `src/components/BrandTile.astro` menghapus nama merek dari tampilan visual dan memperbesar area logo; nama tetap tersedia sebagai teks khusus pembaca layar.
- Tile merek pada beranda kini menjadi tautan ke katalog merek terkait; merek tanpa logo tetap memakai inisial sebagai fallback visual.
- `CatalogLayout` dan `CatalogFilters` mendukung filter aktif non-kategori.

### Verified
- `npx emdash seed seed/seed.json --validate` lulus.
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-07 — Ikon kategori dapat dikelola lewat EmDash

### Added
- Collection non-routable `product_category_profiles` dengan field nama, slug taxonomy unik, dan image untuk unggah ikon/foto melalui EmDash Media Library.
- `src/utils/category-profile.ts` memetakan profil CMS ke taxonomy berdasarkan slug.

### Changed
- `src/components/CategoryTile.astro` memprioritaskan image dari CMS dan memakai ikon SVG kontekstual sebagai fallback.
- `src/pages/index.astro` dan `src/pages/products/index.astro` memuat profil ikon beserta cache hint-nya.
- Schema lokal aktif dan `seed/seed.json` disinkronkan tanpa memodifikasi tabel internal EmDash.

### Verified
- `npx emdash seed seed/seed.json --validate` lulus.
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-07 — Ikon kontekstual kategori pilihan

### Added
- `src/components/CategoryIcon.astro` — ikon SVG orisinal untuk kategori CCTV/kamera, DVR, NVR, switch, monitor, power supply, PoE/midspan, aksesori, dan fallback perangkat umum.

### Changed
- `src/components/CategoryTile.astro` memilih ikon berdasarkan nama/slug kategori, menggantikan ikon grid generik yang sama pada seluruh kategori. Ikon mengikuti `currentColor`, token, hover, dan tidak memakai aset pihak ketiga.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-07 — Pelunakan visual storefront

### Changed
- `src/styles/tokens.css` — permukaan dibuat lebih hangat, header navy dilunakkan, radius diperbesar, dan shadow dibuat lebih natural.
- `src/styles/global.css` — heading lebih ekspresif, jarak section lebih lega, page/section heading mendapat aksen vertikal, dan kartu memakai radius serta hover lift yang lebih halus.
- `src/pages/index.astro` — intro mendapat depth dekoratif ringan dan visual card sedikit miring tanpa animasi berat.
- `src/components/CategoryTile.astro` dan `BrandTile.astro` — hover lebih responsif dengan lift kecil dan perubahan aksen.
- `src/components/InquiryCta.astro` — CTA memakai surface hangat dan aksen sekunder agar tidak terasa seperti panel administratif.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus, termasuk kontras WCAG AA.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-07 — Realignment seluruh konsep halaman publik

### Changed
- `src/components/SiteHeader.astro` — navigasi desktop mendapat menu kategori berbasis taxonomy CMS dengan jumlah produk dan tautan katalog; search tetap dominan, mobile tetap disclosure keyboard-native.
- `src/components/SiteFooter.astro` — footer commerce memakai permukaan navy industrial, aksen oranye, dan struktur link faktual tanpa payment/courier/contact palsu.
- `src/pages/products/[slug].astro` — detail produk memakai komposisi galeri 45% / ringkasan 55%, media 1:1, summary card sticky desktop, commerce panel beraksen, dan section informasi terpisah.
- `src/pages/posts/index.astro` — listing editorial mendapat panel hasil dengan heading dan jumlah artikel.
- `src/pages/[slug].astro` — halaman informasi memakai surface card industrial dengan heading beraksen.
- `src/pages/404.astro` — state 404 diperjelas dengan kode visual dan aksi pemulihan valid.
- Pola seluruh halaman mengikuti konsep dense technical commerce; identitas, aset, data, dan source code Vins Teknik tidak disalin.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-07 — Katalog product-first terinspirasi pola Vins Teknik

### Added
- `src/components/CatalogLayout.astro`, `CatalogFilters.astro`, dan `CatalogFilterList.astro` — layout katalog reusable dengan sidebar kategori desktop, disclosure mobile keyboard-native, toolbar jumlah hasil, active chip, dan reset.

### Changed
- `src/pages/products/index.astro` — listing lebih padat: kategori populer, 20 produk per cursor page, filter kategori, toolbar hasil, dan grid 2/3/4/5 kolom yang sudah ada.
- `src/pages/products/category/[slug].astro` — memakai layout katalog sama, active filter, reset, serta empty state pemulihan.
- Adaptasi hanya pola discovery katalog. Brand, aset, produk, harga, rating, promo, cart, dan source code Vins Teknik tidak disalin.

### Verified
- `npm run typecheck` lulus.
- `npm test` → 35/35 lulus.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-07 — Spesifikasi desain ASATECHID Commerce

### Changed
- `docs/DESIGN.md` ditulis ulang sebagai spesifikasi desain ASATECHID yang ringkas dan implementable: arah visual industrial, token provisional, information architecture aktual, app shell, homepage, product card, katalog, detail produk, artikel, state, aksesibilitas, performa, SEO, dan acceptance checklist.
- `docs/TODO.md` mendapat Phase 10 terperinci: audit baseline, token/primitif, app shell, homepage, product card, katalog/filter, detail produk, fitur kondisional, serta quality gate. Full checkout digeser menjadi Phase 11.
- Vins Teknik tetap menjadi referensi pola pengalaman e-commerce, bukan sumber brand, aset, data, source code, atau desain pixel-perfect.
- Route canonical proyek (`/products`, `/products/category/*`, `/posts`) dan inquiry-first MVP dipertahankan; cart/checkout, promo, rating, tracking, dan fitur lain tetap kondisional pada data/backend nyata.

### Added
- `src/components/ProductCardSkeleton.astro` — skeleton katalog 1:1 dengan grid responsif dan fallback reduced-motion.
- Token status `--color-info` beserta pasangan test kontras pada surface.

### Changed
- `src/components/SiteHeader.astro` — search mobile kini selalu terlihat pada baris kedua; menu disclosure tidak lagi menyembunyikan search; header utama memakai permukaan navy industrial yang kontras dengan nav putih.
- `src/pages/index.astro` — intro katalog dirombak menjadi hero industrial navy-oranye dengan headline baru, dua CTA valid, dan visual wordmark ASATECHID berbasis CSS.
- `src/styles/global.css` — kartu mendapat hover lift ringan dan border aksen, tetap tunduk pada reduced motion global.
- `src/components/SiteFooter.astro` — kelompok “Kontak & layanan” disembunyikan sampai data resmi tersedia.
- `src/components/ProductCard.astro` — fallback visual berada di belakang media sehingga URL gambar rusak tetap punya state stabil tanpa handler inline.
- `docs/TODO.md` — Phase 10.0–10.4 dan quality gate diperbarui sesuai hasil slice pertama.

### Verified
- `npm run typecheck` → 59 file, 0 error / 0 warning / 0 hint.
- `npm test` → 35/35 lulus.
- `npm run build` → sukses; warning chunk admin >500 kB tetap ada.

## 2026-11-02 — Phase 9 P0: realignment storefront katalog

### Added
- `src/components/BrandTile.astro` dan `CategoryTile.astro` — tile data-driven untuk merek dan kategori.
- `docs/DECISIONS.md` ADR-035 — route Inggris dipertahankan, hero/banner lama dihapus, realignment dikerjakan sebagai vertical slice P0.

### Changed
- `src/styles/tokens.css` — token semantik katalog provisional, container 1280px, gutter 16/24px, radius 6/10/16px, status colors, dan palet kontras AA.
- `src/components/SiteHeader.astro` — shell catalog-first dengan search dominan, tautan semua produk, nav desktop, dan menu mobile; cart palsu dihapus.
- `src/components/SiteFooter.astro` — struktur katalog/perusahaan/kontak; layanan yang belum dikonfigurasi tidak diklaim tersedia.
- `src/components/ProductCard.astro` — media 1:1 `object-contain`, judul dua baris, harga tabular, diskon turunan, dan state opsional rating/sold/out-of-stock tanpa data karangan.
- `src/pages/index.astro` — hero carousel dan banner DEMO dihapus; homepage menjadi merek, kategori, produk terbaru, rekomendasi, semua produk, dan artikel.
- `src/pages/products/index.astro` — category tiles dan heading hasil katalog.
- `src/pages/products/[slug].astro` — gambar utama memakai `object-fit: contain`.
- `src/scripts/public-client.ts` — initializer carousel dilepas.
- Komponen/script homepage lama yang tak lagi dipakai dihapus: `HeroCarousel.astro`, `PromoBanner.astro`, `QuickCategoryCard.astro`, `FilterTabs.astro`, dan `hero-carousel.ts`.
- `scripts/site-audit.mjs` — route produk inti ditemukan dari homepage, bukan slug seed lama yang sudah tidak ada di database.
- `docs/TODO.md` dan `docs/12-OPEN-DECISIONS.md` diperbarui sesuai status serta keputusan Phase 9.

### Verified
- `npm run typecheck` → 58 file, 0 error / 0 warning / 0 hint.
- `npm test` → 35/35 lulus, termasuk pasangan token dan normalisasi PortableText.
- `npm run build` sukses; warning chunk admin >500 kB tetap ada.
- `npm run audit:site -- --base http://localhost:4323 --production` → PASS; 7 URL sitemap, 20 link internal, 16 warning label LiveSearch yang sudah dikenal.
- `npm run check:launch:staging` dijalankan dan gagal sesuai blocker: `EMDASH_ENCRYPTION_KEY` serta `EMDASH_SITE_URL`; warning kontak, DEMO, OG image, dan history DB tetap ada.

### Fixed
- Homepage kini mengembalikan error server saat query CMS gagal, bukan menyamarkan kegagalan sebagai collection kosong.
- Produk terbaru, rekomendasi, dan semua produk tidak lagi menduplikasi entry; rekomendasi disembunyikan bila tidak ada produk pilihan tersisa.
- Field kartu yang belum ada di schema (`compare_at_price`, stok numerik, rating, review count, sold count) dihapus dari kontrak/UI.
- Nested array PortableText lama diratakan di seed dan dinormalisasi defensif saat render artikel.
- Audit route dinamis kini memakai sitemap, bukan slug DEMO atau kecocokan markup homepage.
- Cache SSR memakai provider memory Astro agar `cache.set()` tidak menghasilkan warning pada deployment Node tunggal.

### Notes
- Filter desktop/drawer mobile, brand directory, route search penuh, skeleton/image-error, dan galeri multi-gambar belum dikerjakan pada slice ini.
- `git diff --check` terhalang trailing whitespace yang sudah ada pada perubahan pengguna di `docs/DESIGN.md`; file implementasi tidak dilaporkan punya whitespace error.

## 2026-11-02 — Realignment TODO untuk DESIGN.md baru

### Changed
- `docs/TODO.md` — status Phase 8 dikoreksi menjadi baseline versi lama yang perlu realignment setelah `docs/DESIGN.md` berubah dari mockup gadget "Technova" menjadi blueprint katalog alat teknik berbasis audit Vins Teknik.
- `docs/TODO.md` — Phase 9 baru memetakan audit C01–C59, keputusan route/canonical, token dan shell katalog, komponen reusable, discovery/filter/search, detail produk, fitur P1/P2, serta verifikasi.
- Full checkout digeser menjadi Phase 10 karena realignment storefront harus selesai lebih dahulu.
- Blocker diperluas untuk strategi URL, nasib hero/banner lama, data katalog tambahan, aset berizin, promo, tracking, chat, aplikasi, payment, dan courier.

### Notes
- Tidak ada kode aplikasi yang berubah. Test/typecheck/build tidak dijalankan karena perubahan hanya dokumentasi.
- `docs/DECISIONS.md` belum diubah; ADR-033 perlu diperbarui setelah keputusan realignment disetujui, bukan ditebak saat perencanaan.

## 2026-10-28 — Dokumentasi visual beranda

### Added
- `docs/screenshots/home-desktop-2026-10-28.png` dan `home-mobile-2026-10-28.png` — screenshot beranda hasil implementasi `src/pages/index.astro` (desktop 1440px, mobile 390px @2x) sebagai bukti visual di repo.
- `docs/DESIGN.md` — bagian "Preview implementasi" menautkan kedua screenshot.

## 2026-10-28 — Phase 8: storefront homepage sesuai DESIGN.md

### Added
- `src/components/HeroCarousel.astro` + `src/scripts/hero-carousel.ts` — carousel 3 slide dengan scroll-snap, dot, panah, autoplay 5s, tombol Jeda/Mainkan, hormati `prefers-reduced-motion`.
- `src/components/QuickCategoryCard.astro`, `SectionHead.astro`, `FilterTabs.astro`, `PromoBanner.astro`, `MediaPlaceholder.astro`.
- `src/scripts/public-client.ts` — satu entry point untuk inisialisasi klien publik (header + carousel).
- `docs/TODO.md` Phase 8 dan `docs/DECISIONS.md` ADR-033/ADR-034.

### Changed
- `src/pages/index.astro` disusun ulang: top bar/header, hero, kategori cepat, produk pilihan + tab filter + banner promo, baru masuk, banner kategori, rail katalog, artikel.
- `src/styles/tokens.css` — palet provisional dari DESIGN.md, gradient hero/promo, radius dan shadow kartu.
- `src/styles/global.css` — radius/shadow kartu, badge varian baru, `.icon-btn`, `.rail`, spacing section `clamp()`.
- `src/components/ProductCard.astro` — badge, harga coret kondisional, placeholder gambar, "Harga belum tersedia".
- `src/components/Badge.astro` — tone `highlight`/`soft`; `src/utils/product.ts` — tipe `compare_at_price`.
- `src/components/SiteHeader.astro` + `src/layouts/Base.astro` — top bar, tagline, tombol keranjang nonaktif, script klien dipindah ke bundel eksternal.
- `astro.config.mjs` — `vite.build.assetsInlineLimit: 0` (ADR-034).
- `scripts/site-audit.mjs` — slug kategori ditemukan dari beranda, bukan hardcoded.

### Fixed
- Script Astro yang di-inline ke HTML diblokir CSP (`script-src` nonce) sehingga carousel dan menu header tidak berfungsi di build produksi.

### Verified
- `npm run typecheck` → 59 file, 0 error / 0 warning / 0 hint.
- `npm test` → 33/33 lulus.
- `npm run build` sukses; `npm run audit:site -- --base http://127.0.0.1:4322 --production` → PASS.
- CDP: klik panah memindahkan slide (scrollLeft 0 → 1048), dot aktif ikut berubah, autoplay berhenti setelah interaksi, tanpa error CSP.
- Screenshot 390/768/1280 tanpa overflow horizontal (`scrollWidth === innerWidth`).
- Tidak ada string produk/harga contoh dari DESIGN.md di `src/`.

### Notes
- Banner promo masih placeholder (belum ada model data promo); kartu harga memakai "Harga belum tersedia".
- `compare_at_price` belum ada di schema `products`, jadi harga coret belum bisa diisi dari admin.

## 2026-10-28 — Perencanaan Phase 8: storefront homepage sesuai DESIGN.md

### Added
- `docs/TODO.md` — Phase 8 baru (homepage sesuai `docs/DESIGN.md`) dengan keputusan 8.0, token, komponen, section, a11y, dan verifikasi; Phase 8 lama (full checkout) digeser menjadi Phase 9.
- `docs/TODO.md` — blocker data baru: brand guideline provisional dan konten promo banner.
- `docs/DECISIONS.md` — ADR-033: DESIGN.md sebagai acuan visual, bukan brand/data.

### Changed
- Brand storefront ditetapkan **ASATECHID**; nama "Technova" pada DESIGN.md tidak dipakai.
- Nama produk, merek, harga, dan angka promo dari DESIGN.md dinyatakan placeholder; kartu memakai `MediaPlaceholder` dan harga “belum tersedia”.

### Verified
- Hanya dokumentasi yang berubah; belum ada kode aplikasi yang disentuh. `npm run typecheck` / `npm test` / `npm run build` tidak dijalankan ulang karena tidak ada perubahan kode.

## 2026-10-28 — Admin lokal: passkey asli + perbaikan 401 saat menyimpan konten

### Changed
- Admin lokal kini memakai akun **passkey asli** (wizard setup selesai, `emdash:setup_complete=true`, `credentials` berisi 1 passkey). `dev@emdash.local` tetap ada sebagai fallback dev-bypass.
- User dev lama dihapus lewat `POST /_emdash/api/setup/dev-reset` setelah snapshot `VACUUM INTO data.db.bak-20261026`; koleksi `ec_products` (4), `ec_posts` (4), `ec_pages` (1) tidak berubah oleh reset.

### Fixed
- `POST /_emdash/api/content/{collection}` mengembalikan `401 NOT_AUTHENTICATED` meski sesi valid — GET, PUT, publish, dan endpoint admin lain tetap 200. Penyebabnya state proses dev server lama (dijalankan sebelum reset user + setup passkey). Tindakan: `npx astro dev stop` lalu jalankan ulang; create produk kembali `201`.
- Tidak ada perubahan kode aplikasi. Instrumentasi debug sementara di `node_modules/emdash` sudah dikembalikan ke isi asli (diverifikasi 0 baris debug).

### Verified
- Create + permanent-delete produk lewat HTTP API (`201`/`200`); entri uji tidak tersisa (`ec_products` = 4 produk DEMO).
- `/api/auth/me` → 200 dengan sesi baru; dev-bypass tetap 200 hanya di mode dev.
- `npx astro dev logs` menunjukkan `POST /_emdash/api/content/products → 201` setelah restart.

## 2026-10-28 — Phase 7: Launch hardening

### Added
- `src/middleware.ts` — CSP publik dengan nonce per request, `X-Frame-Options`, dan HSTS saat HTTPS; CSP admin EmDash tidak ditimpa.
- `src/scripts/site-header.ts` — progressive enhancement header (label LiveSearch, Escape menu), dipanggil dengan nonce.
- `src/env.d.ts` — tipe `App.Locals.cspNonce`.
- `src/lib/design/contrast.ts` + `contrast.test.ts` — helper kontras WCAG dan 2 test token.
- `scripts/site-audit.mjs` + `npm run audit:site` — audit status, metadata, canonical, robots, OG, JSON-LD, heading, alt, ID, link, label dasar, header, sitemap, robots, admin surface.
- `scripts/launch-check.ts` + `npm run check:launch`/`check:launch:staging` — gerbang env, kontak, DEMO, file sensitif, dokumen.
- `docs/08-SECURITY.md`, `docs/09-TESTING.md`, `docs/10-DEPLOYMENT.md`, `docs/12-OPEN-DECISIONS.md`.

### Changed
- `src/components/SiteHeader.astro` memakai modul eksternal + nonce, bukan inline script tanpa nonce.
- `src/styles/tokens.css` — `--color-muted` `#676d72` → `#63696e` agar kontras ≥ 4.5:1 di `surface-muted`.
- `package.json` — script audit/launch check dan override `zod: 4.6.7`; `package-lock.json` ikut berubah.
- `.gitignore` — tambah `data.db.*` untuk backup database.
- `README.md`, `docs/README.md`, `docs/TODO.md` diperbarui untuk Phase 7 dan status blocker.

### Verified
- `npm run typecheck` → 52 file, 0 error / 0 warning / 0 hint.
- `npm test` → 33/33 lulus (21 SEO Review + 10 inquiry + 2 kontras).
- `npm run build` → sukses (warning chunk admin >500 kB tetap ada).
- `npm audit` → 0 vulnerability setelah override zod (sebelumnya 6 high).
- `npx emdash doctor` → semua cek lulus.
- `npm run audit:site -- --base http://127.0.0.1:4328 --production` → PASS; sitemap 5 URL; 13 link internal unik; 22 warning LiveSearch.
- Produksi: CSP + nonce, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; HSTS muncul dengan `X-Forwarded-Proto: https`.
- Produksi: admin redirect 302, API tanpa auth 401, POST tanpa CSRF header 403, dev-bypass 403.
- Backup/restore: `VACUUM INTO` + `PRAGMA integrity_check=ok`; aplikasi dijalankan dari salinan DB dan halaman produk mengembalikan 200.
- Responsive: screenshot Firefox headless 390/768/1280 pada beranda, katalog, produk, artikel, kategori/tag.

### Notes
- `npm run check:launch` sengaja **FAIL** saat ini: `EMDASH_SITE_URL` belum diisi, kontak resmi belum ada, dan 73 marker DEMO masih ada. Ini adalah gerbang produksi, bukan regresi.
- `data.db.bak-20261026` di-untrack, tetapi masih ada di history Git/remote; purge history + rotasi kunci adalah blocker operasional.
- CSP publik masih memakai `style-src 'unsafe-inline'` karena scoped style Astro; `script-src` sudah nonce-based.
- LiveSearch EmDash belum menyediakan label server-side; label ditambahkan script klien.

## 2026-10-28 — Phase 6: Inquiry MVP

### Added
- `src/lib/inquiry/contact.ts` — resolusi konfigurasi kontak dari env, normalisasi nomor WhatsApp/email, validasi, dan pembentuk tautan `wa.me`/`mailto:` dengan konteks produk.
- `src/lib/inquiry/contact.test.ts` — 10 unit test untuk normalisasi, konfigurasi tidak valid, dan encoding tautan.
- `src/components/InquiryCta.astro` — CTA produk yang hanya merender kanal valid; menampilkan tombol nonaktif + pesan jelas bila belum dikonfigurasi.
- Schema env server `INQUIRY_WHATSAPP_NUMBER` dan `INQUIRY_EMAIL` di `astro.config.mjs`.

### Changed
- `src/pages/products/[slug].astro` meresolusi konfigurasi kontak, mencatat peringatan konfigurasi tidak valid, dan menempatkan CTA di ringkasan produk.
- `src/components/Button.astro` mendukung `target`/`rel` (default `noopener noreferrer` untuk `_blank`).
- `package.json` menjalankan seluruh test di `src/lib/*/*.test.ts`.
- `.env.example` mendokumentasikan dua variabel kontak opsional.

### Verified
- `npm run typecheck` → 45 file, 0 error / 0 warning / 0 hint.
- `npm test` → 31/31 lulus (21 SEO Review + 10 inquiry).
- `npm run build` → sukses.
- Produksi dengan WhatsApp + email: kedua CTA tampil, pesan memuat judul + URL produk, tautan WhatsApp memakai `target="_blank"` dan `rel="noopener noreferrer"`.
- Tanpa env: tombol nonaktif + pesan “Kanal kontak belum tersedia”; tidak ada tautan rusak.
- WhatsApp tidak valid + email valid: hanya email yang tampil; peringatan dicatat server tanpa membocorkan nilai ke halaman.

### Notes
- Tidak ada form, penyimpanan lead, atau pengiriman email server-side pada fase ini.
- Nilai kontak sebenarnya belum tersedia; CTA produksi tetap nonaktif sampai env diisi (ADR-026, ADR-027).

## 2026-10-26 — Phase 5: SEO Review UI

### Added
- `src/lib/seo-review/audit.ts` — engine audit murni: ekstraksi Portable Text (heading, tautan, gambar, teks), pemeriksaan SEO, bobot skor, pratinjau SERP, dan keputusan publish gate.
- `src/lib/seo-review/review.ts` — adapter konten EmDash → input audit; meniru `getSeoMeta()` dan fallback `Base.astro` agar pratinjau sama dengan output publik.
- `src/lib/seo-review/audit.test.ts` — 21 unit test (`node --experimental-strip-types --test`).
- `src/plugins/seo-review/index.ts` — plugin native `definePlugin`: editor panel untuk `posts`/`products`/`pages`, route panel, pemuatan revisi draf, dan hook `content:beforePublish`.
- `src/plugins/seo-review/panel.ts` — renderer Block Kit: banner skor/gate, statistik, pratinjau SERP desktop/mobile, checklist per tingkat, metrik konten, rincian skor, dan aksi refresh.
- Dependency `@emdash-cms/blocks ^1.3.1` dan script `npm test`.

### Changed
- `astro.config.mjs` mendaftarkan plugin `seo-review` (`entrypoint: "/src/plugins/seo-review/index.ts"`, `format: "native"`).
- `package.json`/`package-lock.json` memuat dependency dan script test baru.

### Verified
- `npm run typecheck` → 42 file, 0 error / 0 warning / 0 hint.
- `npm test` → 21/21 lulus.
- `npm run build` → sukses (warning chunk admin > 500 kB tetap ada); `npx emdash doctor` → semua cek lulus.
- Manifest dev dan produksi menampilkan plugin aktif dengan editor panel untuk tiga koleksi.
- Panel berfungsi untuk `posts`, `products` (termasuk draf), dan `pages`.
- Draf kosong: panel memblokir, halaman publik tetap memakai konten terbit, dan `publish` API mengembalikan `PUBLISH_REJECTED`.
- Entri uji valid berhasil dipublikasikan lalu dihapus permanen; route publik 404.
- Aksi refresh mengembalikan toast dan blok baru.
- Judul/deskripsi/canonical panel sama dengan `<head>` publik; perilaku `noindex` konsisten (tanpa canonical, panel menampilkan info noindex).
- Produksi port 4322 dengan `EMDASH_SITE_URL` berbeda menyajikan manifest dan panel dengan canonical yang benar.

### Notes
- Panel mengaudit revisi draf tersimpan; ketikan yang belum disimpan tidak terlihat.
- Pemeriksaan tautan lokal hanya di panel; gate hanya memblokir judul/konten/slug kosong.
- Skor adalah panduan internal, bukan prediksi peringkat Google (ADR-022 s.d. ADR-025).

## 2026-10-26 — Phase 4: SEO foundation

### Added
- `src/utils/site-url.ts` — resolusi origin publik (site setting → config → `EMDASH_SITE_URL`/`SITE_URL` runtime → origin request) dan pembentuk URL absolut.
- `public/og-default-demo.png` — gambar sosial default 1200×630 bertanda DEMO.
- `seed/seed.json` — `settings.seo.titleSeparator` (` — `) dan redirect 301 `/posts/welcome` → `/posts`.
- Dukungan `pageType`, `articleMeta`, dan `robots` pada `Base.astro`.

### Changed
- `Base.astro` sekarang selalu mengeluarkan canonical absolut untuk halaman indexable, membuang query string, memakai origin publik terkonfigurasi, dan tidak mengeluarkan canonical saat `noindex`.
- `og:type` artikel menjadi `article`; `article:published_time`, `article:modified_time`, dan `article:author` ikut dirender.
- JSON-LD artikel menjadi `BlogPosting` (sebelumnya `WebSite`); halaman non-artikel tetap `WebSite`.
- `og:image`/`twitter:image` selalu terisi: gambar entri → site default → placeholder DEMO.
- `getSeoMeta()` pada artikel/produk/halaman memakai origin publik dan separator judul dari site settings.
- 404 dan 500 mengirim `noindex, nofollow` tanpa canonical.
- Deskripsi `/posts` tidak lagi memakai tagline situs.
- `.env.example` dan `README.md` mendokumentasikan `EMDASH_SITE_URL`.

### Verified
- `npm run typecheck` 0 error; `npm run build` sukses.
- Audit `<head>`: tidak ada duplikasi title/description/canonical/OG; 404 dan preview `noindex` tanpa canonical.
- SEO panel diuji lewat API: override title/description/canonical/noIndex berlaku; `noIndex` mengeluarkan entri dari sitemap; entri uji dihapus permanen.
- Redirect `/posts/welcome` → 301 `/posts`.
- Produksi dengan `EMDASH_SITE_URL=http://localhost:4321` di port 4322: canonical, OG, JSON-LD, robots, dan sitemap memakai origin terkonfigurasi.
- Sitemap hanya memuat konten terbit dan tidak `noIndex`; draft produk dan entri uji tidak muncul.

### Notes
- Product/Offer JSON-LD ditunda sampai data harga/ketersediaan tersedia (ADR-019).
- Arsip taxonomy belum masuk sitemap (keterbatasan enumerasi EmDash); dicatat di `docs/TODO.md`.

## 2026-10-26 — Phase 3: Editorial/blog

### Added
- `seed/seed.json` — field `related_posts`, dukungan byline, 1 byline DEMO, 3 artikel DEMO berbahasa Indonesia (`panduan-memilih-produk-demo`, `catatan-ketersediaan-produk-demo`, `cara-membaca-spesifikasi-demo`), label taxonomy Indonesia, tag `panduan`.
- `src/utils/post.ts` — tipe kartu artikel, helper kategori/tag, format tanggal `id-ID`, estimasi waktu baca, `annotateHeadings()` untuk anchor + TOC, dan `wasUpdated()` per hari kalender.
- `src/components/PostCard.astro`, `PostGrid.astro`, `AuthorByline.astro`, `TableOfContents.astro`, `PortableBlock.astro`, `TaxonomyNav.astro` (generik, menggantikan `ProductCategoryNav`).
- Halaman `/posts/[slug]` ditulis ulang: byline, tanggal, waktu baca, TOC rail + disclosure, prose, tag, kotak penulis, artikel terkait, banner pratinjau.
- Arsip `/category/[slug]` dan `/tag/[slug]` dengan pagination cursor.

### Changed
- `/posts` memakai `PostGrid`, navigasi kategori ber-count, dan pagination cursor.
- Beranda memakai `PostGrid` untuk artikel terbaru.
- `/products` dan beranda memakai `TaxonomyNav` generik.
- `src/styles/global.css` memberi `scroll-margin-top` pada heading prose agar anchor TOC tidak tertutup header.
- `PortableBlock` merender blok sendiri (h1–h6, blockquote, paragraf) karena `Block` dari `emdash/ui` hanya tersedia sebagai tipe; kelas `has-text-align-*` tetap memakai allowlist EmDash.

### Removed
- `src/components/ProductCategoryNav.astro` (digantikan `TaxonomyNav`).
- Entri DEMO `welcome` dari database (trash + permanent).

### Verified
- `npm run typecheck` → 0 error / 0 warning / 0 hint; `npm run build` → sukses.
- Build produksi (port 4322): `/posts`, 3 detail artikel, `/category/general`, `/category/updates`, `/tag/panduan` → 200; tag tak dikenal dan `/posts/welcome` → 404.
- TOC: anchor `id` pada heading cocok dengan tautan; di 1440px hanya rail yang tampil, di 390px hanya disclosure.
- Alur pratinjau via API: draft → publik 404; preview-url → 200 + banner + `no-store`; publish → publik 200 tanpa banner; entri uji dihapus permanen.
- Sitemap artikel hanya memuat 3 artikel terbit.
- Screenshot headless Firefox 1440×1900 dan 390×2400 untuk listing dan detail.

### Notes
- Keputusan dan limitasi baru: ADR-015 (bylines), ADR-016 (TOC server-rendered), ADR-017 (urutan referensi seed). Rincian limitasi ada di `docs/TODO.md`.

## 2026-10-26 — Node.js v22.23.4

### Changed
- Node.js user-level dipasang di `~/.local/opt/node-v22.23.4-linux-x64` (tarball resmi, checksum SHA-256 diverifikasi) dan di-symlink ke `~/.local/bin` (`node`, `npm`, `npx`, `corepack`).
- `node_modules` dihapus dan dipasang ulang dengan `npm ci` memakai Node v22.23.4.

### Verified
- `node -v` → v22.23.4; `npm -v` → 10.9.9.
- `npm run typecheck` 0 error, `npm run build` sukses, `npx emdash doctor` semua cek lulus.

## 2026-10-26 — Phase 2: Content model + storefront

### Added
- `seed/seed.json` — collection `products` (`/products/{slug}`), collection `brands` (non-routable), taxonomy `product_category`, item menu **Produk**, dan konten DEMO (2 merek, 3 produk terbit, 1 produk draft).
- `docs/03-CONTENT-MODEL.md` — model konten, route, aturan tampilan harga/ketersediaan, dan daftar data DEMO.
- `src/utils/product.ts` — tipe kartu produk, helper kategori, format harga (hanya bila `price` + `currency` valid), validasi label ketersediaan.
- `src/components/ProductCard.astro`, `ProductGrid.astro`, `ProductCategoryNav.astro`.
- Route `/products` (pagination cursor), `/products/[slug]` (merek, spesifikasi, produk terkait), `/products/category/[slug]`.
- Sitemap produk otomatis (`/sitemap-products.xml`) hanya memuat produk terbit.

### Changed
- Beranda: hero diarahkan ke katalog, bagian kategori produk (dengan count) dan produk `featured`.
- `SiteHeader`/`Base`: LiveSearch mencakup `products`, `posts`, `pages` dengan `routeMap`; placeholder "Cari produk atau artikel...".
- Footer dan 404 menautkan ke `/products`.
- `seed/seed.json`: field `featured` diberi `indexed`.

### Verified
- `npm run typecheck` → 0 error / 0 warning / 0 hint; `npm run build` → sukses.
- Build produksi: `/`, `/products`, 3 detail produk, 2 arsip kategori → 200; draft dan kategori tak dikenal → 404.
- Alur CMS: produk dibuat via `POST /_emdash/api/content/products` (draft) → 404 dan absen dari listing/kategori/sitemap/search; setelah publish → 200, muncul di semua permukaan, canonical benar; setelah delete permanen → 404.
- Screenshot headless 1440 dan 390 untuk beranda, listing, detail, kategori.

### Notes
- Keterbatasan model dan data DEMO tercatat di `docs/TODO.md` dan `docs/DECISIONS.md` (ADR-010 s.d. ADR-013).

## 2026-10-26 — Phase 1: Design system & public shell

### Added
- `src/styles/tokens.css` — token warna, tipografi, spacing, radius, bayangan, container (provisional).
- `src/styles/global.css` — reset, base typography, layout, button, badge, card, breadcrumb, form field, empty state, prose, reduced motion, skip link.
- Komponen: `Container`, `Button`, `Badge`, `Card`, `Breadcrumbs`, `EmptyState`, `Field`, `Logo`, `SiteHeader`, `SiteFooter`.
- Halaman `500.astro`.
- Empty state pada daftar artikel, kategori, dan tag; breadcrumb pada halaman konten.
- Label Bahasa Indonesia untuk menu, kategori, dan tag seed.

### Changed
- `src/layouts/Base.astro` memakai header/footer baru, skip link, landmark `main`, dan mengimpor stylesheet global.
- Semua halaman publik memakai container, grid kartu, breadcrumb, dan tipografi baru.
- Halaman artikel kini satu kolom (tanpa sidebar widget bawaan) agar konsisten dan tidak menampilkan UI berbahasa Inggris.
- Seed `primary` menu: Beranda / Artikel / Tentang.

### Verified
- Screenshot headless Chromium pada 390×900, 834×1112, 1440×2200.
- Menu mobile: panel terbuka, input pencarian berlabel, focus ring terlihat saat Tab.
- Kontras teks: muted/bg 4.81, accent/bg 7.63, white/accent 8.32 (AA lulus).
- `npm run typecheck` 0 error; `npm run build` sukses.

## 2026-10-26 — Phase 0: Discovery & scaffold

### Added
- Scaffold proyek Astro + EmDash (template resmi **Starter / Node.js**).
- `package.json` (Astro ^7.4.2, EmDash ^1.3.0, @astrojs/node ^11.1.5, React ^19.2.4).
- `astro.config.mjs` — output server, adapter Node standalone, SQLite `./data.db`, storage lokal `./uploads`.
- `tsconfig.json` — strict TypeScript.
- `src/live.config.ts`, `src/layouts/Base.astro`, `src/utils/site-identity.ts`.
- Route publik: `/`, `/posts`, `/posts/[slug]`, `/[slug]`, `/category/[slug]`, `/tag/[slug]`, `404`.
- `seed/seed.json` — schema `posts`/`pages` + konten **DEMO** (Welcome, About).
- `emdash-env.d.ts`, `.mcp.json`, `.gitignore`, `.env.example`, `README.md`, `AGENTS.md`.
- `docs/TODO.md`, `docs/CHANGELOG.md`, `docs/DECISIONS.md`.

### Verified
- `npm run typecheck` → 0 error.
- `npm run build` → sukses (warning chunk admin > 500 kB).
- `npm run start` → HTTP 200.
- `npx emdash doctor` → semua cek lulus.
- Draft tidak tampil publik (404); setelah publish tampil 200; setelah delete kembali 404.

### Notes
- `create-emdash` tidak punya mode non-interaktif; template dipasang manual dari repo resmi.
- Node.js minimum v22.23.4; mesin saat ini v22.22.2.
- 6 high severity transitive `zod` dari `emdash`; tidak di-patch karena butuh downgrade breaking.
