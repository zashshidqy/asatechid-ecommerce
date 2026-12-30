# Deployment, Environment & Backup

Status: 2026-12-29. **Target produksi: cPanel Node.js App (Passenger) + PostgreSQL + media lokal persisten.**

EmDash sudah dihapus dari aplikasi (dependency, plugin, live config, dan fallback route). Situs publik, admin, auth, media, sitemap, dan robots memakai backend custom Astro SSR + Drizzle/PostgreSQL.

## 1. Arsitektur produksi

| Komponen | Implementasi |
|---|---|
| Runtime | Node.js >= 22.23.4, adapter `@astrojs/node` (`mode: "standalone"`) |
| Proses | Satu Node.js App cPanel/Passenger, entry `app.js` -> `dist/server/entry.mjs` |
| Database | PostgreSQL via `drizzle-orm` + `pg`, pool kecil (default 3, maks 5) |
| Media | File persisten di `MEDIA_STORAGE_DIR` (default `./media-library`), URL publik `/media/<base>~<ext>` |
| Admin | Custom `/admin/*` + API `/api/admin/*`, sesi HMAC di PostgreSQL, Argon2id |
| SEO | Sitemap/robots custom dari PostgreSQL, canonical dari `SITE_URL`/site settings |
| Redirect | Tabel `redirects`, diresolusi middleware untuk GET/HEAD publik |

Tidak ada lagi SQLite `data.db` atau `uploads/` EmDash yang dipakai runtime. File tersebut hanya dipertahankan sebagai sumber/backup historis dan tidak boleh di-commit.

## 2. Environment

Isi lewat cPanel **Setup Node.js App -> Environment variables** atau `.env` di app root (jangan commit).

| Variabel | Wajib | Contoh | Catatan |
|---|---|---|---|
| `DATABASE_URL` | Ya | `postgresql://USER:PASSWORD@HOST:5432/DATABASE` | URL-encode karakter khusus di password (`@` -> `%40`, `#` -> `%23`, `%` -> `%25`). |
| `DATABASE_POOL_MAX` | Tidak | `3` | Dibatasi 1-5. |
| `SESSION_SECRET` | Ya | string acak >= 32 karakter | Generate dengan `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Jangan tampilkan di chat/log. |
| `SITE_URL` | Ya | `https://securesystem.id` | Origin HTTPS tanpa path; dipakai canonical, OG, sitemap, robots. |
| `MEDIA_STORAGE_DIR` | Disarankan | `/home/securesy/asatech-app/media-library` | Harus persisten dan ikut dibackup. Jangan arahkan ke `dist/` atau `node_modules/`. |
| `TRUST_PROXY` | Produksi di cPanel | `true` | Aktifkan hanya bila LiteSpeed/Passenger menimpa atau menambahkan IP klien asli di `X-Forwarded-For`; rate limit login/inquiry memakai entri paling kanan. |
| `INQUIRY_WHATSAPP_NUMBER` | Opsional | `+62 8xx xxxx xxxx` | Format internasional tanpa awalan `0`; CTA nonaktif bila kosong. |
| `INQUIRY_EMAIL` | Opsional | `halo@domain` | CTA email nonaktif bila kosong. |
| `NODE_ENV` | Ya | `production` | Mode Production di cPanel. |
| `HOST` | Ya | `127.0.0.1` | Biarkan Passenger mengatur `PORT`. |

Jalankan `npm run check:launch` dengan env produksi (tanpa mencetak nilai secret) untuk memeriksa placeholder, URL, kontak, dan higiene repo.

## 3. Setup lokal

```bash
npm ci
cp .env.example .env          # isi DATABASE_URL, SESSION_SECRET, SITE_URL lokal
npm run db:migrate            # atau drizzle-kit migrate terhadap PostgreSQL lokal
npm run admin:create          # set ADMIN_EMAIL & ADMIN_PASSWORD lewat env, tanpa password default
npm run dev                   # http://localhost:4321 ; admin /admin/login
```

Butuh PostgreSQL yang bisa dijangkau. Tanpa `DATABASE_URL`, route publik memakai empty state aman dan `/api/health` mengembalikan 503 generik.

Perintah penting:

```bash
npm run typecheck
npm test
npm run build
npm run start
npm run audit:site -- --base http://127.0.0.1:4399 --production
npm run verify:deploy -- http://127.0.0.1:4399 --skip-dns
```

## 4. Deploy ke cPanel (produksi)

Ringkasan (detail klik-per-klik ada di `docs/13-CPANEL-UPLOAD.md`):

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd /home/securesy/asatech-app
git pull --ff-only
npm ci
npm run build
touch tmp/restart.txt
```

Jika ada perubahan skema Drizzle, jalankan migrasi yang sudah di-generate dan di-review lebih dulu; **jangan** jalankan `drizzle-kit push` ke production.

```bash
npm run db:migrate
```

Aturan operasional:

- Jangan menaruh `node_modules` Windows ke server.
- Jangan menimpa/menghapus `media-library/` saat deploy.
- Jangan menjalankan `npm run dev` di server publik.
- Backup database + media sebelum perubahan besar.
- Passenger mengelola proses; gunakan Restart cPanel atau `touch tmp/restart.txt`.

### 4.1 Menjalankan perintah dengan `DATABASE_URL` di SSH

`DATABASE_URL` tidak otomatis tersedia di shell SSH. Cara aman tanpa menyimpan secret di history:

```bash
read -rsp 'DATABASE_URL: ' DATABASE_URL; echo; export DATABASE_URL
node -e "console.log(Boolean(process.env.DATABASE_URL))"
# ... jalankan perintah ...
unset DATABASE_URL
```

Jangan pernah menempelkan connection string lengkap ke chat, issue, atau log.

## 5. Media

- File fisik: `<base>.<ext>` di `MEDIA_STORAGE_DIR`.
- URL publik: `/media/<base>~<ext>` (extensionless) agar lolos LiteSpeed/CDN yang menangkap URL berekstensi gambar.
- Ekstensi didukung: `jpg`, `jpeg`, `png`, `webp`, `gif`, `avif`; validasi memakai magic bytes, bukan nama file asli.
- Nama base boleh berisi huruf besar (ULID hasil import EmDash), ekstensi wajib huruf kecil.
- Batas upload 5 MB per file; nama file baru memakai suffix acak.
- Folder media **tidak** ikut Git. Backup terpisah.

## 6. Import/resync data EmDash lama

Skrip `scripts/import-emdash.ts` membaca `data.db` + `uploads/` historis dan menulis ke PostgreSQL custom.

```bash
# Dry-run (default, tanpa menulis DB)
npm run db:import:emdash

# Terapkan: butuh DATABASE_URL; membackup data.db ke data.db.import-backup-*
npm run db:import:emdash -- --apply
```

Peringatan:

- Mode `--apply` bersifat upsert/resync: field hasil import dan relasi produk/tag/artikel akan ditimpa. **Jangan jalankan setelah edit konten penting di admin** tanpa backup.
- Dry-run sekarang mencetak ringkasan published vs total, jumlah edge relasi yang cocok, dan sampel edge yang tidak cocok — pakai untuk diagnosis brand/produk yang tidak muncul.
- Backup PostgreSQL (`pg_dump -Fc`) dan `media-library/` sebelum apply.

## 7. Verifikasi pasca-deploy

```bash
npm run verify:deploy -- https://securesystem.id
npm run audit:site -- --base https://securesystem.id --production
```

Verifikasi manual minimum:

```bash
curl -s  https://securesystem.id/api/health        # {"ok":true,...,"database":"connected"}
curl -sI https://securesystem.id/admin             # 303 ke /admin/login
curl -sI https://securesystem.id/api/admin/products # 401
curl -s  https://securesystem.id/robots.txt        # Disallow /admin, /api/, /_emdash/, /search + Sitemap
curl -s  https://securesystem.id/sitemap.xml       # <urlset> custom, bukan sitemap index EmDash
```

Uji admin nyata: login, dashboard, Media (daftar file import), upload gambar baru, salin URL, edit/simpan hero, produk, artikel, halaman, pengaturan, redirect, dan ubah status inquiry.

## 8. Backup & restore

### PostgreSQL

```bash
pg_dump -Fc "$DATABASE_URL" -f /home/securesy/backup-securesy-$(date -u +%Y%m%d-%H%M).dump
```

Restore ke database kosong:

```bash
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" /home/securesy/backup-securesy-YYYYMMDD-HHMM.dump
```

### Media

```bash
tar -czf /home/securesy/backup-media-$(date -u +%Y%m%d-%H%M).tar.gz -C /home/securesy/asatech-app media-library
```

### Yang ikut dibackup

| Path | Isi | Catatan |
|---|---|---|
| PostgreSQL | Seluruh konten, user, sesi, inquiry, redirect | Backup rutin + sebelum migrate/import |
| `media-library/` | File media | Backup rutin; wajib untuk restore tampilan gambar |
| `.env` / env cPanel | Secret | Simpan terenkripsi terpisah; jangan commit |
| Backup historis `data.db*`, `uploads/` | Sumber import EmDash | Jangan dihapus sebelum yakin tidak butuh resync |

## 9. Keamanan & operasi

- `SESSION_SECRET` >= 32 karakter; rotasi akan mencabut semua sesi aktif.
- Login/inquiry dibatasi rate limit in-memory per proses; untuk multi-proses butuh penyimpanan bersama.
- `TRUST_PROXY` harus sesuai topologi: aktifkan di Passenger/LiteSpeed bila header proxy valid; jangan aktifkan bila aplikasi bisa diakses langsung dari internet.
- Sesi kedaluwarsa dibersihkan saat login berhasil; tetap lakukan housekeeping berkala bila traffic tinggi.
- Header keamanan (CSP nonce, HSTS, X-Frame-Options, nosniff) dipasang middleware; jangan duplikasi di proxy tanpa meninjau CSP.
- Audit dependency runtime setelah EmDash dihapus: 0 vulnerability runtime; sisa 4 moderate hanya dev dependency `drizzle-kit`/esbuild, tanpa perbaikan non-breaking (per 2026-12-29).

### 9.1 Proxy & rate limit di cPanel/LiteSpeed

- Limiter login/inquiry adalah fixed-window in-memory **per proses**. Pada satu proses Passenger bucket per IP bekerja normal; bila Passenger menjalankan beberapa worker/proses, tiap proses punya bucket sendiri dan butuh penyimpanan bersama untuk batas global (belum tersedia).
- Aktifkan `TRUST_PROXY=true` hanya bila LiteSpeed/Passenger menimpa atau menambahkan IP klien asli sebagai entri paling kanan `X-Forwarded-For`, dan aplikasi tidak bisa diakses langsung dari internet.
- Jika proxy tidak menulis ulang/menambahkan `X-Forwarded-For`, biarkan `TRUST_PROXY` kosong: `resolveClientIp` mengabaikan seluruh header klien dan memakai `clientAddress` (mencegah spoofing).
- Verifikasi: kirim `X-Forwarded-For` palsu dari klien; entri palsu harus tetap di kiri dan IP nyata di kanan. Unit test `src/lib/security/client-ip.test.ts` mencakup skenario spoofing ini.

## 10. Rollback

1. Simpan `dist/` atau commit sebelumnya.
2. Restore database dari `pg_restore` bila migrasi/data berubah.
3. `git checkout <commit-sebelumnya> && npm ci && npm run build`.
4. Restart Passenger dan verifikasi `/api/health`, halaman publik, dan admin.
5. Jangan rollback tanpa backup database.

## 11. Checklist produksi

- [x] EmDash dan dependency terkait dihapus; build custom lolos.
- [x] Route publik, admin, media, sitemap, robots custom tersedia.
- [ ] `DATABASE_URL`, `SESSION_SECRET`, `SITE_URL`, `MEDIA_STORAGE_DIR`, `TRUST_PROXY` terisi di cPanel.
- [ ] Migrasi Drizzle terbaru diterapkan ke PostgreSQL production.
- [ ] `npm run check:launch` PASS dengan env production.
- [ ] `npm run verify:deploy -- https://securesystem.id` PASS.
- [ ] `npm run audit:site -- --base https://securesystem.id --production` PASS.
- [ ] Backup PostgreSQL + media dibuat dan restore diuji.
- [ ] Login admin, CRUD konten, upload media, dan inquiry diuji di production.
- [ ] Password PostgreSQL production dirotasi bila pernah terekspos dan sesi SSH di-`unset DATABASE_URL`.
- [ ] Sitemap disubmit ke Search Console/Bing setelah verifikasi domain.
