# ASATECHID Commerce

Website kedua ASATECHID: storefront/katalog produk dan pusat konten edukasi.

Dibangun dengan **Astro 7 SSR + TypeScript + Drizzle ORM + PostgreSQL** dan admin custom di `/admin`. EmDash sudah dihapus dari runtime; data historisnya tetap disimpan terpisah sebagai sumber/backup/import.

> **Status: 2026-12-29.** Situs publik, admin custom (konten, media, settings, redirect, inquiry), auth sesi, sitemap/robots custom, dan media persisten sudah berjalan. Konten yang berasal dari seed/import tetap ditandai DEMO/SEED sampai data resmi tersedia. Jangan mengarang produk, harga, domain, kontak, atau konfigurasi pembayaran.

## Prasyarat

- Node.js >= 22.23.4
- npm 10+
- PostgreSQL (lokal atau production)

## Setup lokal

```bash
npm ci
cp .env.example .env   # isi DATABASE_URL, SESSION_SECRET >= 32, SITE_URL lokal
npm run db:migrate
npm run dev            # http://localhost:4321
```

Admin lokal: `http://localhost:4321/admin/login`. Buat akun lewat provisioning env (tanpa password default):

```bash
ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run admin:create
```

### Variabel environment

Lihat `.env.example` dan `docs/10-DEPLOYMENT.md`. Inti: `DATABASE_URL`, `SESSION_SECRET`, `SITE_URL`, `MEDIA_STORAGE_DIR`, `TRUST_PROXY`, serta opsional `INQUIRY_WHATSAPP_NUMBER` dan `INQUIRY_EMAIL`. Jangan commit `.env`.

## Perintah

```bash
npm run dev              # dev server
npm run build            # build production
npm run start            # jalankan dist/server/entry.mjs
npm run typecheck        # astro check
npm test                 # unit test node:test
npm run audit:site -- --base http://localhost:4321
npm run verify:deploy -- https://securesystem.id
npm run check:launch     # gerbang env/higiene produksi
npm run db:generate      # generate migration Drizzle
npm run db:migrate       # terapkan migration
npm run db:check         # cek konsistensi migration
npm run admin:create     # provisioning admin dari env
npm run db:import:emdash # dry-run import/resync data EmDash historis
```

## Stack

| Komponen | Versi |
|---|---|
| Astro | ^7.4.2 |
| Drizzle ORM / pg | ^0.45.4 / ^8.23.1 |
| @astrojs/node | ^11.1.5 |
| Admin auth | `@node-rs/argon2`, sesi HMAC PostgreSQL |
| UI publik | Astro + Tailwind + Motion/GSAP/Lenis progresif |

Deployment target: cPanel Node.js App (Passenger) + PostgreSQL + `media-library/` persisten.

## Struktur proyek

| Path | Fungsi |
|---|---|
| `astro.config.mjs` | Adapter Node standalone, env inquiry, konfigurasi Vite |
| `src/pages/` | Route publik, admin, API (`/api/health`, `/api/inquiry`, `/api/search`, `/api/admin/*`) |
| `src/pages/sitemap.xml.ts`, `robots.txt.ts` | Sitemap/robots custom dari PostgreSQL |
| `src/lib/db/` | Schema Drizzle, client pool, repository publik/admin |
| `src/lib/api/` | Validasi & serialisasi API admin/publik |
| `src/lib/auth/` | Password Argon2id, sesi HMAC, guard role |
| `src/lib/media/` | Storage file persisten + URL extensionless `/media/<base>~<ext>` |
| `src/lib/security/` | Origin/CSRF, rate limit, resolusi IP klien (`TRUST_PROXY`) |
| `src/lib/seo/` | Builder sitemap/robots, structured data |
| `src/pages/admin/` | Shell admin custom (dashboard, konten, media, settings, redirect, inquiry) |
| `scripts/import-emdash.ts` | Importer/resync dry-run default dari `data.db`/`uploads` historis |
| `scripts/site-audit.mjs`, `verify-deploy.mjs`, `launch-check.ts` | Audit rilis & deployment |
| `drizzle/` | Migration SQL custom |
| `seed/seed.json` | Fixture pengembangan (DEMO) |
| `docs/` | PRD, keamanan, testing, deployment, keputusan |

## Batasan saat ini

- Token desain/brand guideline final belum tersedia.
- Konten DEMO/SEED harus diganti data resmi sebelum publikasi penuh.
- Editor body konten memakai teks minimal (`##`/`###` + paragraf), bukan WYSIWYG/revisi/preview.
- Rate limit in-memory per proses; multi-proses membutuhkan penyimpanan bersama.
- Audit dependency runtime: 0 vulnerability; sisa 4 moderate pada dev dependency `drizzle-kit`.
- `docs/12-OPEN-DECISIONS.md` mencatat keputusan bisnis yang belum tersedia.

## Dokumentasi

- Aturan kerja agent: `docs/AGENTS.md`
- PRD: `docs/01-PRD.md`
- Keamanan: `docs/08-SECURITY.md`
- Testing: `docs/09-TESTING.md`
- Deployment & backup: `docs/10-DEPLOYMENT.md`
- Panduan cPanel: `docs/13-CPANEL-UPLOAD.md`
- Keputusan teknis: `docs/DECISIONS.md`
- TODO: `docs/TODO.md`
- Changelog: `docs/CHANGELOG.md`
