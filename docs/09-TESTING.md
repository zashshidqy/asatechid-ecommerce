# Strategi Pengujian

Status: 2026-12-30. Backend custom Astro SSR + Drizzle/PostgreSQL; EmDash sudah dihapus.

Tujuan: memberi satu sumber perintah dan cakupan pengujian yang benar-benar dijalankan, serta mencatat apa yang **belum** diverifikasi.

## 1. Perintah utama

```bash
npm run typecheck   # astro check (TypeScript strict)
npm test            # node:test untuk src/lib/**/*.test.ts
npm run build       # build produksi (@astrojs/node standalone)
npm run audit:site -- --base http://127.0.0.1:4399 --production
npm run verify:deploy -- https://securesystem.id
npm run check:launch
```

Untuk staging (DEMO masih ada, env belum lengkap):

```bash
npm run check:launch:staging
```

`audit:site` memerlukan server yang sedang berjalan. `check:launch` membaca `.env` dan `process.env`; mode produksi sengaja gagal bila env inti belum lengkap.

## 2. Lapisan pengujian

| Lapisan | Cakupan | Tidak mencakup |
|---|---|---|
| `astro check` | Tipe Astro/TS, import, props komponen, env schema | Perilaku runtime, tampilan |
| Unit test (`node:test`) | Logika murni: validasi, API handler dengan stub, repository mapping, auth/session helper, media, SEO, pagination, kontak, kontras | Database PostgreSQL nyata, browser, jaringan |
| Build | Bundling Astro, route server, aset, tidak ada dependency EmDash | Login nyata, data production |
| `audit:site` | Status, title/description/canonical/robots, OG, JSON-LD, heading, alt, ID, link, label, header keamanan, sitemap, robots, guard admin/API | Visual, keyboard, screen reader, Core Web Vitals lapangan |
| `verify:deploy` | DNS, HTTPS, header, `/api/health`, `/admin`, `/admin/login`, `/api/admin/products` | Isi database, CRUD nyata |
| `check:launch` | Env wajib, placeholder, DEMO, higiene file sensitif Git, dokumen wajib | Isi database live, restore backup |
| Pemeriksaan manual | Login admin, CRUD konten/media, upload, inquiry, screenshot responsif | Uji screen reader formal |

## 3. Unit test saat ini

`npm test` menjalankan **236 test** (`src/lib/**/*.test.ts`) dengan `node --experimental-strip-types --test`; status terakhir **236/236 lulus**. Cakupan utama:

- API validasi/serialisasi admin (produk, artikel, halaman, kategori/tag, brand, media, redirect, inquiry, settings) termasuk penolakan ID tidak valid dan header `nosniff`.
- Identifier (`isUuid`/`isStrictUuid`), pagination (`normalizePagination`, batas offset), client IP (`resolveClientIp`, `TRUST_PROXY`, spoofed `X-Forwarded-For` kiri diabaikan dan header diabaikan saat `TRUST_PROXY=false`), origin/CSRF, rate limit.
- Auth/session helper (hash token HMAC, cookie options, guard role), validasi media dan nama file extensionless.
- Mapping kartu publik, Portable Text, normalisasi item CCTV, site settings, halaman publik.
- SEO: sitemap/robots builder, structured data/JSON-LD aman, SEO review audit.
- Kontak/inquiry (nomor WhatsApp/email, validasi form), tautan marketplace, kontras token desain.

Test kontras membaca `src/styles/tokens.css`, jadi perubahan token yang menurunkan kontras akan menggagalkan test.

## 4. Audit situs (`scripts/site-audit.mjs`)

Perintah:

```bash
npm run audit:site -- --base http://127.0.0.1:4399 --production
```

Yang diperiksa:

- Status route inti: `/`, `/products`, `/posts`, `/contact`, `/search`, detail produk/artikel, kategori/tag, kategori/brand produk, 404, dan 500.
- Tepat satu `<title>`, meta description, dan canonical pada halaman indexable; canonical sama dengan origin+path.
- `noindex, nofollow` dan tanpa canonical pada 404/500; `/search` memakai `noindex, nofollow` tanpa canonical.
- `og:type`, `og:url` konsisten dengan canonical, `lang="id"`.
- Satu `<h1>`, tanpa lompatan level heading.
- Semua `<img>` punya `alt`; tidak ada ID duplikat.
- Link punya nama aksesibel; `target="_blank"` memakai `rel="noopener"`; link internal unik dicek statusnya.
- Input/button punya label/nama aksesibel.
- JSON-LD valid.
- Header `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`.
- Sitemap: setiap URL mengembalikan 200 dan canonical-nya cocok.
- `robots.txt` memuat `Disallow: /admin`, `Disallow: /api/`, `Disallow: /_emdash/`, `Disallow: /search`, dan `Sitemap:`.
- Mode `--production`: API admin tanpa auth 401, halaman admin redirect ke login, dan `/_emdash/*` tidak tersedia.

Audit dijalankan pada build produksi lokal dengan server tanpa database (empty state aman) dan pada production setelah deploy; kegagalan karena data production tidak lengkap harus dicatat terpisah, bukan dianggap lulus.

Catatan audit 2026-12-30: `npm run audit:site -- --base=http://localhost:4402 --production` PASS pada server build tanpa DB (sitemap 4 URL, robots, internal links, page checks; smoke test route publik, 404/500, `/_emdash/*` 404, guard admin, CSP/HSTS, CSRF, dan rate limit juga lulus), `npm run db:check` ok, `npm run typecheck`/`npm test`/`npm run build` lulus. `npm run db:migrate` belum terverifikasi karena `DATABASE_URL` tidak tersedia; tidak ada PostgreSQL lokal yang listening di port 5432 dan Docker daemon tidak berjalan. Jangan menyatakan migrasi/integrasi DB lulus sampai dijalankan terhadap PostgreSQL nyata.

## 5. Pemeriksaan visual/responsif

Audit P1 2026-11-24 memakai Chrome headless + CDP tanpa dependency baru pada lebar 375, 390, 768, 1024, 1280, dan 1440px. Route `/`, `/products`, `/posts`, dan `/about` menghasilkan `document.documentElement.scrollWidth === window.innerWidth`; tidak ada overflow, ID duplikat, gambar tanpa `alt`, atau jumlah H1 yang salah. Screenshot tambahan diperiksa untuk beranda 390px, katalog 768px, detail produk 1440px, dan detail artikel 1024px.

Audit sebelumnya memakai Firefox headless pada 390/768/1280px untuk beranda, katalog, detail produk, artikel, kategori/tag, dan footer. Kedua audit bukan pengganti uji perangkat nyata.

## 6. Aksesibilitas

Sudah diperiksa:

- Skip link ke `#main`, `lang="id"`, satu `h1`, urutan heading tanpa lompatan.
- Fokus keyboard memakai `:focus-visible` outline 3px; target kontrol utama minimal 2.75rem (44px). P1 memperbesar skip link, breadcrumb, filter katalog, aksi section, taxonomy, tautan kartu produk/artikel, dan navigasi footer.
- Menu mobile ditutup dengan Escape dan fokus kembali ke trigger pada audit CDP.
- `prefers-reduced-motion: reduce` mematikan smooth scroll/transisi.
- Kontras token teks diuji otomatis; `--color-muted` digelapkan agar lulus 4.5:1 di atas `--color-surface-muted`.
- Semua gambar pada route audit punya `alt`; gambar paket statis punya dimensi intrinsik, media custom memakai rasio CSS tetap.
- `target="_blank"` memakai `rel="noopener noreferrer"`.
- Form pencarian memakai `<label class="sr-only">` server-rendered.

Keterbatasan:

- Belum ada uji screen reader formal (NVDA/JAWS/VoiceOver) atau axe.
- Simulasi Tab CDP bukan pengganti uji keyboard manual pada browser/perangkat nyata.
- `style-src 'unsafe-inline'` masih diperlukan untuk scoped style Astro.
- Tidak ada automated axe/Lighthouse di CI.
- Audit 2026-12-30 **tidak menjalankan axe, Lighthouse, atau pengukuran Core Web Vitals**; klaim aksesibilitas/performa hanya berasal dari audit headless dan `audit:site` yang tercatat di atas.

## 7. Performa & media

- Route publik dirender server-side; CSS/JS Astro dimuat per halaman.
- Aset `/_astro/*` memakai `Cache-Control: public, max-age=31536000, immutable`.
- Media disajikan dari `MEDIA_STORAGE_DIR` lewat `/media/<base>~<ext>` dengan cache panjang dan `nosniff`.
- Belum ada data Core Web Vitals lapangan atau pengukuran TTFB di production; ukur setelah traffic tersedia.
- Audit 2026-12-30 tidak menghasilkan skor Lighthouse/CWV; jangan mengutip angka performa yang belum diukur.

## 8. Uji produksi minimum sebelum/setelah rilis

1. `npm run typecheck` -> 0 error.
2. `npm test` -> semua lulus.
3. `npm run build` -> sukses.
4. Jalankan `node ./dist/server/entry.mjs` dengan env produksi atau deploy ke cPanel lalu restart Passenger.
5. `npm run verify:deploy -- https://securesystem.id` -> PASS.
6. `npm run audit:site -- --base https://securesystem.id --production` -> PASS.
7. `npm run check:launch` -> PASS (bukan staging).
8. Login admin nyata di `/admin/login`.
9. Uji CRUD: produk, artikel, halaman, kategori/tag, brand, hero, CCTV, settings, redirect.
10. Uji Media: daftar media import, upload file baru, salin URL `/media/<base>~<ext>`, pastikan 200, hapus file uji.
11. Uji inquiry: kirim form, lihat di `/admin/inquiries`, ubah status.
12. Cek `/robots.txt` dan `/sitemap.xml` custom (bukan EmDash), 404/500, redirect.
13. Backup PostgreSQL (`pg_dump -Fc`) + `media-library/`; uji restore di lingkungan terpisah.

## 9. Keterbatasan saat ini

- Tidak ada PostgreSQL lokal (Docker daemon tidak berjalan) sehingga integration/E2E terhadap database nyata belum dijalankan otomatis; verifikasi data production dilakukan manual/lewat HTTP dan query satu baris oleh pemilik server.
- Unit test API admin memakai stub/handler murni, bukan database.
- Belum ada CI pipeline; semua perintah dijalankan manual.

## 10. Menambah test

- Logika murni -> `src/lib/<area>/*.test.ts` memakai `node:test` dan `node:assert/strict`.
- Jangan mengimpor `astro:env` atau modul browser di unit test; inject nilai lewat parameter.
- Perubahan route/SEO/header -> tambahkan route ke `scripts/site-audit.mjs` dan `scripts/verify-deploy.mjs` bila relevan.
- Perubahan token warna -> perbarui `TEXT_PAIRS` di test kontras.
