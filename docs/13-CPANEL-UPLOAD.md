# 13 - Panduan Operasional cPanel

Status: 2026-12-29. Panduan ini menggantikan alur upload zip/EmDash lama. Aplikasi sekarang berjalan sebagai **satu Node.js App (Passenger) + PostgreSQL + media lokal persisten**.

## 1. Kondisi server saat ini

| Item | Nilai |
|---|---|
| Domain | `https://securesystem.id` |
| Akun cPanel / home | `securesy` / `/home/securesy` |
| Application root | `/home/securesy/asatech-app` (di luar `public_html`) |
| Entry Passenger | `app.js` -> `dist/server/entry.mjs` |
| Node | Node 24 via `source /home/securesy/nodevenv/asatech-app/24/bin/activate` |
| Database | PostgreSQL production (connection string hanya di env server) |
| Media | `media-library/` di app root (atau `MEDIA_STORAGE_DIR`), URL `/media/<base>~<ext>` |
| Admin | `https://securesystem.id/admin/login` |

EmDash (`/_emdash/*`), SQLite `data.db`, dan `uploads/` **bukan lagi bagian runtime**. File `data.db` dan `uploads/` lama hanya dipertahankan sebagai sumber/backup historis.

## 2. Environment variables cPanel

Buka **Setup Node.js App -> Environment variables**. Isi minimal:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `127.0.0.1` |
| `DATABASE_URL` | `postgresql://USER:PASSWORD@HOST:5432/DATABASE` (password URL-encoded) |
| `DATABASE_POOL_MAX` | `3` |
| `SESSION_SECRET` | string acak minimal 32 karakter |
| `SITE_URL` | `https://securesystem.id` |
| `MEDIA_STORAGE_DIR` | `/home/securesy/asatech-app/media-library` |
| `TRUST_PROXY` | `true` (karena aplikasi di belakang LiteSpeed/Passenger) |
| `INQUIRY_WHATSAPP_NUMBER` | nomor resmi format internasional (opsional untuk CTA) |
| `INQUIRY_EMAIL` | email resmi (opsional untuk CTA) |

Jangan menambahkan `VERCEL`, `S3_*`, `REDIS_URL`, atau `EMDASH_*`. Jangan pernah menempelkan secret ke chat, issue, atau commit.

Setelah mengubah env: klik **Restart** atau jalankan `touch ~/asatech-app/tmp/restart.txt`, lalu buka domain untuk memicu restart Passenger.

## 3. Deploy update kode (SSH/Terminal)

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd /home/securesy/asatech-app
git pull --ff-only
npm ci
npm run build
touch tmp/restart.txt
```

Jika `package.json`/`package-lock.json` berubah, `npm ci` wajib. Jangan menyalin `node_modules` dari Windows.

Deploy tidak menyentuh `media-library/` karena folder tersebut di-gitignore. Tetap backup media sebelum perubahan besar.

## 4. Migrasi database

Migration Drizzle ada di `drizzle/`. Untuk menerapkan migration yang sudah di-generate:

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd /home/securesy/asatech-app
read -rsp 'DATABASE_URL: ' DATABASE_URL; echo; export DATABASE_URL
npm run db:migrate
unset DATABASE_URL
```

Jangan jalankan `drizzle-kit push` ke production. Backup dulu:

```bash
read -rsp 'DATABASE_URL: ' DATABASE_URL; echo; export DATABASE_URL
pg_dump -Fc "$DATABASE_URL" -f /home/securesy/backup-securesy-$(date -u +%Y%m%d-%H%M).dump
unset DATABASE_URL
```

## 5. Membuat akun admin

Tidak ada password default. Provisioning hanya lewat script dengan env sementara:

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd /home/securesy/asatech-app
read -rsp 'DATABASE_URL: ' DATABASE_URL; echo; export DATABASE_URL
read -rp  'ADMIN_EMAIL: ' ADMIN_EMAIL
read -rsp 'ADMIN_PASSWORD: ' ADMIN_PASSWORD; echo
export ADMIN_EMAIL ADMIN_PASSWORD
npm run admin:create
unset DATABASE_URL ADMIN_EMAIL ADMIN_PASSWORD
```

Login di `https://securesystem.id/admin/login`. Jangan buka admin lewat HTTP atau IP.

## 6. Import/resync konten EmDash lama

Dry-run dulu (tanpa menulis DB):

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd /home/securesy/asatech-app
npm run db:import:emdash
```

Terapkan setelah backup database dan media:

```bash
read -rsp 'DATABASE_URL: ' DATABASE_URL; echo; export DATABASE_URL
npm run db:import:emdash -- --apply
unset DATABASE_URL
```

Mode `--apply` menimpa field hasil import; jangan dijalankan setelah edit konten penting di admin tanpa backup.

## 7. Verifikasi setelah deploy

Dari komputer lokal:

```bash
npm run verify:deploy -- https://securesystem.id
npm run audit:site -- --base https://securesystem.id --production
```

Target minimal:

- `/api/health` -> 200 dan database `connected`.
- `/admin` -> redirect ke `/admin/login`.
- `/` `/products` `/posts` `/about` `/contact` `/search` -> 200.
- `/media/<base>~<ext>` -> 200 untuk media import/upload.
- `/robots.txt` memuat `Disallow: /admin`, `Disallow: /api/`, dan baris `Sitemap`.
- `/sitemap.xml` berisi `<urlset>` custom dengan URL konten.

## 8. Troubleshooting

### A. Halaman 500 / 502 setelah deploy

Baca `/home/securesy/logs/passenger.log`. Penyebab umum:

- `Cannot find module './dist/server/entry.mjs'` -> `npm run build` belum sukses.
- `Cannot find module ...` -> dependency belum terpasang; jalankan `npm ci` di server.
- `DATABASE_URL` salah/karakter password tidak di-encode -> perbaiki env lalu Restart.
- `SESSION_SECRET` < 32 karakter -> perbaiki env; login akan gagal 503.

### B. `/api/health` 503 `database: not_configured/unreachable`

Pastikan `DATABASE_URL` ada di env Passenger (bukan hanya shell SSH), PostgreSQL running, dan user diizinkan connect. Cek karakter khusus password sudah URL-encoded.

### C. Login admin selalu 403/401

- Pastikan membuka lewat `https://securesystem.id` (bukan IP/HTTP).
- `SITE_URL` harus sama dengan origin publik.
- `SESSION_SECRET` valid dan tidak berubah setelah login.
- Bila memakai proxy yang mengubah Host, pastikan Host publik diteruskan.

### D. Rate limit terasa global / semua klien kena limit

Set `TRUST_PROXY=true` di env dan pastikan LiteSpeed/Passenger mengirim `X-Forwarded-For` berisi IP klien asli. Jangan aktifkan `TRUST_PROXY` bila aplikasi dapat diakses langsung tanpa proxy.

### E. Gambar 404 di production

- Pastikan file fisik `<base>.<ext>` ada di `MEDIA_STORAGE_DIR` dan permission terbaca.
- Pastikan URL publik memakai `/media/<base>~<ext>` (tanpa titik ekstensi), bukan `/media/<base>.<ext>`.
- Jangan menaruh media di `dist/`; folder itu dibuat ulang saat build.

### F. `npm ci` gagal karena RAM/disk

Cek `df -h .` dan `free -m`. Build Astro sebaiknya dijalankan saat RAM cukup; jika OOM, tambah swap/paket RAM atau build di lingkungan yang memadai. Jangan unggah `node_modules` Windows.

### G. Domain masih menampilkan placeholder hosting

Pastikan **Setup Node.js App** Application URL = `securesystem.id`, application root benar, lalu Restart. Pastikan tidak ada `index.html` placeholder di document root yang menimpa routing Passenger.

### H. Sitemap/robots masih output lama

Pastikan build terbaru sudah ter-deploy (`git rev-parse --short HEAD` cocok) dan Passenger sudah restart. Route custom ada di `src/pages/sitemap.xml.ts` dan `src/pages/robots.txt.ts`; pastikan tidak ada cache CDN yang menahan file lama.

## 9. Rollback cepat

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd /home/securesy/asatech-app
git log --oneline -5
git checkout <commit-yang-stabil>
npm ci
npm run build
touch tmp/restart.txt
```

Untuk data: restore dump PostgreSQL dengan `pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" <file.dump>` dan restore arsip `media-library` bila perlu. Backup lama `~/asatech-app-old-20261228`, `~/backup-asatech-20261228`, `data.db.import-backup-*`, dan `/home/securesy/backup-securesy-*.dump` jangan dihapus sampai tidak dibutuhkan.
