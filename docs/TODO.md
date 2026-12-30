# TODO — ASATECHID Commerce

Status per 2026-12-30.

## UX admin custom (2026-12-30)

- [x] Rapikan shell admin: topbar responsif, aksi Lihat situs, hierarki judul, sidebar mobile auto-close, card/toolbar/button konsisten.
- [x] Selaraskan styling halaman Inquiry dan Redirect lama dengan collection custom.
- [x] Buka editor produk, artikel, hero, CCTV, kategori, brand, tag, dan penulis sebagai workspace fokus lebar dari halaman list.
- [x] Selaraskan dashboard admin dengan referensi teal: sidebar, KPI cards, panel statistik, donut, bar list, dan trend panel.
- [x] Pindahkan editor tambah/edit artikel, hero, CCTV, kategori, brand, tag, dan penulis ke route page terpisah dengan tombol kembali.
- [x] Pisahkan `/admin/products` (daftar), `/admin/products/new`, dan `/admin/products/<id>` (editor) tanpa kode daftar tersembunyi.
- [x] Samakan pola daftar full-width dan editor terpisah untuk artikel, paket CCTV, hero, kategori, brand, tag, penulis, halaman statis, dan redirect; hapus markup/script daftar atau editor yang tersembunyi.
- [x] Form produk: ketersediaan memakai pilihan, mata uang dikunci IDR, field SEO/jadwal/status stok internal disembunyikan dengan nilai lama tetap dipertahankan, baris gambar berpreview, dan produk terkait memakai daftar checkbox.
- [x] Tambahkan pemilih gambar dari Pustaka media untuk semua field gambar admin; input URL manual dikunci.
- [x] Tambah preview media inline pada baris gambar produk.
- [ ] Uji manual seluruh halaman admin pada desktop dan mobile dengan akun admin production.
- [ ] Tambah preview media inline pada field URL gambar editor lain bila diperlukan.



## Hardening & penghapusan EmDash (2026-12-29)

- [x] Custom sitemap/robots (`src/lib/seo/sitemap.ts`, `src/pages/sitemap.xml.ts`, `src/pages/robots.txt.ts`) menggantikan output EmDash; terverifikasi pada build lokal.
- [x] `scripts/launch-check.ts`, `.env.example`, `scripts/verify-deploy.mjs`, `scripts/site-audit.mjs` disesuaikan ke backend custom (PostgreSQL, `SESSION_SECRET`, `SITE_URL`, media, `TRUST_PROXY`).
- [x] `normalizePagination` membatasi offset maksimum 100.000 (bisa dikonfigurasi via `defaults.maxOffset`).
- [x] Resolusi IP rate limit login/inquiry via `src/lib/security/client-ip.ts`; `X-Forwarded-For` hanya dipercaya bila `TRUST_PROXY=true` (entri paling kanan).
- [x] Pembersihan sesi kedaluwarsa dipanggil setelah login berhasil (best-effort, error tidak menggagalkan login).
- [x] Dry-run importer mencetak ringkasan published/total dan jumlah edge relasi cocok/tidak cocok untuk diagnosis brand/produk.
- [x] EmDash dihapus: dependency `emdash`, `@emdash-cms/blocks`, React/`@astrojs/react`, `@astrojs/vercel`, AWS SDK, `ioredis`, plugin SEO Review EmDash, `src/live.config.ts`, `emdash-env.d.ts`, fallback legacy `[slug].astro`, dan `PortableBlock.astro` dihapus.
- [x] Baseline header keamanan yang sebelumnya dipasang EmDash (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) ditambahkan ke middleware custom; terverifikasi pada respons `/` dan `/admin` build lokal.
- [x] Perbaiki hero beranda: hanya slide pertama memakai `<h1 id="hero-title">`, slide lain `<h2>`, menghilangkan 3 `<h1>` dan ID duplikat yang ditemukan `audit:site` production.
- [x] Homepage tetap memiliki tepat satu `<h1>` saat hero kosong/gagal dan query konten DB gagal; fallback hero menyediakan CTA katalog.
- [x] Route resmi `/about` dibuat eksplisit, HTTP 200 tanpa DB, metadata canonical, dan state konten kosong tanpa klaim bisnis.
- [x] `site-audit.mjs` menghapus asumsi wajib `/posts/welcome`; route legacy hanya diaudit bila dicantumkan lewat `SITE_AUDIT_LEGACY_ROUTES`.
- [x] Middleware mengembalikan 404 eksplisit untuk `/_emdash/*`; redirect publik tidak pernah memproses prefix retired.
- [x] Kode header publik tidak lagi memuat fallback selector runtime EmDash; importer, migration, dan fixture historis tetap dipertahankan.
- [x] `audit:site` lulus pada dev server tanpa DB; route canonical, metadata, heading, sitemap, robots, internal links, dan security headers valid.
- [x] Audit lanjutan 2026-12-30: `scripts/launch-check.ts` menandai `public/og-default-demo.png` sebagai blocker produksi (warning di `--staging`) dan menolak placeholder `DATABASE_URL`.
- [x] Unit test spoofed `X-Forwarded-For` (`client-ip.test.ts`): entri paling kiri palsu diabaikan saat `TRUST_PROXY=true`, dan seluruh header proxy diabaikan saat `TRUST_PROXY=false`.
- [x] Dokumentasi audit: inventaris DEMO (`seed/seed.json` fixture dev tidak dimuat runtime; `og-default-demo.png` blocker), halaman legal/privasi belum tersedia dan tidak ditautkan, rate limit in-memory per proses + setup cPanel/LiteSpeed, serta batas klaim aksesibilitas/performa (axe/Lighthouse/CWV tidak dijalankan).
- [ ] Ganti `public/og-default-demo.png` dengan aset OG resmi atau isi `seo.defaultOgImage` resmi.
- [ ] Sediakan teks resmi halaman legal/privasi sebelum publikasi.
- [ ] Verifikasi `npm run db:migrate` terhadap PostgreSQL kosong — blocker: `DATABASE_URL` tidak tersedia, tidak ada PostgreSQL lokal di port 5432, Docker daemon tidak berjalan.
- [x] Perbaiki `site-audit.mjs` agar mendukung sitemap urlset custom (bukan hanya sitemap index); audit production kini memeriksa seluruh URL sitemap dan canonical-nya.
- [x] Perjelas UX upload Media admin: label + status file terpilih, validasi ekstensi/ukuran client-side, tombol Unggah nonaktif sampai file valid dipilih.
- [x] Override transitive `css-select`/`css-what`/`domutils` menutup advisory runtime; `npm audit --omit=dev` = 0 vulnerability, sisa 4 moderate dev-only `drizzle-kit`/esbuild tanpa fix non-breaking.
- [x] `docs/10-DEPLOYMENT.md`, `docs/13-CPANEL-UPLOAD.md`, `docs/12-OPEN-DECISIONS.md`, dan `README.md` ditulis ulang untuk PostgreSQL/cPanel tanpa EmDash.
- [x] `npm run typecheck` 0 error/0 warning/0 hint; `npm test` 232/232 lulus; `npm run build` sukses.
- [ ] Commit + push perubahan hardening/penghapusan EmDash, lalu deploy production (`git pull --ff-only`, `npm ci`, `npm run build`, `touch tmp/restart.txt`).
- [ ] Verifikasi production pasca-deploy: `/robots.txt` & `/sitemap.xml` custom, `/api/health` connected, `verify:deploy`, `audit:site`, `check:launch` dengan env production.
- [ ] Konfirmasi produk Hikvision (0 tampil di `/products/brand/hikvision`): jalankan dry-run importer baru untuk melihat ringkasan published/edge, atau cek status 4 produk di admin/DB production; jangan ubah mapping tanpa bukti.
- [ ] Login admin production nyata + uji Media (daftar file import, upload baru, salin/hapus URL) dan CRUD hero/produk/CCTV/artikel/halaman/settings/redirect/inquiry.
- [ ] Rotasi password PostgreSQL production bila belum dikonfirmasi; `unset DATABASE_URL` setiap selesai sesi SSH.
- [ ] Putuskan apakah `TRUST_PROXY=true` di cPanel benar membaca IP klien asli (cek log/rate limit) sebelum mengandalkan header proxy.
- [ ] Tambah housekeeping sesi berkala (cron) bila traffic meningkat.

## Perbaikan pasca-import production (2026-12-29, selesai di production `ca25fc9`)

- [x] Ganti URL media publik menjadi extensionless `/media/<base>~<ext>` agar lolos LiteSpeed/DomaiNesia; file fisik tetap `<base>.<ext>` di `MEDIA_STORAGE_DIR` (ADR-064).
- [x] Perbaiki validasi ID admin: terima UUID, ULID/legacy ID hasil import, dan slug pendek lowercase; tolak ID rusak/traversal (ADR-056 lanjutan).
- [x] Normalisasi `cctv_packages.items` objek repeater `{item}` menjadi `string[]` di importer, repository publik, dan repository admin.
- [x] Perluas `scripts/import-emdash.ts` menjadi resync idempoten: taxonomy tag/kategori produk/kategori artikel, relasi brand/produk terkait/artikel terkait, penulis/byline, rewrite URL media lama di PostgreSQL (ADR-065).
- [x] Perbaiki error typecheck komponen/halaman publik dan salin teks URL media di admin.
- [x] Validasi nama file media menerima base name huruf besar (ULID EmDash) dengan ekstensi huruf kecil; perbaikan 404 media import pasca-deploy.
- [x] Deploy production `ca25fc9` dan verifikasi `/api/health` connected, route publik 200, media 200, relasi brand Bardi/Dahua, tag/kategori artikel, detail artikel, dan resync `--apply`.
- [x] Backup PostgreSQL production `/home/securesy/backup-securesy-db-2026-12-29-1657.dump` dan `data.db.import-backup-*` dibuat sebelum resync.
- [ ] Rotasi password PostgreSQL production dan konfirmasi selesai.

## Migrasi EmDash → Astro + Drizzle + PostgreSQL

### Fase 0 — Discovery

- [x] Periksa kondisi repo, konfigurasi, route, komponen, seed, dan import EmDash.
- [x] Inventaris model data serta field yang digunakan UI.
- [x] Inventaris route dan dependency draft/publish/media/SEO.
- [x] Buat `docs/MIGRATION-DISCOVERY.md`.
- [x] Petakan `cctv_packages`, `hero_slides`, authors/bylines, pages, dan site settings ke schema custom.
- [x] Putuskan strategi URL media/upload persisten pengganti `/_emdash/api/media/file/*` — custom: `/media/<base>~<ext>` (extensionless, lihat ADR-064) dengan direktori persisten `media-library/` (lihat Fase 7 Irisan 2); route publik lama masih memakai EmDash sampai migrasi selesai.
- [ ] Setujui cakupan MVP untuk preview, revisi, dan penjadwalan konten.

### Fase 1 — Database custom

- [x] Tambah `drizzle.config.ts`.
- [x] Tambah `src/lib/db/schema/index.ts` dengan 18 tabel custom dan relasi Drizzle.
- [x] Tambah `src/lib/db/client.ts` dengan PostgreSQL pool kecil (default max 3, dibatasi 1–5) dan lazy init.
- [x] Tambah dependency `drizzle-orm`, `pg`, `drizzle-kit`, dan `@types/pg`.
- [x] Tambah script `db:generate`, `db:migrate`, `db:check`.
- [x] Jalankan `npm install` dan perbarui lockfile.
- [x] Generate migration pertama `drizzle/0000_init_custom_backend.sql`.
- [x] `npm run db:check` lulus offline.
- [ ] Uji migration pada database PostgreSQL kosong — blocker: `DATABASE_URL` dan PostgreSQL belum tersedia.
- [x] `npm run typecheck` lulus (0 error, 0 warning, 0 hint).
- [x] `npm test` lulus (48/48).
- [x] `npm run build` lulus (warning chunk admin EmDash >500 kB tetap dikenal).

### Fase 2 — Repository custom

- [x] Helper visibilitas publik: published + jadwal terbit; draft/arsip/future tidak lolos query.
- [x] Repository publik: products, posts, categories, brands, pages, site-settings, showcase, redirects.
- [x] Repository users, sessions, inquiries, dan admin inquiries terpisah di `repositories/admin/`.
- [x] Query sesi tidak pernah memilih `password_hash`.
- [x] Pagination aman (`normalizePagination`, `buildPage`) dan escape pola `LIKE`.
- [x] Unit test tanpa DB untuk pagination, visibilitas, bentuk SQL filter publik, dan normalisasi email (9 test baru).
- [ ] Integration test repository terhadap PostgreSQL — blocker: `DATABASE_URL` belum tersedia.
- [ ] Route publik belum memakai repository custom; admin inquiry, pengaturan situs, dan redirect sudah memakai repository custom (lihat Fase 5b dan 6a).

### Fase 3 — API custom

- [x] `GET /api/health` mengecek koneksi PostgreSQL dengan timeout 3 detik; 200 saat terhubung, 503 saat tidak terkonfigurasi/tidak terjangkau, tanpa detail internal.
- [x] `POST /api/inquiry` dengan validasi field, batas body 16 KB, wajib `application/json`, honeypot `website`, rate limit 5 permintaan/10 menit per IP ter-hash, dan error generik.
- [x] Helper HTTP (`jsonResponse`, `methodNotAllowed`, `readLimitedJson`) dan rate limiter fixed-window in-memory berbatas jumlah key.
- [x] Unit test validasi inquiry, pembacaan body, dan rate limit (10 test baru; total 58).
- [x] Smoke test build produksi: health 503 tanpa DB, inquiry 400/413/415/429/200 (spam)/503 (no DB), method salah 405.
- [ ] Inquiry tersimpan ke PostgreSQL nyata — blocker: `DATABASE_URL` dan PostgreSQL belum tersedia.

### Fase 4–5 — Auth/session admin custom dan admin awal

- [x] Verifikasi runtime: `node:crypto` Node 22.23.4 belum menyediakan Argon2; `@node-rs/argon2` 2.2.2 menghasilkan dan memverifikasi `$argon2id$` dengan opsi 19 MiB, 2 pass, 1 lane.
- [x] `src/lib/auth/password.ts` untuk validasi kekuatan password, hash, dan verifikasi Argon2id.
- [x] `scripts/create-admin.ts` + `npm run admin:create`; kredensial dari env (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, opsional `ADMIN_ROLE`), tanpa kredensial default, tidak mencetak hash/password.
- [x] Token sesi acak 256-bit; disimpan sebagai HMAC-SHA256 dengan `SESSION_SECRET` (minimal 32 karakter), bukan plaintext; TTL 8 jam.
- [x] Cookie `asatech_session` HttpOnly, SameSite=Strict, Secure pada HTTPS/production/`X-Forwarded-Proto: https`.
- [x] `POST /api/auth/login` dan `POST /api/auth/logout`: rate limit login, batas body 4 KB, pesan generik, dummy Argon2 verify untuk email tak dikenal, cabut sesi di DB saat logout.
- [x] Middleware server-side: `/admin/*` dan `/api/admin/*` dilindungi; API admin butuh role `admin`, halaman admin butuh staf aktif; `Cache-Control: no-store` pada halaman admin.
- [x] Halaman `/admin/login` dan `/admin` minimal; `next` redirect hanya menerima path `/admin...`; tidak ada pengelolaan konten pada irisan ini.
- [x] Unit test password, sesi/cookie, dan guard role (15 test baru; total 73).
- [x] Smoke test build produksi: `/admin` redirect 303, `/api/admin/*` 401, login GET 405, 503 tanpa konfigurasi, error generik tanpa membocorkan `DATABASE_URL`/stack trace.
- [ ] Login/session dan provisioning admin terhadap PostgreSQL nyata — blocker: `DATABASE_URL` belum tersedia.
- [x] Pemeriksaan Origin/CSRF eksplisit untuk mutasi admin — lihat Fase 5b.
- [x] CRUD admin konten custom (produk, artikel, penulis, taksonomi, hero, CCTV, media) dibuat di Fase 7 Irisan 2; inquiry minimal tercakup Fase 5b, pengaturan situs dan redirect tercakup Fase 6a, serta halaman statis tercakup Fase 6b.

### Fase 5b — Proteksi Origin/CSRF dan admin inquiry minimal

- [x] `src/lib/security/origin.ts` + test: validasi `Origin`, `Referer`, dan `Sec-Fetch-Site` untuk metode tidak aman; origin yang diterima berasal dari `SITE_URL` dan Host/protokol request tervalidasi; tolak `Origin: null`, origin asing, cross-site, dan permintaan tanpa bukti same-origin.
- [x] Middleware menerapkan `checkSameOrigin` pada mutasi `/api/admin/*`, halaman `/admin/inquiries`, serta `/api/auth/login` dan `/api/auth/logout`; `/admin/inquiries` hanya untuk role `admin` (staf non-admin 403).
- [x] `GET /api/admin/inquiries` (filter status, pagination limit maks 50, offset) dan `PATCH /api/admin/inquiries/[id]` (UUID + enum status, body 2 KB, error generik, status 401/403/404/503) memakai repository admin dan guard role ganda.
- [x] Halaman `/admin/inquiries` untuk daftar/filter/muat lebih banyak/ubah status dan tautan dari `/admin`; elemen dirender lewat DOM `textContent` tanpa `innerHTML`.
- [x] Unit test parser daftar/update, serialisasi, validasi UUID, Origin/CSRF, dan route admin (guard berlapis, validasi, 405, 503 tanpa DB) (22 test baru; total 100).
- [ ] Uji UI admin inquiry dan mutasi status dengan sesi login nyata + PostgreSQL — blocker: `DATABASE_URL` dan PostgreSQL belum tersedia.
- [x] CRUD admin konten lain: produk, artikel, media, taksonomi, penulis, hero, dan CCTV selesai di Fase 7 Irisan 2.

### Fase 6a — Admin pengaturan situs & redirect

- [x] Repository admin `saveSiteSettings` (upsert baris `default`) dan `listRedirects`/`getRedirectById`/`findRedirectByFromPath`/`createRedirect`/`updateRedirect`/`deleteRedirect`.
- [x] API `GET/PUT /api/admin/settings`: guard role `admin` ganda (middleware + handler), body JSON maks 8 KB, validasi judul/tagline/URL origin/gambar OG/pemisah judul, error generik, `no-store`.
- [x] API `GET/POST /api/admin/redirects` dan `GET/PUT/DELETE /api/admin/redirects/[id]`: filter `active`, pagination limit 20/maks 50, UUID tervalidasi, kode status 301/302/307/308, body maks 4 KB, tolak self-redirect dan duplikat `fromPath` (409, termasuk race unique constraint).
- [x] Validasi path redirect: `fromPath` dinormalkan tanpa trailing slash, wajib path internal, prefix sistem `/admin`, `/api`, `/media`, `/_astro`, `/_emdash` ditolak; `toPath` internal aman atau URL http(s) tanpa kredensial; segmen `.`/`..` dan percent-encoded traversal (`%2e`/`%2f`/`%5c`) ditolak.
- [x] Halaman `/admin/settings` dan `/admin/redirects` (form, field error, loading/empty/error, edit/hapus redirect, muat lebih banyak); semua nilai dirender lewat DOM `textContent` tanpa `innerHTML`; tautan dari `/admin` hanya untuk role `admin`.
- [x] Middleware menambahkan `/admin/settings` dan `/admin/redirects` ke halaman admin-only; mutasi API tetap melewati `checkSameOrigin` sebagai bagian `/api/admin/*`.
- [x] Unit test validasi, serialisasi, route guard/validasi/405/503 tanpa DB (25 test baru; total 125 lulus).
- [x] Smoke test build produksi 13/13: API settings/redirect tanpa sesi 401 + `no-store`/`nosniff`; halaman settings/redirect (termasuk trailing slash) 303 ke login dengan `no-store`; route publik `/` dan `/products` tetap 200.
- [ ] Integration test dan uji UI settings/redirect dengan login nyata + PostgreSQL — blocker: `DATABASE_URL` dan PostgreSQL belum tersedia.
- [x] Hubungkan `site_settings` ke head/SEO publik dan `redirects` ke resolusi route publik — selesai di Fase 7 (Irisan 1).

### Fase 6b — Admin halaman statis

- [x] Repository admin `listAdminPages`, `getAdminPageById`, `findAdminPageBySlug`, `createAdminPage`, `updateAdminPage`, `deleteAdminPage` dengan pagination aman dan pemisahan dari repository publik.
- [x] `src/lib/api/admin-pages.ts`: parser body editor teks minimal (`## ` → `h2`, `### ` → `h3`), analisis kelayakan edit body Portable Text, validasi judul/slug/status/SEO/URL kanonis, query filter status + pagination, dan serialisasi item/ringkasan.
- [x] API `GET/POST /api/admin/pages` dan `GET/PUT/DELETE /api/admin/pages/[id]`: guard role `admin` ganda, body maks 32 KB, UUID tervalidasi, slug sistem ditolak, duplikat slug 409 termasuk unique violation, `PUT` menolak ubah body pada blok lanjutan tanpa menimpa data lama, error generik, `no-store`/`nosniff`, dan 405 dengan `Allow`.
- [x] Halaman `/admin/pages`: form tambah/ubah dengan field error, filter status, pagination muat lebih banyak, konfirmasi hapus, peringatan halaman belum tampil di route publik, dan peringatan bila body memakai blok lanjutan (textarea dinonaktifkan, body tidak dikirim saat update). Semua nilai dirender lewat DOM `textContent` tanpa `innerHTML`.
- [x] Middleware menambahkan `/admin/pages` ke halaman admin-only; tautan halaman statis dari `/admin` hanya muncul untuk role `admin`.
- [x] Unit test parser/analisis body, validasi field, query, serialisasi, guard route, validasi body/content-type/ukuran, 405, dan 503 tanpa DB (12 test baru; total 137 lulus).
- [x] Smoke test build produksi 13/13: `/admin/pages` dan `/admin/pages/` tanpa sesi redirect 303 ke login dengan `no-store` + header keamanan; `GET/POST /api/admin/pages` dan `GET/PUT/DELETE /api/admin/pages/[id]` tanpa sesi 401 JSON generik + `no-store`/`nosniff`; `/`, `/products`, dan `/contact` tetap 200; `/api/health` tanpa DB tetap 503 generik.
- [ ] Integration test dan uji UI halaman statis dengan login nyata + PostgreSQL — blocker: `DATABASE_URL` dan PostgreSQL belum tersedia.
- [x] Hubungkan `pages` custom ke route publik `[slug].astro`/head/SEO — selesai di Fase 7 (Irisan 1).

### Fase 7 (Irisan 1) — Settings, halaman statis, dan redirect custom ke publik

- [x] `loadPublicSiteSettings` membaca `site_settings` id `default` dari PostgreSQL; fallback ke EmDash lalu default bila baris belum ada, DB belum dikonfigurasi, atau query gagal.
- [x] `Base.astro` merender head/SEO sendiri (title, description, robots, canonical, OG, Twitter, article meta) dan JSON-LD `WebSite`/`BlogPosting` dengan nonce CSP; `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd` tidak dipakai di halaman publik.
- [x] `[slug].astro` memeriksa `getPageBySlug` (semua status): halaman terbit dirender custom, draft/terjadwal 404 dan menimpa slug EmDash, baris tidak ada atau query gagal fallback ke EmDash.
- [x] Renderer Portable Text aman (`renderPortableTextHtml`) untuk paragraf, h2–h6, blockquote, list bullet/number, mark teks, dan link tervalidasi; blok/mark tak dikenal dilewati.
- [x] Middleware meresolusi redirect publik `GET`/`HEAD`: normalisasi trailing slash, lewati prefix sistem, pertahankan query string, validasi status 301/302/307/308 dan tujuan aman, anti self-loop, fail-open saat error DB.
- [x] UI admin halaman statis/panel admin menyatakan halaman terbit tampil di `/{slug}`.
- [x] Unit test baru 24 (total 161 lulus).
- [x] `npm run typecheck` 0 error/0 warning/0 hint; `npm run build` sukses.
- [x] Smoke build produksi lokal tanpa PostgreSQL: `/`, `/products`, `/posts`, `/contact`, `/admin/login` 200; `/api/health` 503 generik; CSP nonce cocok dengan JSON-LD; canonical/OG benar.
- [ ] Verifikasi production dengan PostgreSQL nyata: settings custom menggantikan identitas EmDash, halaman published tampil, draft 404, halaman custom menimpa slug EmDash, redirect aktif 301/302/307/308 dengan query string, error DB tidak mematikan situs.
- [ ] Cache/invalidasi settings dan redirect bila trafik meningkat (saat ini query langsung tiap request).

### Fase 7 (Irisan 2) — Admin custom mirip EmDash (shell, CRUD konten, media)

- [x] Shell admin bersama `src/components/admin/AdminLayout.astro` + `src/styles/admin.css` (`.adm-*`, `body.adm-body`, sidebar, topbar, grup navigasi, responsif) dan helper klien `src/scripts/admin-ui.ts` (DOM `textContent`/`createElement`, `requireEl`, `apiJson`, `showFeedback`, `bindAutoSlug`, tanggal).
- [x] Halaman `/admin/login`, `/admin` (dashboard), `/admin/inquiries`, `/admin/pages`, `/admin/settings`, `/admin/redirects` dimigrasikan ke shell baru; dashboard memuat statistik PostgreSQL (produk, artikel, halaman, inquiry, redirect aktif) dengan pesan fallback bila DB belum tersedia/tidak terhubung.
- [x] Modul validasi bersama `src/lib/api/admin-validation.ts` (teks wajib/opsional, boolean, URL http(s)/gambar, tanggal opsional, pagination limit/offset, `ValidationErrors`) dan guard admin seragam di semua handler (role `admin`, `readLimitedJson`, 503 tanpa DB, 404/400, error generik, `no-store`).
- [x] Taksonomi: repository admin + API `GET/POST/PUT/DELETE /api/admin/{categories,brands,tags}` (termasuk filter `kind` kategori `product`/`post` dan pagination/search) + UI `/admin/categories`, `/admin/brands`, `/admin/tags` (list + form create/edit, filter, muat lebih banyak, hapus).
- [x] Produk: `src/lib/api/admin-products.ts`, repository transaksi (`products` + `product_images` + `product_related`), API `/api/admin/products` + `[id]`, UI `/admin/products` (nama, slug otomatis, SKU, ringkasan, harga/stok nullable, kategori `kind=product`, brand, status draft/published/archived, featured, jadwal terbit, repeater spesifikasi dan gambar, multi-select produk terkait, SEO, body teks ke Portable Text). Guard relasi diri dan 409 slug duplikat.
- [x] Artikel: `src/lib/api/admin-posts.ts`, repository transaksi (`posts` + `post_tags` + `post_related`), API `/api/admin/posts` + `[id]`, UI `/admin/posts` (status draft/published/archived, penulis, kategori `kind=post`, tag, artikel terkait, featured image, SEO, jadwal, body teks ke Portable Text). Guard relasi diri dan validasi referensi UUID.
- [x] Penulis: `src/lib/api/admin-authors.ts`, repository admin, API `/api/admin/authors` + `[id]`, UI `/admin/authors` (nama, slug, bio, avatar URL, link sosial).
- [x] Hero beranda & paket CCTV: `src/lib/api/admin-showcase.ts`, repository admin, API `/api/admin/hero` + `[id]` dan `/api/admin/cctv` + `[id]`, UI `/admin/hero` dan `/admin/cctv` (headline/badge/subheadline/latar/CTA untuk hero; nama/deskripsi/harga nullable/daftar isi/gambar/jasa pasang untuk CCTV; urutan, aktif/terbit, `publishedAt` otomatis saat pertama terbit).
- [x] Media library custom: `src/lib/api/admin-media.ts` (magic bytes JPG/PNG/WebP/GIF/AVIF, nama file aman, URL `/media/<nama>`), `src/lib/media/storage.ts` (simpan/baca/daftar/hapus file persisten; default `./media-library`, bisa diatur `MEDIA_STORAGE_DIR`), API `GET/POST/DELETE /api/admin/media` (multipart berlimit streaming via `readLimitedFormData`, maks 5 MB, nama acak 8 byte hex, ekstensi dari magic bytes bukan nama asli), route publik `GET/HEAD /media/[filename]` (tanpa traversal, `Content-Type` dari ekstensi tervalidasi, `Cache-Control` immutable, `nosniff`, `CORP: same-origin`), UI `/admin/media` (unggah, grid, salin URL, hapus).
- [x] `src/lib/http/request.ts`: ekstrak `readLimitedBytes` streaming dan tambah `readLimitedFormData` (wajib `multipart/form-data`, batas byte streaming + allowance multipart 64 KB).
- [x] Nav `AdminLayout` memuat tautan Dashboard, Produk, Artikel, Halaman, Penulis, Hero Beranda, Paket CCTV, Kategori, Brand, Tag, Media, Inquiry, Redirect, Pengaturan (item admin-only); `ADMIN_ONLY_PAGE_PREFIXES` di `src/middleware.ts` mencakup seluruh prefix halaman admin baru.
- [x] `.gitignore` mengabaikan `media-library`; `.env.example` mendokumentasikan `MEDIA_STORAGE_DIR` opsional.
- [x] Test baru 58 (total 219/219 lulus): validator/route taksonomi, produk, artikel, penulis, hero/CCTV, media (unit storage + route admin/publik), `readLimitedFormData`, dan `request` test lama.
- [x] `npm run typecheck` 0 error / 0 warning / 0 hint (214 file); `npm run build` sukses (warning chunk admin EmDash >500 kB tetap ada).
- [ ] Integration test dan uji UI seluruh admin baru dengan sesi login nyata + PostgreSQL production — blocker: `DATABASE_URL` dan PostgreSQL tidak tersedia di lingkungan lokal; production saat ini masih 500 dan belum bisa diverifikasi.
- [ ] Body produk/artikel/halaman memakai editor teks minimal (heading `##`/`###`, paragraf) yang dikonversi ke Portable Text; belum ada editor kaya WYSIWYG, unggah media inline di editor, revisi, preview draf, atau riwayat versi seperti EmDash.
- [ ] Route publik custom sudah mencakup katalog, detail produk/artikel, kategori, brand, tag, beranda, hero/CCTV, header, dan search. Fallback/handling legacy masih perlu audit produksi; data custom belum diimpor dari EmDash.
- [ ] Verifikasi production 500: restart Passenger dan smoke test publik setelah import PostgreSQL perlu dilakukan cPanel.
- [x] Admin item routes menerima ID UUID dan ID legacy aman hasil import EmDash; hero edit/delete tidak lagi menolak ID legacy.

### Audit pra-fase berikutnya (2026-12-26)

- [x] Audit kode backend custom, migration/schema, konfigurasi deployment, test, dan dependency tree.
- [x] Perbaiki pool PostgreSQL: tambah `connectionTimeoutMillis` 5000 ms dan listener `error` agar error idle client tidak mematikan proses.
- [x] Perbaiki validasi inquiry: tolak NUL/control character, normalisasi CRLF, tolak `sourceUrl` protocol-relative/backslash, dan validasi `productId` harus produk published sebelum insert (mencegah FK violation menjadi 500).
- [x] Perbaiki mapper brand publik agar menghormati jadwal `publishedAt` (brand terjadwal tidak bocor lewat relasi produk).
- [x] Samakan atribut cookie saat logout (`HttpOnly`, `Secure`, `SameSite=Strict`) dan tambah `X-Content-Type-Options: nosniff` pada respons JSON.
- [x] Normalisasi trailing slash pada pengecekan path admin agar `/admin/login/` tidak terjebak redirect login.
- [x] Tambah unit test untuk temuan tersebut (total 78 test lulus).
- [ ] Tetapkan kebijakan trusted proxy/IP untuk rate limit di Passenger: `clientAddress` bisa berupa IP proxy bersama (bucket global, rawan lockout) atau `X-Forwarded-For` bisa dipalsukan bila aplikasi dapat diakses langsung. Perlu konfigurasi proxy/`security.allowedDomains` dan verifikasi di cPanel sebelum launch.
- [ ] Perbarui `scripts/launch-check.ts` ke environment custom (`DATABASE_URL` PostgreSQL, `SESSION_SECRET` min 32 karakter, `SITE_URL`, cek EmDash sudah dihapus); saat ini masih menuntut variabel EmDash/S3/REDIS dan gagal 7 blocker di lingkungan tanpa `.env`.
- [ ] Bersihkan `.env.example` dari duplikasi `DATABASE_URL` dan instruksi EmDash setelah EmDash dihapus.
- [ ] Putuskan housekeeping sesi kedaluwarsa (belum ada pembersihan berkala) dan batas offset pagination publik.
- [ ] Rencanakan perbaikan dependency: dari 23 vulnerability, sebagian besar berasal dari `emdash` (critical `cross-spawn`, high `dompurify`/`sanitize-html`/`parse5`, moderate `hono`/`ws`/`@emdash-cms/auth`) dan `@astrojs/vercel` (`tar`, `svgo`, `css-select`, `domutils`, `minimatch`, dll.); `drizzle-kit`/`esbuild` hanya dev. Tinjau ulang setelah EmDash dan adapter Vercel tidak dipakai, jangan `audit fix --force` yang menurunkan/mengganti major sembarangan.

### Fase 6–12 — Belum dimulai

- [x] API Astro (`/api/health`, inquiry, dsb.) — lihat Fase 3.
- [x] Auth/session admin custom — lihat Fase 4–5.
- [x] Admin custom lanjutan (shell, dashboard, produk, artikel, halaman, penulis, taksonomi, hero, CCTV, media, settings, redirect, inquiry) — lihat Fase 7 Irisan 2; body editor masih teks minimal (belum rich text/revisi/preview).
- [ ] Migrasi route publik (settings, halaman statis, dan redirect custom selesai di Fase 7 Irisan 1; produk, artikel, kategori, brand, beranda, hero, dan CCTV masih EmDash).
- [ ] Search, SEO, sitemap (JSON-LD dan head dasar sudah pindah ke `Base.astro`; sitemap/robots custom belum).
- [x] Upload/media custom — `/media/<file>` dan `/admin/media` (Fase 7 Irisan 2); media EmDash lama belum dimigrasikan.
- [x] Tambah `scripts/import-emdash.ts` dengan mode dry-run default, backup sumber saat `--apply`, pemetaan koleksi custom, dan salin media ke `MEDIA_STORAGE_DIR`; dry-run lokal selesai (database sumber saat ini berisi 0 baris konten). Import PostgreSQL production belum dijalankan.
- [ ] Hapus EmDash.
- [ ] Deployment PostgreSQL cPanel.
- [ ] Security/release gate.
- [ ] Audit dependency — `npm audit` masih melaporkan 23 vulnerability (2 low, 11 moderate, 9 high, 1 critical) pada dependency tree; `drizzle-orm` sudah dinaikkan ke `^0.45.4` untuk menutup advisory GHSA-gpj5-g38j-94v9, sisanya belum diaudit/diperbaiki.


## Phase 0 — Discovery & scaffold  ✅ SELESAI

- [x] Periksa repo (hanya `docs/`, tidak ada kode).
- [x] Verifikasi versi Astro (7.4.2) dan EmDash (1.3.0 / CLI 1.3.1).
- [x] Scaffold dari template resmi EmDash **Starter (Node.js)** — `create-emdash` bersifat interaktif, sehingga file template diambil dari `emdash-cms/templates/starter` dan dipasang manual.
- [x] Admin UI dapat dibuka (`/_emdash/admin/` → setup → dev bypass `dev@emdash.local`). **2026-10-28:** wizard setup diselesaikan di browser dan admin memakai passkey asli; dev-bypass hanya fallback (lihat ADR-032).
- [x] Konten dapat dibuat/disimpan (draft), dipublikasikan, dan dirender publik; draft tidak tampil (404).
- [x] `npm run typecheck` lulus (0 error).
- [x] `npm run build` lulus.
- [x] `npm run start` menyajikan build produksi (HTTP 200).
- [x] `npx emdash doctor` lulus.
- [x] Catat versi dependency & keputusan (lihat `DECISIONS.md`).

### Catatan/blocker Phase 0
- Node.js sistem saat Phase 0 masih v22.22.2 (< minimum v22.23.4). **Sudah diperbaiki pada 2026-10-26**: Node v22.23.4 dipasang di level user dan `node_modules` dipasang ulang dengan `npm ci` (lihat ADR-014).
- `npm audit` melaporkan 6 high severity dari transitive `zod` di `emdash`; saran fix menurunkan `emdash` ke 0.36.0 (breaking). **Tidak diterapkan saat Phase 0.** Phase 7 menambahkan override `zod@4.6.7` dan audit menjadi 0 vulnerability (lihat ADR-029).
- Setup wizard passkey tidak dapat diselesaikan headless; verifikasi tulis memakai dev bypass CLI. **2026-10-28:** wizard diselesaikan di browser dengan passkey; jalur headless tetap memakai dev-bypass untuk uji otomatis.
- **Operasional dev:** setelah `setup/dev-reset` atau menyelesaikan setup passkey, **restart dev server** (`npx astro dev stop` lalu jalankan ulang). Proses lama dapat menyimpan state yang membuat `POST /_emdash/api/content/{collection}` gagal `401 NOT_AUTHENTICATED` padahal GET/PUT tetap berhasil (lihat ADR-032).
- Warning chunk > 500 kB dari bundle admin EmDash (bukan halaman publik).

## Phase 1 — Design system & public shell  ✅ SELESAI

- [x] Logo/brand placeholder yang jelas bisa diganti (`src/components/Logo.astro`, memakai site logo EmDash jika ada).
- [x] Token desain terpusat (`src/styles/tokens.css`) + reset & primitif (`src/styles/global.css`).
- [x] Container, grid, stack/cluster, button, badge, card, breadcrumb, field, empty state.
- [x] Header responsif (nav desktop, disclosure mobile + search), footer, skip link.
- [x] 404, 500, dan empty state pada daftar artikel/kategori/tag.
- [x] Mobile (390px), tablet (834px), desktop (1440px) diperiksa lewat screenshot headless.
- [x] Focus ring keyboard diverifikasi (Tab pada menu mobile), kontras teks ≥ AA.
- [x] `npm run typecheck` dan `npm run build` lulus.

Catatan Phase 1:
- Sidebar widget EmDash tidak dirender di halaman artikel; konten terkait akan dibuat eksplisit pada Phase 3 agar tidak memakai widget berbahasa Inggris.
- Label menu/taxonomy seed diubah ke Bahasa Indonesia.

## Phase 2 — Content model + storefront  ✅ SELESAI

- [x] Koleksi `products` (routable `/products/{slug}`) dan `brands` (non-routable) sesuai kapabilitas EmDash.
- [x] Taxonomy `product_category` (hierarkis, hanya untuk `products`).
- [x] Listing produk (`/products`), arsip kategori (`/products/category/{slug}`), detail produk (`/products/{slug}`).
- [x] Pagination cursor yang crawlable (`?cursor=`) pada listing dan arsip kategori.
- [x] Pencarian produk melalui LiveSearch EmDash + `routeMap` (`products`/`posts`/`pages`).
- [x] Related products dari relasi `related_products`, dengan fallback produk sekategori.
- [x] Beranda: kategori produk (dengan jumlah) dan produk `featured`.
- [x] Kartu produk menampilkan gambar/placeholder, kategori, nama, ringkasan, serta harga/ketersediaan hanya bila valid.
- [x] Harga dan ketersediaan yang kosong ditampilkan jujur ("Harga belum tersedia", "Ketersediaan belum tersedia").
- [x] Konten DEMO ditandai jelas dan hanya ada di `seed/seed.json` (lihat catatan).
- [x] `npm run typecheck` 0 error, `npm run build` sukses, build produksi diuji.

### Verifikasi acceptance Phase 2
- Produk dibuat lewat API CMS (draft) → `/products/produk-uji-cms` **404**, tidak muncul di listing, arsip kategori, sitemap, dan pencarian.
- Setelah `publish` → route canonical **200**, muncul di listing/arsip/sitemap/pencarian, `<title>` dan canonical benar.
- Setelah `delete` + `permanent delete` → **404** lagi; tidak ada entri uji tersisa.
- Produk draft seed `produk-demo-draf` tetap **404**; kategori tidak dikenal → **404**.

### Catatan/limitasi Phase 2
- `docs/02-ARCHITECTURE.md` dan `docs/04`–`10`, `docs/12`–`17` belum tersedia; model konten diturunkan konservatif dari PRD (lihat `03-CONTENT-MODEL.md`).
- `featured` tidak bisa dipakai di `where` pada EmDash 1.3.x (tipe `WhereValue` tidak menerima boolean), jadi filter `featured` dilakukan di memori atas satu halaman kandidat. Perlu ditinjau ulang bila katalog membesar.
- `getEmDashCollection` tidak mendukung `references`, sehingga nama merek hanya tampil di halaman detail (bukan di kartu listing).
- Label `availability` disimpan sebagai teks Indonesia (`Tersedia`, `Tidak tersedia`, `Pre-order`); perubahan opsi harus disertai migrasi data.
- Relasi/brand belum punya halaman publik; brand sengaja non-routable sampai ada kebutuhan nyata.
- **Data DEMO:** seed masih berisi 2 merek + 3 produk terbit + 1 produk draft DEMO. Belum ada guard yang mencegah seed diterapkan ke production; seed harus diganti/dihapus manual sebelum publikasi.
- Belum ada CTA inquiry/beli (Phase 6) dan belum ada JSON-LD Product/Offer (Phase 4).

## Phase 3 — Editorial/blog  ✅ SELESAI

- [x] Koleksi `posts` memakai dukungan bawaan EmDash: `drafts`, `revisions`, `preview`, `scheduling`, `search`, `seo`.
- [x] Field `title`, `featured_image`, `content` (portableText), `excerpt`, dan relasi diri `related_posts`.
- [x] Penulis memakai **bylines** EmDash (bukan collection kustom); 1 byline DEMO di seed.
- [x] Taxonomy `category` (hierarkis) dan `tag` untuk artikel, label Indonesia, termasuk tag `panduan`.
- [x] Listing `/posts` dengan pagination cursor dan navigasi kategori ber-count.
- [x] Detail `/posts/{slug}`: judul, ringkasan, gambar utama, penulis, tanggal, estimasi waktu baca, daftar isi, isi, tag, kotak penulis, dan artikel terkait.
- [x] Arsip `/category/{slug}` dan `/tag/{slug}` (pagination cursor, empty state).
- [x] Beranda memakai komponen kartu artikel yang sama (`PostGrid`).
- [x] Daftar isi dirender server (rail di desktop, disclosure di mobile) dengan anchor `id` yang dibuat dari teks heading; tanpa JavaScript.
- [x] Artikel terkait: relasi `related_posts`; bila kosong, fallback ke artikel lain dalam kategori yang sama.
- [x] Banner pratinjau + `Cache-Control: private, no-store` pada tautan preview.
- [x] Entri DEMO bahasa Inggris lama (`welcome`) dihapus (trash + permanent).
- [x] `npm run typecheck` 0 error, `npm run build` sukses, build produksi diuji di port 4322.

### Verifikasi acceptance Phase 3
- `/posts` dan 3 detail artikel → **200**; `/category/general`, `/category/updates`, `/tag/panduan` → **200**; tag tak dikenal → **404**.
- Anchor TOC (`#mulai-dari-kebutuhan`, dst.) cocok dengan `id` heading dan dapat diklik; TOC ganda tidak muncul (rail disembunyikan di <64rem, disclosure disembunyikan di ≥64rem).
- Byline tampil di kartu, header artikel, dan kotak “Tentang penulis”; tanggal dan estimasi baca tampil.
- Artikel terkait: entri dengan `related_posts` menampilkan relasi eksplisit; entri tanpa relasi memakai fallback kategori (tanpa menampilkan dirinya sendiri).
- Alur pratinjau: artikel uji dibuat sebagai draft → publik **404**; `POST .../preview-url` → halaman **200** dengan banner pratinjau dan `no-store`; setelah publish → publik **200** tanpa banner; entri uji dihapus permanen.
- Sitemap `/sitemap-posts.xml` hanya memuat 3 artikel terbit (entri uji dan `welcome` tidak ada).

### Catatan/limitasi Phase 3
- `docs/02-ARCHITECTURE.md` dan dokumen `04`–`10`, `12`–`17` masih belum tersedia; model editorial diturunkan konservatif dari PRD (F-04) dan didokumentasikan di `03-CONTENT-MODEL.md`.
- Anchor heading berasal dari teks heading. Mengubah judul heading akan mengubah anchor, sehingga tautan lama ke bagian tersebut bisa putus. Belum ada mekanisme anchor manual.
- Daftar isi hanya mencakup `h2`/`h3`; heading di dalam blok kustom (mis. embed) tidak ikut.
- Estimasi waktu baca memakai 200 kata/menit atas teks blok, bukan pengukuran nyata.
- “Diperbarui” hanya tampil bila `updatedAt` jatuh pada hari kalender yang berbeda dari `publishedAt`, agar penyuntingan rutin di hari yang sama tidak menjadi noise.
- Tautan preview tetap valid sampai kedaluwarsa meskipun artikel sudah dipublikasikan (perilaku bawaan EmDash).
- Arsip kategori/tag belum masuk sitemap; keputusan dan alasannya dicatat pada catatan Phase 4.
- Belum ada RSS feed, komentar, atau widget sidebar; tidak termasuk lingkup Phase 3.
- Locale default CMS masih `en` meskipun konten Indonesia; perubahan locale memerlukan migrasi konten (open item).
- **Data DEMO:** 3 artikel + 1 byline DEMO masih ada di seed dan database; harus diganti/dihapus sebelum publikasi.

## Phase 4 — SEO foundation  ✅ SELESAI

- [x] Head metadata tetap memakai `getSeoMeta()` + `EmDashHead` (satu sumber, tanpa duplikasi `<title>`/description/canonical).
- [x] Canonical untuk **semua** route indexable, memakai origin publik terkonfigurasi dan membuang query string.
- [x] Halaman `noindex` (404, 500, preview, entri dengan SEO `noIndex`) tidak mengeluarkan canonical.
- [x] Open Graph: `og:type=article` + `article:published_time`/`article:modified_time`/`article:author` untuk artikel; `og:image` absolut untuk semua halaman.
- [x] JSON-LD `BlogPosting` untuk artikel (headline, description, image, URL, tanggal, penulis, publisher) dan `WebSite` untuk halaman non-artikel.
- [x] Gambar sosial default `public/og-default-demo.png` (1200×630, ditandai DEMO) sebagai fallback; site setting `seo.defaultOgImage` tetap menang bila diisi admin.
- [x] Site URL publik dibaca dari `EMDASH_SITE_URL`/`SITE_URL` (runtime `process.env`) → config → origin request, konsisten untuk canonical, sitemap, robots, dan OG.
- [x] `robots.txt` bawaan EmDash: allow publik, disallow `/_emdash/`, `Sitemap:` memakai origin terkonfigurasi.
- [x] Sitemap otomatis hanya memuat entri terbit dan tidak `noIndex`; draft dan entri uji tidak muncul.
- [x] Redirect bawaan EmDash diuji lewat seed: `/posts/welcome` → `/posts` (301).
- [x] SEO panel EmDash diuji: title/description/canonical/noIndex dari panel menimpa default dan konsisten di `<head>`, serta `noIndex` mengeluarkan entri dari sitemap.
- [x] `npm run typecheck` 0 error, `npm run build` sukses, build produksi diuji dengan `EMDASH_SITE_URL` berbeda dari origin request.

### Verifikasi acceptance Phase 4
- Tidak ada duplikasi: tepat 1 `<title>`, 1 `meta[name=description]`, 1 `link[rel=canonical]`, 1 `og:title`, dan 1 `og:image` per halaman yang diperiksa.
- `/`, `/posts`, `/products`, arsip kategori/tag, dan halaman konten → canonical absolut; `/posts?ref=abc` → canonical `.../posts`.
- 404 → `noindex, nofollow` tanpa canonical; preview draft → `noindex, nofollow`, tanpa canonical, banner pratinjau tetap tampil; draft tanpa token → 404.
- Artikel → `og:type=article`, `twitter:card=summary_large_image`, JSON-LD `BlogPosting`; headline/description/image/url/datePublished/dateModified/author/publisher terisi.
- Entri uji dengan SEO panel `noIndex=true` → `noindex` + tanpa canonical + **tidak** ada di `/sitemap-posts.xml`; setelah `noIndex=false` dan canonical eksplisit → canonical mengikuti nilai panel dan entri kembali ke sitemap. Entri uji dihapus permanen.
- Produksi di port 4322 dengan `EMDASH_SITE_URL=http://localhost:4321`: canonical, `og:image`, JSON-LD, `robots.txt`, dan seluruh sitemap memakai `http://localhost:4321`, bukan origin request.
- `/og-default-demo.png` → 200 `image/png`; `/products/produk-demo-draf` → 404 dan absen dari sitemap; `/about` ada di `sitemap-pages.xml`.

### Catatan/limitasi Phase 4
- **Product/Offer JSON-LD belum dirender** karena belum ada harga, mata uang, atau ketersediaan valid (ADR-019). Halaman produk saat ini memakai JSON-LD `WebSite` bawaan EmDash untuk halaman non-artikel; ini akan diganti saat data penawaran tersedia.
- Sitemap bawaan EmDash hanya mengenumerasi collection, sehingga arsip `/category/*` dan `/tag/*` belum masuk sitemap meskipun indexable dan punya canonical. Keputusan: dibiarkan sampai Phase 7 (route audit) atau sampai ada plugin sitemap; jangan menambah daftar manual yang mudah basi.
- Halaman hasil pagination (`?cursor=`) dikanonikalkan ke halaman pertama; halaman kedua dan seterusnya tidak diindeks. Ini disengaja untuk menghindari duplikasi.
- Gambar sosial default adalah placeholder DEMO; ganti melalui Site Settings (`seo.defaultOgImage`) atau ganti `public/og-default-demo.png` sebelum publikasi.
- Verifikasi Google Search Console / Bing belum bisa dilakukan karena kode verifikasi dan domain belum tersedia.
- `EMDASH_SITE_URL` **wajib** diisi di produksi. Tanpa itu canonical/OG/sitemap mengikuti origin request, yang bisa salah di balik reverse proxy.
- Redirect masih berupa satu aturan DEMO di seed; aturan produksi harus ditambahkan lewat admin/seed saat URL lama diketahui.

## Phase 5 — SEO Review UI  ✅ SELESAI

- [x] Panel editor native EmDash (`seo-review`) untuk koleksi `posts`, `products`, dan `pages`, terdaftar lewat `admin.editorPanels` di `astro.config.mjs`.
- [x] Pratinjau SERP desktop dan mobile (simulasi, diberi label) memakai judul, URL tampilan, dan deskripsi final.
- [x] Audit checks: judul/deskripsi ada, panjang judul/deskripsi (saran), heading H2/H3, H1 di konten, urutan heading, konten kosong, konten tipis, tautan internal, tautan lokal rusak, gambar tanpa alt, alt gambar utama, gambar sosial (termasuk peringatan placeholder DEMO), konsistensi canonical, info noindex, nama situs berulang.
- [x] Skor dengan rincian bobot (wajib 25, peringatan 8, saran 2, info 0) dan label eksplisit “panduan internal, bukan prediksi peringkat Google”.
- [x] Publish gate `content:beforePublish` memblokir **hanya** temuan wajib: judul kosong, konten utama kosong, slug kosong. Peringatan/saran tidak memblokir.
- [x] Panel membaca **revisi draf terakhir yang tersimpan** (baris live + revisi draf + `_slug` terstaging), bukan hanya baris terbit.
- [x] Audit engine murni + adapter yang meniru `getSeoMeta()` dan fallback `Base.astro`, sehingga pratinjau konsisten dengan output publik.
- [x] Unit test engine audit (21 test) memakai `node --experimental-strip-types --test` tanpa menambah Vitest/tsx.
- [x] Aksi panel “Periksa ulang” memuat ulang blok dan mengembalikan toast.
- [x] `npm run typecheck` 0 error/0 warning/0 hint (42 file), `npm test` 21/21 lulus, `npm run build` sukses, `npx emdash doctor` semua cek lulus.

### Verifikasi acceptance Phase 5
- Manifest dev dan build produksi menampilkan plugin `seo-review` dengan `enabled: true`, `adminMode: "blocks"`, dan editor panel untuk `posts`/`products`/`pages`.
- Panel berhasil dibuka untuk entri `posts`, `products` (termasuk produk draf), dan `pages`.
- **Data draf:** draf tersimpan dengan konten kosong membuat panel menampilkan “Publikasi akan diblokir” / “Konten utama kosong”, sementara halaman publik tetap menyajikan konten terbit. `POST .../publish` mengembalikan `PUBLISH_REJECTED` dengan alasan gate. Draf kemudian dibuang (`discard-draft`).
- Entri uji valid berhasil dipublikasikan lewat API, lalu di-trash dan dihapus permanen; route publik kembali **404**.
- Aksi `block_action` `refresh` mengembalikan toast “Pemeriksaan diperbarui.” dan blok yang dirender ulang.
- **Konsistensi output:** setelah SEO override diisi, judul, deskripsi, dan canonical pada panel sama persis dengan `<head>` halaman publik; override dikembalikan.
- **noindex:** halaman publik mengeluarkan `noindex` tanpa canonical; panel menampilkan “Halaman noindex” dan **tidak** menampilkan “Canonical kosong”.
- Build produksi di port 4322 dengan `EMDASH_SITE_URL=http://localhost:4321` menyajikan manifest dan panel; canonical panel sama dengan halaman publik.

### Catatan/limitasi Phase 5
- Panel hanya mengaudit **revisi draf terakhir yang tersimpan**. Ketikan yang belum disimpan di editor tidak terlihat; ini disebutkan di dalam panel.
- Pemeriksaan tautan lokal rusak hanya berjalan di panel (memakai daftar path terbit); publish hook melewatinya agar publikasi tetap cepat.
- Gate hanya memblokir tiga masalah wajib. Kualitas editorial lain (deskripsi kosong, alt gambar, konten tipis, dsb.) tetap berupa peringatan/saran.
- Skor adalah panduan internal dengan bobot tetap, bukan prediksi peringkat Google dan bukan audit teknis menyeluruh (Core Web Vitals, crawlability, dsb.).
- Pratinjau SERP adalah simulasi dengan pemotongan karakter tetap; tampilan Google berbeda per perangkat dan waktu.
- Plugin memakai `@emdash-cms/blocks` (dependency baru) untuk Block Kit; bundle admin tetap memicu warning chunk > 500 kB (sudah ada sejak Phase 0, bukan halaman publik).
- Locale CMS masih `en`; audit memakai teks Indonesia tetapi tidak mengubah locale konten.
- `docs/02-ARCHITECTURE.md` dan dokumen `04`–`10`, `12`–`17` masih belum tersedia.

## Phase 6 — Inquiry MVP  ✅ SELESAI — CTA aktif setelah env diisi

- [x] CTA WhatsApp + email pada halaman detail produk, hanya dirender bila kanal dikonfigurasi.
- [x] Nomor/URL tujuan dibaca dari environment server (`INQUIRY_WHATSAPP_NUMBER`, `INQUIRY_EMAIL`), bukan hard-code.
- [x] Validasi nomor WhatsApp (format internasional, 8–15 digit, menolak awalan 0) dan email sebelum membentuk tautan.
- [x] Pesan WhatsApp/email memuat judul produk dan URL canonical produk, sehingga admin tahu konteks permintaan.
- [x] WhatsApp membuka tab baru dengan `rel="noopener noreferrer"`; email memakai `mailto:` dengan subjek dan body terisi.
- [x] Bila tidak ada kanal valid, CTA diganti tombol nonaktif + pesan jelas; tidak ada tautan rusak atau status sukses palsu.
- [x] Catatan privasi: situs tidak menyimpan isi pesan; tidak ada form, tabel lead, atau endpoint inquiry pada fase ini.
- [x] Unit test untuk normalisasi nomor/email, penanganan konfigurasi tidak valid, dan pembentukan tautan (10 test baru; total 31).
- [x] `npm run typecheck` 0 error/0 warning/0 hint (45 file), `npm test` 31/31 lulus, `npm run build` sukses.

### Verifikasi acceptance Phase 6
- Build produksi dijalankan dengan `INQUIRY_WHATSAPP_NUMBER=+1 555 010 0000` dan `INQUIRY_EMAIL=uji@example.com`: halaman produk menampilkan **Chat WhatsApp** dan **Kirim email**; `wa.me` memuat nomor ternormalisasi + pesan ter-encode, `mailto:` memuat subjek/body, dan tautan WhatsApp memakai `target="_blank"` + `rel="noopener noreferrer"`.
- Tanpa env: halaman produk menampilkan “Kanal kontak belum tersedia” dan tombol **Hubungi penjual** dalam keadaan `disabled`; tidak ada tautan eksternal.
- Dengan WhatsApp tidak valid (`0812-...`) tetapi email valid: hanya **Kirim email** yang tampil; server mencatat peringatan konfigurasi tanpa membocorkan nilai ke halaman.
- Halaman produk tetap **200** pada ketiga skenario; tidak ada error server.

### Catatan/limitasi Phase 6
- **Nilai kontak sebenarnya belum diberikan.** CTA di produksi tetap nonaktif sampai `INQUIRY_WHATSAPP_NUMBER` dan/atau `INQUIRY_EMAIL` diisi. Jangan mengisi nomor/email contoh ke production.
- Tidak ada inquiry form, penyimpanan lead, atau pengiriman email server-side. Karena itu belum ada spam control/rate limit; menambah form nanti memerlukan validasi server, persetujuan privasi, dan akses admin terbatas.
- CTA hanya ada di halaman detail produk. Halaman kontak khusus dan CTA site-wide (header/footer) belum dibuat; dapat ditambahkan pada Phase 7 atau saat kontak resmi tersedia.
- Nomor WhatsApp wajib format internasional tanpa awalan 0 karena situs tidak mengetahui kode negara. Nomor lokal akan ditolak dan dianggap tidak dikonfigurasi.
- Nilai `INQUIRY_*` adalah konfigurasi server; mengubahnya memerlukan restart proses. Nilai ini tidak dirahasiakan (dipakai di tautan publik), tetapi tidak dikirim ke bundle client.
- Tidak ada janji waktu respons atau ketersediaan stok dalam pesan; konten pesan hanya konteks produk.

## Phase 7 — Launch hardening  🟡 KODE SELESAI — BLOCKER DATA/OPERASIONAL

- [x] Security review: auth admin, dev-bypass, API/CSRF, cookie, header, XSS, secret, upload, redirect, dependency.
- [x] `src/middleware.ts`: CSP publik + nonce per request, `X-Frame-Options`, HSTS saat HTTPS; CSP admin EmDash tidak ditimpa.
- [x] Inline script header dipindah ke modul + nonce; `script-src 'self' 'nonce-…'` tanpa `'unsafe-inline'`.
- [x] Verifikasi produksi: `/_emdash/admin` → 302 login; API tanpa auth → 401; POST tanpa `X-EmDash-Request` → 403 CSRF; dev-bypass → 403.
- [x] SEO route audit: status, title, description, canonical, robots, OG, JSON-LD, heading, alt, duplicate ID, link safety, sitemap, robots, redirect.
- [x] `scripts/site-audit.mjs` + `npm run audit:site`; hasil produksi PASS (5 URL sitemap, 13 link internal unik, 22 warning LiveSearch).
- [x] Responsive check Firefox headless 390/768/1280 pada beranda, katalog, produk, artikel, kategori/tag.
- [x] A11y: skip link, lang, satu h1, urutan heading, focus-visible, target 44px, reduced motion, alt, `rel="noopener"`.
- [x] Kontras token diuji otomatis (2 test); `--color-muted` digelapkan ke `#63696e` agar lulus 4.5:1 di `surface-muted`.
- [x] Performance review: halaman publik ~26 KB CSS + ~6 KB LiveSearch; aset `_astro` immutable; bundle admin >500 kB hanya admin.
- [x] Backup/restore diuji: `VACUUM INTO`, `integrity_check=ok`, server dijalankan dari salinan DB, halaman produk 200.
- [x] Dokumentasi baru: `docs/08-SECURITY.md`, `docs/09-TESTING.md`, `docs/10-DEPLOYMENT.md`, `docs/12-OPEN-DECISIONS.md`.
- [x] `scripts/launch-check.ts` + `npm run check:launch` (dan `:staging`) untuk env, kontak, DEMO, file sensitif, dokumen.
- [x] Override `zod@4.6.7`; `npm audit` → 0 vulnerability; build/test tetap lulus.
- [x] `data.db.bak-20261026` di-untrack dari Git dan pola `data.db.*` ditambahkan ke `.gitignore`.
- [x] Typecheck 52 file 0 error/0 warning/0 hint; `npm test` 33/33; build sukses; `npx emdash doctor` lulus.
- [ ] Hapus/ganti seluruh data DEMO dan aset `og-default-demo.png` sebelum publikasi.
- [ ] Isi domain final, `EMDASH_SITE_URL` HTTPS, dan kontak resmi; CTA saat ini nonaktif.
- [ ] Purge `data.db.bak-20261026` dari history Git + remote, lalu rotasi `EMDASH_ENCRYPTION_KEY` dan sesi admin.
- [ ] Verifikasi Search Console/Bing dengan kode nyata dan submit sitemap.
- [x] Siapkan target deployment pertama Vercel: adapter Vercel, Neon PostgreSQL, R2/S3, Redis session, env fail-fast, dan prosedur migrasi resmi EmDash.
- [ ] Buat akun/credential Neon, Cloudflare R2, Redis, dan project Vercel; jalankan deploy Preview serta uji persistence setelah redeploy.
- [x] Siapkan jalur deployment cPanel: entry `app.js` untuk Passenger, `cacheDir` persisten di `./.astro`, dan panduan di `docs/10-DEPLOYMENT.md` bagian 14.
- [x] Cek prasyarat cPanel: Node 24 + Setup Node.js App (Passenger) tersedia. Akun cPanel aktif adalah `securesy` (home `/home/securesy`, IP `36.50.77.147`); path akun lama `asatech1` tidak berlaku.
- [x] Aplikasi Node aktif di `/home/securesy/asatech-app` (Node 24, root `asatech-app`, startup `app.js`, URL `securesystem.id`), dependency terpasang, build ulang bersih sukses (`ROOT=200`, `ADMIN=302`), dan domain sudah dilayani Passenger (wizard setup EmDash tampil).
- [x] Wizard setup admin (passkey) selesai dengan admin `marketing.asatechid@gmail.com`; sebelumnya gagal `SEED_ERROR: Relation "products_brand" not found` dan diperbaiki lewat update `seed/seed.json` + build ulang (ADR-049).
- [x] Domain `securesystem.id` aktif: `clientHold` dicabut, A record `36.50.77.147`, NS `ns1/ns2.domainesia.net`, HTTPS aktif (2026-12-22).
- [x] Migrasi konten dari lokal lewat `emdash site export/import` selesai dan terverifikasi (31 entry, 24 media, 7 koleksi, 14 term; receipt `sha256:5d62dac4...`). Sebelumnya target ditolak `TRANSFER_TARGET_NOT_EMPTY`; solusi: kosongkan `_emdash_relations` dan `_emdash_redirects` seed setelah backup (Troubleshooting I).
- [ ] Restart aplikasi pasca-import, cek tampilan/hero, aktifkan Force HTTPS Redirect, lalu jalankan `npm run verify:deploy -- https://securesystem.id` sampai 13/13 PASS.
- [x] Panduan upload cPanel ditulis di `docs/13-CPANEL-UPLOAD.md`; jadikan acuan operasional deploy dan update (termasuk troubleshooting `SEED_ERROR` dan import).
- [ ] Putuskan backup/retensi Neon + R2 dan uji restore production.
- [ ] `npm run check:launch` harus PASS (saat ini sengaja FAIL karena blocker di atas).

### Verifikasi acceptance Phase 7
- **Security:** header publik terverifikasi (`CSP` + nonce, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`); HSTS muncul dengan `X-Forwarded-Proto: https`; CSP admin tetap memakai policy EmDash. `npm audit` 0 vulnerability setelah override zod.
- **SEO:** `npm run audit:site -- --base http://127.0.0.1:4328 --production` → PASS; canonical/robots/OG/JSON-LD konsisten, 404 noindex tanpa canonical, sitemap 5 URL cocok canonical, robots memblokir `/_emdash/`.
- **A11y/responsive:** screenshot 390/768/1280 tanpa overflow; satu h1 tanpa lompatan heading; tidak ada ID duplikat/gambar tanpa alt; kontras teks lulus AA. Warning tersisa: dua input LiveSearch baru mendapat label dari script klien.
- **Performance:** halaman publik hanya memuat CSS gabungan + LiveSearch; tidak ada JS admin di halaman publik; aset hashed immutable.
- **Backup/restore:** backup konsisten + integrity check + restore ke direktori terpisah berhasil (produk 200).
- **Docs/scripts:** empat dokumen Phase 7 dibuat; `check:launch` dan `audit:site` dapat dijalankan ulang.

### Blocker/limitasi Phase 7
- **Data produksi belum ada:** domain, kontak resmi, produk/harga/stok, brand, deployment target, kode Search Console. `check:launch` sengaja gagal (3 blocker saat dijalankan: `EMDASH_SITE_URL`, kontak, dan 73 marker DEMO).
- **Data DEMO masih ada** di `seed/seed.json` (73 marker) dan database; belum boleh publikasi.
- **Backup DB pernah terlacak** dan sudah ada di remote `main`. File di-untrack, tetapi history belum dipurge; rotasi kunci wajib bila repo dianggap bocor.
- CSP publik masih memakai `style-src 'unsafe-inline'` untuk scoped style Astro; `script-src` sudah nonce-based.
- LiveSearch EmDash tidak punya label server-side; label ditambahkan script klien. Tanpa JS, pencarian tidak berfungsi.
- Tidak ada uji screen reader formal, axe/Lighthouse CI, atau E2E browser.
- Bundle admin >500 kB tetap warning Vite; bukan halaman publik.
- Konfigurasi Vercel sudah tersedia dan build simulasi lulus, tetapi koneksi Neon/R2/Redis, migrasi, login admin, upload, dan persistence aktual belum dapat diuji tanpa credential.

## Phase 8 — Storefront homepage sesuai `docs/DESIGN.md`  🟡 BASELINE LAMA SELESAI — PERLU REALIGNMENT (2026-11-02)

`docs/DESIGN.md` telah berubah total pada 2026-11-02: referensi sekarang **Vins Teknik** dengan fokus katalog alat teknik, bukan mockup gadget "Technova". Dokumen tetap dipakai sebagai acuan pola dan inventaris komponen, **bukan** sumber brand, aset, data, atau bukti pixel-perfect. Implementasi Phase 8 selesai terhadap versi lama, tetapi perlu diaudit ulang terhadap blueprint baru. Lihat ADR-033 dan ADR-034.

### 8.0 Keputusan yang mengikat

- [x] Brand storefront: **ASATECHID**. Nama "Technova" dari versi lama dan "Vins Teknik" dari versi baru `docs/DESIGN.md` **tidak dipakai** sebagai brand UI, metadata, `package.json`, atau nama komponen.
- [x] Nama produk, harga, SKU, merek, kategori, kontak, payment/courier, dan angka promo dari semua versi DESIGN.md **tidak boleh masuk kode sebagai data ASATECHID**. Daftar pada dokumen referensi hanya bukti struktur sumber, bukan data seed.
- [x] Semua kartu memakai placeholder jujur: gambar `MediaPlaceholder` bertanda DEMO (rasio 4:3), harga `—` / "Harga belum tersedia", harga coret hanya bila nilainya valid.
- [x] Seed `seed/seed.json` **tidak ditambah** entri demo baru pada fase ini.
- [x] 4 quick category diturunkan dari taxonomy `product_category` (maks. 4 teratas); section disembunyikan bila kosong. Tidak ada label kurasi karangan.
- [x] Sumber konten promo banner: **belum ada**. `PromoBanner` dirender dengan label DEMO dan CTA nonaktif ("Lihat promo belum tersedia"). Model data promo (site setting vs collection) tetap open item.
- [x] Cart & wishlist: cart berupa tombol `disabled` berlabel "Keranjang belum tersedia"; ikon hati **tidak** dirender (tidak ada tombol palsu).
- [x] Font display tetap system stack; tidak ada font yang di-self-host (menghindari request jaringan tanpa aset resmi).

### 8.1 Token desain

- [x] `src/styles/tokens.css`: palet provisional dari **versi lama** DESIGN.md — `accent #2f5fd9`, `accent-hover #1f4bb8`, `accent-light #5b9bf0`, `highlight #f59a3b`, `bg #eef1fa`, `surface-muted #f4f6fd`, ink 3 level, border `#e5e8f0`, `--gradient-hero`, `--gradient-promo`, `--gradient-promo-soft`. Token ini perlu diganti/audit pada Phase 9 karena baseline baru memakai token semantik berbeda.
- [x] Token baru: `--radius-xl` (14px), `--shadow-card`, `--shadow-card-hover`, spacing section `clamp()`.
- [x] `src/lib/design/contrast.test.ts`: 18 pasangan teks/latar diuji ≥ 4.5:1 (termasuk `ink` di `highlight` dan `accent` di `surface`).
- [x] Tidak ada nilai warna duplikat di komponen baru; semua memakai token.

### 8.2 Primitif komponen

- [x] `Badge` varian `highlight` dan `soft`; `Button` memakai radius 8px; `.icon-btn` untuk panah/paginasi.
- [x] `SectionHead` dengan slot aksi (link "Lihat semua" + tab filter).
- [x] `FilterTabs` berbasis tautan `?kategori=` (crawlable, berfungsi tanpa JS).
- [x] `PromoBanner` + `QuickCategoryCard`.
- [x] `MediaPlaceholder` bertanda DEMO dengan rasio tetap 4:3 / 16:9 / 1:1.

### 8.3 Section beranda (urutan DESIGN.md §5)

- [x] Top bar (tagline situs + tautan Katalog/Artikel + status keranjang) dan header dengan search bawaan EmDash serta tombol cart nonaktif.
- [x] Hero carousel 3 slide (gradient + sparkle CSS): dot pagination, panah, auto-slide 5s, tombol **Jeda/Mainkan**, berhenti saat hover/fokus/tab tersembunyi, `prefers-reduced-motion`, slide pertama tetap tampil tanpa JS.
- [x] Quick category cards dari taxonomy (2–4 kartu sesuai data).
- [x] Featured Products + tab filter + slot banner promo.
- [x] Just Arrived ("Baru masuk", 3 produk terbaru) + slot banner promo.
- [x] Category banners 3 kolom dari kategori nyata (menampilkan jumlah produk).
- [x] Baris produk kedua diganti **"Lainnya dari katalog"** (rail scroll-snap) agar tidak menduplikasi produk yang sama persis seperti pada mockup.
- [x] Section "Artikel terbaru" dipertahankan sebagai bagian editorial-commerce.

### 8.4 Product card

- [x] Badge kategori/“Pilihan” + harga coret hanya bila `compare_at_price` ada dan lebih besar dari `price`.
- [x] Wishlist dihapus sesuai keputusan 8.0.
- [x] Hover lift `translateY(-2px)` dengan `prefers-reduced-motion`, fokus keyboard tetap terlihat.
- [ ] Field `compare_at_price` **belum ada** di schema `products`; kartu sudah mendukungnya, tetapi nilainya belum bisa diisi dari admin.

### 8.5 Kualitas

- [x] Responsif 390 / 768 / 1280 tanpa overflow horizontal (diverifikasi via CDP: `scrollWidth === innerWidth`).
- [x] A11y: satu `h1`, kontrol carousel berlabel, target sentuh tombol ikon 44px, kontras AA, reduced-motion, urutan heading h1→h2→h3.
- [x] Placeholder memakai `aspect-ratio` tetap sehingga tidak ada layout shift.

### 8.6 Verifikasi & dokumentasi

- [x] `npm run typecheck` → 60 file, 0 error / 0 warning / 0 hint.
- [x] `npm test` → 33/33 lulus.
- [x] `npm run build` sukses; `npm run audit:site -- --base http://127.0.0.1:4322 --production` → **PASS** (warning LiveSearch label tetap seperti Phase 7).
- [x] Grep `src/` bersih dari `Technova`, `MacBook`, `Samsung`, `AppIDe`, `Taka Altra`, `Neuled`, `YOS`, `Largo`, `Bobos`, `$1,150`, `$950`, `35%`.
- [x] Screenshot 390/768/1280 diperiksa (desktop, tablet, mobile) dan interaksi carousel diuji lewat CDP.
- [x] `docs/CHANGELOG.md` dan `docs/DECISIONS.md` diperbarui (ADR-034).

### Catatan/limitasi Phase 8

- DESIGN.md belum menjadi brand guideline resmi; token tetap provisional dan dapat diganti.
- Implementasi Phase 8 mengikuti versi DESIGN.md lama (gadget/Technova), termasuk palet biru, hero carousel, gradient, quick cards, dan slot promo. Blueprint baru memakai pola dense catalog Vins Teknik; kesesuaian visual lama tidak lagi dianggap acceptance final.
- Blueprint baru tidak memverifikasi hero, sticky behavior, sorting, login/register, checkout, atau breakpoint asli. Jangan mempertahankan atau menambah fitur tersebut dengan klaim berasal dari referensi.
- **Konten promo masih placeholder.** Belum ada model data promo; banner menampilkan label DEMO dan CTA nonaktif sampai sumber konten dipilih.
- **Jumlah produk/kategori masih data DEMO** (kategori `dvr`/`nvr`, 3 produk). Hitungan "0 produk" pada banner kategori berasal dari data taxonomy saat ini, bukan bug tampilan.
- Field `compare_at_price` belum ada di schema `products`; harga coret belum bisa diisi.
- Rating, jumlah terjual, stok numerik, minimum order, berat, promo, review, dan galeri belum tersedia dalam model data. Jangan tampilkan nilai karangan.
- Cart, checkout, dan pembayaran tetap di luar lingkup baseline storefront; full checkout berada pada Phase 11 dan tetap kondisional.
- Jika data produk belum ada, section menampilkan empty state, bukan kartu palsu.
- Astro meng-inline chunk script < 4 KB sehingga bertabrakan dengan CSP nonce; `vite.build.assetsInlineLimit` disetel 0 agar script diemisi sebagai modul eksternal (ADR-034).

## Phase 9 — Realignment storefront ke blueprint Vins Teknik  ⬜

Tujuan: selaraskan UI publik dengan `docs/DESIGN.md` versi 2026-11-02 tanpa menyalin brand/aset Vins Teknik dan tanpa mengaktifkan commerce palsu. Kerjakan P0 dahulu; P1/P2 hanya setelah data dan keputusan tersedia.

### 9.0 Audit dan keputusan sebelum kode

- [x] Audit awal komponen/route terhadap inventaris C01–C59: shell/search/footer, kategori, product grid/card, pagination, detail/specs, CTA inquiry, about, dan state dasar tersedia; filter katalog lengkap, brand directory, promo, galeri, share/review, tracking, cart/checkout, app, dan address belum ada atau tidak relevan untuk MVP.
- [x] Petakan route blueprint Indonesia ke route aktual tanpa mengubah canonical: `/products`, `/products/category/*`, dan LiveSearch dipertahankan.
- [x] Strategi URL: pertahankan route Inggris; tidak membuat alias yang menduplikasi halaman.
- [x] Hero carousel dan dua banner DEMO lama dihapus dari homepage.
- [x] Taxonomy kategori dipertahankan untuk P0; collection baru ditunda sampai kategori membutuhkan body/gambar/SEO mandiri.
- [x] Collection merek dipakai untuk tile logo; filter merek tersedia lewat route `/products/brand/{id}` dan sisi balik relasi produk.
- [x] Keputusan realignment dicatat di ADR-035.

### 9.1 P0 — Design system dan shell katalog

- [x] Ganti token lama berbasis mockup Technova dengan token semantik blueprint baru: primary/hover, page/surface/subtle, text primary/secondary/muted, border, success/warning/danger/focus. Semua tetap provisional.
- [x] Sesuaikan container ke `1280px`, gutter 16px mobile/24px desktop, radius 6/10/16px, grid gap 12–20px, dan tipografi katalog; pasangan kontras lulus unit test.
- [x] Font tetap system stack; tidak ada request font jaringan.
- [x] Header catalog-first: brand, search dominan, tautan katalog, nav desktop, menu mobile. Cart/wishlist/account lama tidak dirender.
- [x] Footer memakai struktur katalog/perusahaan/kontak; payment, courier, app badge, sosial, alamat, dan kontak tidak dirender sebelum data resmi tersedia.
- [x] Skip link, focus ring, target sentuh ≥44px, reduced motion, dan CSP dipertahankan.

### 9.2 P0 — Komponen katalog reusable

- [x] Tambah `BrandTile` memakai data CMS/logo; homepage menyembunyikan section bila collection kosong dan tile menaut ke katalog merek.
- [x] `CategoryTile` reusable memakai tinggi konsisten dan count nyata; fitur image/ikon kategori beserta collection `product_category_profiles` dihapus atas permintaan pemilik (2026-11-25).
- [x] `SectionHead` reusable tetap dipakai untuk heading + aksi.
- [x] Selaraskan `ProductCard`: gambar 1:1 `object-contain`, nama 2 baris, harga tabular, fallback gambar, dan availability state. Harga pembanding, rating, jumlah terjual, dan stok numerik tidak dirender karena belum ada di schema.
- [x] `ProductGrid`, empty state, breadcrumb, dan pagination cursor dasar tetap dipakai; grid menjadi 2/3/4/5 kolom responsif.
- [ ] Tambah loading/skeleton dan image-error state tanpa layout shift.
- [x] Kontrak TypeScript diadaptasikan ke entry EmDash aktual; field opsional baru tidak ditampilkan tanpa data.

### 9.3 P0 — Homepage dan discovery

- [x] Homepage data-driven disusun: intro katalog → merek → kategori pilihan → produk terbaru → rekomendasi → semua produk → artikel. Promo disembunyikan karena model/data belum ada.
- [x] Flash Sale tidak dibuat karena timestamp dan stok nyata belum tersedia.
- [x] Lengkapi layout listing dengan sidebar filter kategori desktop, disclosure filter mobile, active chip, reset, toolbar hasil, dan pagination cursor. Drawer modal/focus trap serta page-size tidak ditambah karena navigasi kategori sudah server-rendered tanpa JavaScript.
- [x] Filter kategori memakai route canonical `/products/category/{slug}` dan reset ke `/products`; filter merek/harga ditunda sampai query relasi dan data harga produksi tersedia.
- [x] Search global tetap memakai LiveSearch EmDash dengan loading/no-results; route hasil pencarian penuh masih open item.
- [ ] Pastikan filter mendatang mengembalikan fokus ke heading hasil; pagination sekarang memakai tautan keyboard-native.

### 9.4 P0 — Halaman kategori, merek, pencarian, produk

- [ ] Buat directory kategori dan listing kategori sesuai strategi URL/canonical terpilih.
- [x] Buat landing katalog per merek di `/products/brand/{id}`; collection tetap non-routable dan produk dibaca melalui sisi balik relasi `products_brand`.
- [ ] Buat halaman hasil pencarian katalog crawl-safe; query tidak otomatis menjadi landing page indexable.
- [x] Detail produk dasar tetap responsif: gambar `object-contain`, ringkasan, metadata/specs, deskripsi, availability, CTA inquiry, dan produk terkait. Galeri multi-gambar belum tersedia.
- [ ] Galeri memakai data media nyata, counter, thumbnail, keyboard, dan swipe progresif; jika hanya satu gambar, jangan tampilkan kontrol palsu.
- [x] Cart/checkout internal tidak dibuat; detail produk memakai CTA WhatsApp kontekstual dengan quantity untuk menghitung subtotal/total sebelum membuka WhatsApp, serta button Shopee/Tokopedia opsional dari URL per produk yang tervalidasi (2026-11-25).
- [ ] Product/Offer/AggregateRating JSON-LD hanya ditambahkan ketika data valid lengkap tersedia.

### 9.5 P1 — Fitur setelah model/data tersedia

- [ ] Model promo CMS + halaman promo: jenis, syarat minimum, periode/zona waktu, kode opsional, hadiah, eligible products, state expired.
- [ ] Share produk memakai native share dengan fallback salin tautan; jangan render tombol tanpa aksi.
- [ ] Wishlist hanya setelah ada penyimpanan user/session.
- [ ] Expandable description, review summary/list/empty state hanya setelah kebutuhan dan sumber data disetujui.
- [ ] Halaman Tentang/Pengiriman/Pengembalian/Privasi/Ketentuan memakai konten bisnis yang diberikan; `/contact` dasar sudah memakai email + WhatsApp resmi dari environment (2026-11-24).
- [ ] Pelacakan resi hanya setelah provider/API nyata tersedia; jangan mengaku status pengiriman dari mock.
- [ ] Logo pembayaran dan kurir hanya untuk layanan yang benar-benar didukung.

### 9.6 P2 — Opsional/kondisional

- [ ] App download popover + QR/store badge hanya jika aplikasi resmi tersedia.
- [ ] Chat provider integration hanya setelah channel resmi dipilih.
- [ ] Address dialog hanya bersama akun/checkout dan penyimpanan aman.
- [ ] Sorting, autosuggest, sticky purchase card, dan flash-sale urgency diperlakukan sebagai fitur baru, bukan hasil audit terverifikasi.

### 9.7 Verifikasi dan dokumentasi

- [ ] Uji viewport 375/390, 768, 1024, 1280, dan 1440; tidak ada overflow horizontal.
- [ ] Uji keyboard untuk header, search, filter/drawer, gallery, pagination, dialog; lakukan uji screen reader/axe bila tooling tersedia.
- [x] `npm run typecheck` lulus (58 file, 0 error/warning/hint), `npm test` 35/35 lulus, dan `npm run build` sukses.
- [x] `npm run audit:site -- --base http://localhost:4323 --production` PASS (7 URL sitemap, 20 link internal, 16 warning label LiveSearch yang sudah dikenal). Route dinamis kini ditemukan dari sitemap, bukan slug seed atau markup homepage.
- [ ] `npm run check:launch:staging` sudah dijalankan dan sengaja gagal pada `EMDASH_ENCRYPTION_KEY` + `EMDASH_SITE_URL`; 4 warning data/operasional tetap ada.
- [ ] Uji performa gambar (`width`/`height`, `srcset`, lazy loading, LCP) dan pastikan interaksi tidak menambah bundle besar tanpa alasan.
- [ ] Audit metadata/canonical/sitemap/robots/JSON-LD setelah perubahan route.
- [ ] Perbarui `docs/TODO.md`, `docs/CHANGELOG.md`, `docs/DECISIONS.md`, dan `docs/12-OPEN-DECISIONS.md` untuk keputusan nyata.

## Phase 10 — Implementasi `docs/DESIGN.md` v1.0  ⬜

Tujuan: menerapkan spesifikasi visual ASATECHID pada `docs/DESIGN.md` v1.0 secara bertahap, tanpa menyalin aset/data Vins Teknik dan tanpa membuat fitur commerce palsu. Phase ini menyempurnakan baseline Phase 9; route canonical Inggris dan inquiry-first MVP tetap dipertahankan.

### Urutan pengerjaan

1. Kerjakan 10.0–10.4 sebagai baseline P0.
2. Selesaikan verifikasi 10.8 sebelum memulai fitur P1.
3. Kerjakan 10.5–10.6 hanya setelah model dan data terkait tersedia.
4. Jangan mulai checkout sampai seluruh keputusan pada 10.7 terpenuhi.

### 10.0 — Audit baseline dan persiapan

- [x] Bandingkan `src/styles/tokens.css` dengan token provisional pada `docs/DESIGN.md`; implementasi sudah memakai padanan semantik lama (`accent/bg/ink`) dan sengaja belum di-rename agar perubahan komponen tetap kecil.
- [x] Audit komponen publik aktual terhadap daftar P0 pada DESIGN §13: seluruh komponen inti tersedia; gap utama skeleton, image-error state, filter/drawer, hasil pencarian penuh, dan galeri multi-gambar.
- [x] Audit aksi shell yang terlihat; placeholder Kontak & layanan tanpa data resmi dihapus dari footer. Cart/wishlist/login tidak dirender.
- [ ] Simpan screenshot baseline beranda, katalog, kategori, detail produk, dan artikel pada 390/768/1280px.
- [x] Pastikan perubahan pengguna yang sudah ada tidak ditimpa selama realignment; perubahan dibatasi pada file slice ini dan dokumentasi.

**Acceptance:** gap implementation terdokumentasi; tidak ada perubahan visual besar sebelum baseline dan scope slice pertama jelas.

### 10.1 — Design tokens dan primitif P0

- [x] Selaraskan warna semantik: brand, page, surface, text, border, success, warning, danger, info, dan focus; token `--color-info` ditambahkan. Surface, radius, shadow, dan rhythm kemudian dilunakkan agar UI tidak terasa kaku.
- [x] Selaraskan typography scale untuk display, H1–H3, body, metadata, product title, dan price pada baseline katalog yang sudah ada.
- [x] Selaraskan spacing 4/8/12/16/24/32/48/64, container 1280px, gutter 16/24px, radius 6/10/16px, serta shadow ringan pada baseline yang sudah ada.
- [x] Pastikan komponen slice ini tidak menambah warna mentah di luar token.
- [x] Audit `Button`, `Badge`, `Card`, `Breadcrumbs`, field, link, icon button, dan `EmptyState`; state dasar sudah tersedia, audit browser rinci tetap di 10.8.
- [x] Tambah `ProductCardSkeleton` dengan rasio 1:1, grid responsif, dan reduced motion.
- [x] Perbarui unit test kontras dengan pasangan `info`/surface; seluruh pasangan lulus WCAG AA ≥4.5:1.

**Acceptance:** token menjadi sumber tunggal visual; primitif konsisten; test kontras lulus; tidak ada regresi focus ring atau target sentuh 44px.

### 10.2 — App shell katalog P0

- [x] Selaraskan header desktop: logo, search dominan selebar ruang tersedia, katalog, dan menu CMS yang hanya menunjuk route tersedia.
- [x] Selaraskan header mobile: logo + trigger menu pada baris pertama, search tetap terlihat pada baris kedua.
- [x] Menu memakai `<details>` keyboard-native, ditutup dengan Escape, dan fokus kembali ke trigger.
- [x] LiveSearch memiliki state loading dan tanpa hasil bawaan; audit browser error/hasil tetap di 10.8.
- [x] Input search masih diberi label lewat progressive enhancement karena komponen EmDash 1.3 tidak menyediakan prop label server-side; limitasi terdokumentasi di Phase 7.
- [x] Footer memakai pola storefront responsif: identitas, ASATECH, Bantuan dan Dukungan, Katalog, metode pembayaran, dan pengiriman; kontak serta sosial disembunyikan sampai data resmi tersedia.
- [x] Aset `public/LOGO ASATECH.png` dipakai sebagai logo responsif di header dan footer.
- [x] Skip link, landmark semantik, CSP, dan reduced motion dipertahankan; no-overflow menunggu audit browser 10.8.

**Acceptance:** shell berfungsi tanpa cart/wishlist/login palsu; seluruh navigasi keyboard-native; search tetap mudah ditemukan pada mobile dan desktop.

### 10.3 — Homepage product-first P0

- [ ] Buat intro katalog ringkas: satu H1, paragraf singkat, dan CTA `/products`; jangan memakai hero promosi besar.
- [x] Render merek hanya bila collection berisi data; tile menjadi tautan ke katalog produk terfilter berdasarkan relasi merek.
- [x] Tile merek hanya menampilkan logo; nama tetap tersedia sebagai label aksesibel dan inisial dipakai bila logo belum tersedia.
- [x] Selaraskan grid kategori responsif; nama kategori panjang membungkus penuh agar tidak terpotong.
- [ ] Render produk terbaru dari data publish nyata.
- [ ] Render rekomendasi hanya dari kurasi `featured`; sembunyikan bila kosong.
- [ ] Render sampel semua produk dengan CTA “Lihat semua produk”, bukan seluruh katalog besar.
- [ ] Pertahankan artikel edukasi setelah section katalog.
- [ ] Pastikan section promo/flash sale tidak dirender sebelum model, periode, dan data nyata tersedia.
- [x] Tampilkan 6 paket pemasangan CCTV dari brosur pemilik; kamera satuan dan paket solar panel tidak dimasukkan. Harga/cakupan mengikuti brosur dan CTA tetap nonaktif sampai kanal kontak dikonfigurasi; migrasikan ke CMS sebelum produksi.
- [x] Sediakan media 4:3 dan placeholder foto aksesibel pada setiap kartu paket; ganti dengan foto produk aktual saat aset tersedia.
- [ ] Pastikan entry tidak terduplikasi antar-section bila kandidat terbatas.

**Acceptance:** homepage mengikuti urutan DESIGN §8, tetap informatif saat data parsial/kosong, dan tidak memuat banner/promo DEMO.

### 10.4 — Product card, grid, dan state P0

- [x] `ProductCard` memakai gambar 1:1, `object-fit: contain`, kategori opsional, nama dua baris, harga/status, dan metadata kondisional; merek menunggu hidrasi relasi listing.
- [x] Harga pembanding/diskon tidak dirender karena field belum tersedia; aturan valid tetap wajib saat schema ditambah.
- [x] Rating, review, jumlah terjual, stok numerik, dan badge promo tidak dirender tanpa field/sumber nyata.
- [x] Tambahkan loading skeleton tanpa layout shift melalui `ProductCardSkeleton.astro`.
- [x] Tambahkan fallback visual di belakang media; bila gambar gagal, fallback terlihat tanpa handler inline atau loop error.
- [x] State tanpa harga, pre-order, tersedia, dan tidak tersedia sudah ditangani; ketersediaan kosong sengaja tidak diklaim pada kartu.
- [x] Media dan judul memakai link terpisah tanpa nested interactive control.
- [x] Grid 2/3/4/5 kolom tersedia pada mobile/tablet/desktop/wide.
- [ ] Uji browser untuk judul panjang, kategori panjang, gambar portrait/landscape, URL gambar rusak, dan data kosong.

**Acceptance:** semua kartu stabil tingginya, tidak mengarang data, dapat dipakai keyboard, dan tidak menimbulkan CLS berarti.

### 10.5 — Catalog listing dan discovery P1

- [x] Buat reusable `CatalogLayout`, toolbar hasil, active filter chips, reset, dan empty state.
- [x] Buat filter kategori desktop dalam sidebar sticky.
- [x] Buat filter mobile sebagai disclosure keyboard-native tanpa JavaScript; drawer modal/focus trap ditunda karena pola link kategori tidak memerlukannya.
- [x] Tampilkan grid merek pada bagian atas `/products`; tile membuka route produk berdasarkan relasi merek yang telah diverifikasi.
- [ ] Tambah rentang harga hanya setelah data harga produksi tersedia; validasi min/max di server.
- [x] Filter kategori memperbarui route canonical dan reset pagination ke halaman pertama.
- [ ] Pastikan kombinasi filter biasa `noindex`/canonical sesuai strategi SEO; jangan membentuk landing page massal.
- [ ] Setelah perubahan filter dinamis, fokus kembali ke heading hasil dan umumkan jumlah lewat `aria-live="polite"`.
- [ ] Evaluasi page-size; jangan tambahkan bila pagination cursor EmDash tidak mendukungnya secara benar.
- [ ] Sorting hanya ditambahkan bila kontrak backend tersedia; opsi wajib menghasilkan urutan deterministik.
- [ ] Buat directory kategori jika taxonomy dapat dienumerasi stabil dan metadata route jelas.
- [x] Buat halaman hasil pencarian penuh yang crawl-safe; query tidak indexable secara default (2026-12-30: `/search` memakai `noindex, nofollow` tanpa canonical, robots `Disallow: /search`, dan ikut diaudit oleh `audit:site`).

**Acceptance:** filter berfungsi server-side/progressive enhancement, URL dapat dibagikan, pagination tetap keyboard-native, dan SEO filter tidak menghasilkan duplikasi massal.

### 10.6 — Product detail P1

- [x] Selaraskan layout desktop 45/55 dan urutan mobile sesuai DESIGN §11.
- [x] Pertahankan breadcrumb, satu H1, ringkasan, harga/ketersediaan jujur, CTA inquiry, spesifikasi, deskripsi, dan produk terkait.
- [x] Field spesifikasi kosong tidak dirender; data CMS disanitasi dan mudah dipindai.
- [ ] Jika hanya satu gambar, jangan render thumbnail/counter/navigation palsu.
- [ ] Setelah model galeri tersedia, buat thumbnail, counter, keyboard navigation, swipe progresif, serta active state.
- [ ] Tetapkan dimensi/aspect ratio semua media untuk mencegah CLS.
- [x] Audit CTA produk: WhatsApp memuat judul + URL produk, kanal invalid tersembunyi, dan tidak ada sukses transaksi palsu; email hanya tampil di footer/kontak, bukan CTA produk (2026-11-24).
- [ ] Tambah native share + fallback copy URL hanya bila keduanya berfungsi dan memberi feedback aksesibel.
- [ ] Product/Offer JSON-LD hanya ditambahkan setelah price, currency, availability, dan field wajib valid.
- [x] Quantity produk satuan memakai selector pill reusable dan hanya menghitung pesan WhatsApp di browser; maksimum mengikuti field CMS `stock` bila diisi. Cart, buy-now, pembayaran, dan transaksi internal tetap tidak dirender (2026-11-25).
- [x] Semua produk dan paket memiliki CTA WhatsApp terpisah untuk bertanya dan checkout. Checkout produk mengikuti selector; paket memakai quantity 1. Keduanya tetap berupa pesan eksternal tanpa cart/order/pembayaran internal (2026-11-25).
- [x] Kartu produk, artikel, paket, merek, dan kategori memakai reveal GSAP ScrollTrigger + hover Motion; Lenis menangani smooth scroll. Semua dinonaktifkan oleh `prefers-reduced-motion` (2026-11-30).
- [x] Paket CCTV dipindahkan dari data statis ke collection EmDash `cctv_packages`; foto dapat diunggah melalui Media Library, tiga foto tersedia sudah dimigrasikan, dan paket tanpa foto memakai placeholder (2026-11-25).

**Acceptance:** detail produk lengkap untuk inquiry MVP, satu gambar tidak punya kontrol palsu, dan structured data mencerminkan data aktual.

### 10.7 — Fitur kondisional dan data produksi

- [ ] Brand guideline resmi diterima; ganti token/logo/font dan audit ulang kontras.
- [ ] Produk, SKU, harga, stok, kategori, merek, dan foto resmi diimpor melalui alur CMS yang disetujui.
- [ ] Model promo disetujui sebelum membuat promo homepage/detail.
- [ ] Rating/review/jumlah terjual memiliki sumber, definisi, moderation, dan schema sebelum ditampilkan.
- [x] `BrandTile` menjadi tautan ke katalog terfilter merek setelah route `/products/brand/{id}` dan relasi balik disetujui.
- [ ] Kontak, alamat, sosial, pembayaran, kurir, serta kebijakan hanya ditampilkan setelah data resmi tersedia.
- [ ] Tracking hanya dibuat setelah provider/API nyata tersedia.
- [ ] Wishlist hanya dibuat setelah ada akun/session dan penyimpanan nyata.
- [ ] App download/QR hanya dibuat bila aplikasi resmi tersedia.
- [ ] Chat hanya dibuat setelah provider dan kanal resmi dipilih.
- [ ] Cart/checkout baru dimulai setelah payment, shipping, tax, return, order state, webhook, dan persistence disetujui.

**Acceptance:** tidak ada fitur kondisional aktif dengan mock yang tampak produksi.

### 10.8 — Quality gate per vertical slice

- [x] Jalankan `npm run typecheck` — lulus setelah slice P0 aman (2026-11-24).
- [x] Jalankan `npm test` — 39/39 lulus setelah validator marketplace, template pemesanan WhatsApp, dan perhitungan quantity/subtotal ditambahkan (2026-11-25).
- [x] Jalankan `npm run build` — sukses; diverifikasi ulang setelah quantity dan sapaan WIB ditambahkan pada 2026-11-25, warning chunk admin >500 kB tetap ada.
- [x] Jalankan `npm run audit:site -- --base <origin> --production` pada server build — PASS di `http://localhost:4338` setelah quantity ditambahkan (2026-11-25; 16 warning label LiveSearch tetap dikenal).
- [x] Jalankan `npm run check:launch:staging`; kontak + encryption key PASS, blocker tersisa `EMDASH_SITE_URL` dan `data.db` tracked; 73 marker DEMO, OG DEMO, dan history DB tetap warning (2026-11-24).
- [x] Uji viewport 375, 390, 768, 1024, 1280, dan 1440px dengan Chrome headless/CDP; screenshot 390/768/1024/1440 diperiksa (2026-11-24).
- [x] Verifikasi `document.documentElement.scrollWidth === window.innerWidth` pada `/`, `/products`, `/posts`, dan `/about` di enam lebar; semua PASS (2026-11-24).
- [x] Uji keyboard baseline untuk skip link, header/search, menu, filter native, pagination/link, dan CTA; Escape menutup menu mobile serta mengembalikan fokus. Galeri/dialog tidak dirender karena belum ada fiturnya (2026-11-24).
- [x] Uji axe/screen reader dicatat belum tersedia; tidak menambah dependency audit. Simulasi CDP bukan pengganti uji assistive technology formal (2026-11-24).
- [x] Audit gambar: seluruh route tidak punya gambar tanpa `alt`; media statis punya dimensi, media EmDash punya rasio CSS stabil tetapi sebagian `<img>` tidak membawa atribut width/height. `srcset`/lazy/LCP perlu trace performa lanjutan (2026-11-24).
- [x] Audit metadata, canonical, robots, sitemap, JSON-LD, dan 404 melalui `audit:site` PASS. Draft/preview mengandalkan verifikasi Phase 3–5 dan belum diulang pada P1 ini (2026-11-24).
- [x] Perbarui `docs/TODO.md`, `docs/CHANGELOG.md`, dan `docs/09-TESTING.md`; tidak ada keputusan arsitektur baru untuk ADR/OPEN-DECISIONS (2026-11-24).

**Acceptance:** command wajib lulus atau kegagalan terdokumentasi; screenshot dan audit keyboard tersedia; tidak ada data DEMO baru yang tampak produksi.

## Phase 11 — Full checkout (conditional)  ⬜

Mulai hanya setelah seluruh dependency transaksi pada Phase 10.7 disetujui. Cakupan mengikuti roadmap checkout: persistence/migration, cart, checkout, order management, payment adapter, verified webhook, shipping, notification, idempotency, race-condition, failure, refund, dan sandbox test.

## Blocker data yang belum tersedia (jangan dikarang)

- Nama produk, SKU, harga, stok, kategori final, merek.
- Domain produksi dan alamat kontak; nomor WhatsApp serta email inquiry sudah diterima dan disimpan hanya di environment.
- Brand guideline (warna/font/logo resmi). Nilai pada `docs/DESIGN.md` masih provisional.
- Konten promo (judul, gambar, angka diskon, syarat minimum, periode, produk eligible) untuk banner/halaman promo.
- Aset merek berizin, rating/review, jumlah terjual, stok numerik, berat, minimum order, dan galeri produk.
- Provider pembayaran, ongkir, pajak, kebijakan retur.
- Provider pelacakan resi, chat, aplikasi resmi, serta layanan pembayaran/kurir yang didukung.
- Target deployment final (Node vs Cloudflare).
