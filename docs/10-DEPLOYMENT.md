# Deployment, Environment & Backup

Status: Phase 7, 2026-11-30 (diperbarui 2026-12-12). **Target: Vercel dan cPanel
(Node.js App / Passenger).**

Konfigurasi bersyarat kini tersedia:

- lokal/non-Vercel: adapter Node + SQLite `data.db` + storage `uploads/`;
- Vercel (`VERCEL=1`): adapter Vercel + Neon PostgreSQL + Cloudflare R2
  melalui S3 API + Redis untuk session Astro.

Konfigurasi Vercel sudah lulus build simulasi tanpa koneksi nyata. Deployment dan
persistence aktual tetap menunggu akun serta credential layanan.

## 1. Prasyarat

- Node.js **22.23.4+** (versi lebih lama ditolak Astro/EmDash).
- npm 10+.
- Reverse proxy HTTPS (Caddy/Nginx) bila tidak memakai platform yang
  menyediakan TLS.
- Volume persisten untuk database dan upload.

## 2. Environment

| Variabel | Wajib | Contoh | Catatan |
|---|---|---|---|
| `EMDASH_ENCRYPTION_KEY` | Ya | hasil `npx emdash secrets generate` | Jangan commit. Backup terpisah. Tanpa kunci, secret plugin tidak bisa didekripsi. |
| `EMDASH_SITE_URL` | Produksi | `https://www.domain-final` | Origin tanpa path. Dipakai canonical, OG, sitemap, robots. |
| `INQUIRY_WHATSAPP_NUMBER` | Untuk CTA | `+62 8xx xxxx xxxx` | Format internasional, tanpa awalan `0`. |
| `INQUIRY_EMAIL` | Untuk CTA | `halo@domain-final` | Alamat resmi. |
| `HOST` | Opsional | `127.0.0.1` | Adapter Node; default biasanya `0.0.0.0`. |
| `PORT` | Opsional | `4321` | Port internal. |

`SITE_URL` juga dibaca sebagai fallback, tetapi gunakan `EMDASH_SITE_URL` agar
konsisten dengan dokumentasi EmDash.

Jangan mengisi nilai contoh ke production. `npm run check:launch` akan menolak
placeholder, origin non-HTTPS, dan kontak yang tidak valid.

## 3. Build & jalankan

```bash
npm ci
npm run typecheck
npm test
npm run build
HOST=127.0.0.1 PORT=4321 EMDASH_SITE_URL=https://www.domain-final \
  node ./dist/server/entry.mjs
```

`npm start` menjalankan `node ./dist/server/entry.mjs` dengan environment
proses saat ini.

Health check manual:

```bash
curl -I https://www.domain-final/
curl -I https://www.domain-final/_emdash/admin   # harus 302 ke login
curl -s https://www.domain-final/sitemap.xml
```

## 4. Deployment Vercel

Vercel menetapkan `VERCEL=1`; jangan menambahkannya ke environment lokal.
Konfigurasi akan gagal cepat bila salah satu variabel berikut kosong:

| Layanan | Variabel wajib |
|---|---|
| Neon PostgreSQL | `DATABASE_URL` (pooled connection string, TLS wajib) |
| Cloudflare R2 | `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_PUBLIC_URL` |
| Redis | `REDIS_URL` |
| EmDash/site | `EMDASH_ENCRYPTION_KEY`, `EMDASH_SITE_URL` |

Tambahkan juga `INQUIRY_WHATSAPP_NUMBER` dan `INQUIRY_EMAIL` pada environment
Preview/Production sesuai kebutuhan. Jangan menyalin secret ke `vercel.json`.

Urutan setup:

1. Buat project Neon dengan database PostgreSQL kosong, bucket R2, Redis, dan project Vercel.
2. Isi semua environment Vercel untuk Preview terlebih dahulu.
3. Terapkan migrasi database dari konfigurasi production:

   ```bash
   VERCEL=1 npx emdash migrate --from-config
   ```

   Jalankan dari shell aman yang mempunyai environment production. Perintah ini
   memakai `DATABASE_URL`; ambil pooled connection string dengan
   `sslmode=require` dari Neon dan jangan menaruhnya pada command history.
4. Deploy situs kosong ke Preview dan selesaikan setup admin production.
5. Migrasikan situs lewat package resmi EmDash, bukan SQL langsung:

   ```bash
   # Server lokal harus aktif dan login/token lokal harus tersedia.
   npx emdash site export --url=http://localhost:4321 --output=asatech-site.emdash

   # Analisis target Preview kosong. Simpan digest plan dari output.
   npx emdash site import asatech-site.emdash --url=https://PROJECT.vercel.app --analyze

   # Tinjau blocker dan mapping principal, lalu konfirmasi digest yang sama.
   npx emdash site import asatech-site.emdash --url=https://PROJECT.vercel.app --plan=<DIGEST> --confirm
   ```

   File `.emdash` memuat konten/media; simpan sebagai backup sensitif, jangan
   commit. Import hanya ditujukan ke situs kosong dan harus melalui tahap
   `--analyze` dahulu.
6. Uji login, autosave, publish, upload media, draft preview, sitemap, dan
   persistence sesudah redeploy.
7. Setelah domain final tersedia, ubah `EMDASH_SITE_URL` ke origin HTTPS final
   dan redeploy.

`data.db` dan `uploads/` lokal tetap sumber development dan tidak dimodifikasi
oleh konfigurasi Vercel. Vercel filesystem bukan persistence.

## 5. Reverse proxy & TLS (deployment Node alternatif)

Aplikasi menetapkan HSTS hanya bila request HTTPS atau ada
`X-Forwarded-Proto: https`. Pastikan proxy mengirim header tersebut.

Contoh Nginx:

```nginx
server {
  listen 443 ssl http2;
  server_name www.domain-final;

  location / {
    proxy_pass http://127.0.0.1:4321;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

Catatan:

- Jangan menambahkan header keamanan duplikat di proxy tanpa meninjau
  `src/middleware.ts`; CSP publik memakai nonce per request.
- Batasi akses `/_emdash/` bila memungkinkan (IP allowlist/VPN), selain tetap
  mengandalkan autentikasi EmDash.
- Jangan pernah menjalankan `npm run dev` di server publik.

## 6. Data persisten (deployment Node alternatif)

Simpan di volume di luar direktori build:

| Path | Isi | Backup |
|---|---|---|
| `data.db` | Database SQLite | Ya, konsisten |
| `data.db-wal`, `data.db-shm` | State WAL | Ikut proses backup DB |
| `uploads/` | Media lokal | Ya |
| `.env` | Secret/env | Ya, terenkripsi |
| `.emdash/` | State migrasi/plugin | Ya bila ada konfigurasi lokal |
| `dist/` | Hasil build | Tidak; dapat dibangun ulang |

`data.db*` dan `uploads/` sudah di-gitignore. Jangan menyimpannya di repo.

## 7. Backup Node lokal

Backup database **jangan** hanya `cp data.db` saat aplikasi menulis; WAL bisa
terlewat. Gunakan backup konsisten:

```bash
mkdir -p /var/backups/asatechid
STAMP=$(date -u +%Y%m%dT%H%M%SZ)

# Opsi A: sqlite3 CLI
sqlite3 data.db ".backup '/var/backups/asatechid/data-$STAMP.db'"

# Opsi B: Node 22 (tanpa sqlite3 CLI)
node --experimental-sqlite -e "
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync('data.db');
  db.exec(\"VACUUM INTO '/var/backups/asatechid/data-$STAMP.db'\");
  db.close();
"

tar -czf "/var/backups/asatechid/uploads-$STAMP.tar.gz" uploads
cp .env "/var/backups/asatechid/env-$STAMP.txt"   # enkripsi file ini
```

Verifikasi:

```bash
node --experimental-sqlite -e "
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync('/var/backups/asatechid/data-$STAMP.db', { readOnly: true });
  console.log(db.prepare('PRAGMA integrity_check').get());
  db.close();
"
```

Simpan minimal 7 backup harian + 4 mingguan (sesuaikan kebutuhan), terenkripsi,
di lokasi berbeda dari server. Backup tanpa kunci enkripsi tidak cukup untuk
memulihkan secret plugin.

## 8. Restore Node lokal (sudah diuji)

Uji Phase 7 (2026-10-28): backup `VACUUM INTO` dibuat, `PRAGMA
integrity_check` = `ok`, lalu aplikasi dijalankan dari salinan database di
direktori terpisah; halaman `/products/produk-demo-alpha` mengembalikan **200**
dengan konten yang sama.

Langkah restore produksi:

```bash
# 1. Hentikan proses aplikasi
systemctl stop asatechid   # atau hentikan proses node

# 2. Amankan state lama
mv data.db "data.db.broken-$(date -u +%Y%m%dT%H%M%SZ)"
rm -f data.db-wal data.db-shm

# 3. Salin backup
cp /var/backups/asatechid/data-<STAMP>.db data.db

# 4. Pulihkan upload (opsional)
tar -xzf /var/backups/asatechid/uploads-<STAMP>.tar.gz

# 5. Jalankan ulang
HOST=127.0.0.1 PORT=4321 EMDASH_SITE_URL=https://www.domain-final \
  node ./dist/server/entry.mjs
```

Setelah restore:

- `npx emdash doctor` (butuh akses proyek) atau minimal cek halaman publik,
  admin, sitemap.
- Pastikan `data.db-wal`/`-shm` tidak tersisa dari state lama.
- Catat waktu restore dan versi backup.

## 9. Search Console & Bing

Kesiapan teknis sudah ada: `robots.txt`, `sitemap.xml` (index + sitemap per
koleksi), canonical, 404 noindex, redirect 301. Yang belum tersedia:

- Domain final.
- Kode verifikasi Google Search Console / Bing Webmaster.
- Akses DNS atau file verifikasi.

Langkah setelah data tersedia:

1. Verifikasi domain via DNS TXT (disarankan) atau file HTML di `public/`.
2. Submit `https://www.domain-final/sitemap.xml`.
3. Periksa laporan Pages/Coverage; pastikan tidak ada DEMO/404/noindex tak
   sengaja.
4. Pastikan `robots.txt` tidak memblokir halaman publik.
5. Ulangi untuk Bing Webmaster Tools bila diinginkan.

Jangan menambahkan file verifikasi palsu atau mengklaim situs terverifikasi
sebelum kode nyata tersedia.

## 10. Monitoring & log

- Kirim stdout/stderr ke log collector; jangan menulis secret/data pribadi.
- Pantau status 5xx, error database, dan kegagalan backup.
- Uptime check eksternal untuk `/` dan `/products`.
- Belum ada APM/analytics. Core Web Vitals lapangan dievaluasi setelah traffic.

## 11. Rollback

1. Simpan `dist/` versi sebelumnya atau build ulang dari commit yang diketahui.
2. Hentikan proses, restore database dari backup sebelum deploy bila migrasi
   mengubah data, lalu jalankan build sebelumnya.
3. Verifikasi halaman publik + admin.
4. Jangan rollback database tanpa backup; migrasi EmDash bisa maju satu arah.

## 12. Checklist produksi

- [x] Target deployment pertama Vercel dipilih dan konfigurasi bersyarat didokumentasikan.
- [ ] Project Vercel, Neon PostgreSQL, R2, Redis, dan seluruh credential production tersedia.
- [ ] Node 22.23.4+ dan `npm ci` berhasil.
- [ ] `EMDASH_ENCRYPTION_KEY` produksi baru + backup terenkripsi.
- [ ] `EMDASH_SITE_URL` HTTPS final.
- [ ] `INQUIRY_*` resmi (atau CTA sengaja nonaktif dan disetujui).
- [ ] Data DEMO dihapus/diganti; `npm run check:launch` PASS.
- [ ] `npm run audit:site -- --base https://domain-final --production` PASS.
- [ ] Backup database + upload dibuat dan **restore diuji**.
- [ ] Admin passkey dibuat; akses admin dibatasi.
- [ ] Sitemap disubmit ke Search Console/Bing setelah verifikasi.
- [ ] Monitoring 5xx/uptime aktif.
- [ ] Rollback plan dan kontak penanggung jawab tersedia.

## 13. Cloudflare Workers (belum divalidasi)

Cloudflare Workers + D1 + R2 adalah kandidat, tetapi konfigurasi saat ini
memakai adapter Node, SQLite lokal, dan storage lokal. Memindahkan ke
Cloudflare memerlukan:

- adapter/konfigurasi Workers yang sesuai versi Astro/EmDash,
- database D1 dan migrasi data,
- object storage R2 untuk media,
- penyesuaian backup/restore (D1 export, R2 versioning),
- pengujian ulang header, CSP, auth, dan sitemap.

Jangan menganggap konfigurasi Node saat ini otomatis berjalan di Cloudflare.

## 14. Deployment cPanel (Node.js App / Passenger)

cPanel tidak memakai konfigurasi `VERCEL=1`. Aplikasi berjalan sebagai proses
Node biasa dengan adapter `@astrojs/node` (`mode: "standalone"`), SQLite
`data.db`, dan media di `uploads/`, sama seperti deployment Node lain. Entry
point Passenger tersedia di `app.js` (mengimpor `dist/server/entry.mjs`).

### 14.1 Prasyarat yang wajib dicek

> **Khusus DomaiNesia:** fitur Node.js baru tersedia mulai paket **Nimbus Go**
> (15 GB SSD, RAM 1 GB, 12 entry process) dan **Nimbus Plus** (RAM 2 GB).
> **Nimbus One tidak mendukung Node.js.** Nimbus Go sudah termasuk SSH,
> Bash, Git, NPM/Yarn/PM2, dan Redis. Karena RAM Nimbus Go hanya 1 GB,
> sebaiknya **build dilakukan di lokal** lalu unggah `dist/`; build Astro di
> server berisiko kehabisan memori. Alur menu DomaiNesia:
>
> 1. cPanel → **Runtime Manager** → **Activate Runtime Manager**.
> 2. cPanel → cari **Node.js** → pilih versi → **Install** (tunggu 3-5 menit).
> 3. cPanel → **Terminal** → jalankan baris `source ~/.bash_profile` yang
>    ditampilkan di halaman Node.js, lalu `node -v`.
> 4. cPanel → **Setup Node.js App** → **Create Application**.
>
> SSL gratis (Let's Encrypt) sudah termasuk; cek di **SSL/TLS Status**.

| Kebutuhan | Kenapa penting |
|---|---|
| Menu **Setup Node.js App** (Phusion Passenger) | cPanel harus mengizinkan proses Node long-running. Tanpa ini EmDash admin tidak bisa jalan. |
| **Node >= 22.23.4** (Node 22 LTS terbaru atau 24) | EmDash memakai `node:sqlite`; versi lebih lama tidak bisa membuka `data.db`. |
| Akses **SSH/Terminal** (disarankan) atau tombol *Run NPM Install* | Dependency harus dipasang di server Linux; `node_modules` Windows tidak bisa dipakai. |
| Domain/subdomain + **AutoSSL (HTTPS)** | Passkey admin (WebAuthn) hanya berjalan di secure context. |
| Ruang disk yang cukup | `node_modules` + `dist` + `data.db` + `uploads/`. |

Jika cPanel tidak menyediakan Setup Node.js App atau Node 22, deployment
EmDash ke cPanel **tidak bisa** dilakukan dengan konfigurasi ini. Pilihannya:
minta host mengaktifkan Node 22, pindah ke VPS, atau kembali ke Vercel.

### 14.2 Alur deploy

1. **Build di server (disarankan).** Clone repo lewat *Git Version Control*
   atau upload arsip proyek (tanpa `node_modules`, `dist`, `data.db`,
   `uploads/`). Jangan menjalankan `npm run dev` di server.

   ```bash
   npm ci
   npm run typecheck
   npm run build
   ```

   Jika tidak ada SSH: build di lokal, upload folder `dist/` beserta
   `package.json` + `package-lock.json`, lalu jalankan *Run NPM Install* dari
   cPanel. `sharp` dipakai saat runtime untuk optimasi gambar, jadi dependency
   tetap harus dipasang di server Linux.

2. **Buat aplikasi Node di cPanel** (*Setup Node.js App → Create Application*):

   | Field | Nilai |
   |---|---|
   | Node.js version | 22.x terbaru (atau 24.x) |
   | Application mode | Production |
   | Application root | direktori proyek (tempat `app.js`) |
   | Application URL | domain/subdomain final |
   | Application startup file | `app.js` |

   cPanel mengisi variabel `PORT` sendiri; jangan hard-code port di `app.js`.
   Set `HOST=127.0.0.1` agar Passenger bisa menjangkau proses.

3. **Environment** (cPanel *Environment Variables* atau `.env` di app root):

   ```dotenv
   NODE_ENV=production
   HOST=127.0.0.1
   EMDASH_ENCRYPTION_KEY=<hasil npx emdash secrets generate>
   EMDASH_SITE_URL=https://domain-final
   INQUIRY_WHATSAPP_NUMBER=<nomor resmi>
   INQUIRY_EMAIL=<email resmi>
   ```

   Jangan menaruh `VERCEL=1` atau credential Neon/R2/Redis di cPanel.

4. **Siapkan database kosong + migrasi.** Jangan unggah `data.db` lokal: passkey
   admin lokal terikat ke `localhost` dan tidak berlaku di domain final.

   ```bash
   npx emdash migrate --from-config
   ```

5. **Restart aplikasi** dari cPanel, lalu buka
   `https://domain-final/_emdash/admin/setup` dan buat passkey admin produksi.

6. **Pindahkan konten** dengan jalur resmi EmDash (bukan SQL langsung):

   ```bash
   npx emdash site export --url=http://localhost:4321 --output=asatech-site.emdash
   npx emdash site import asatech-site.emdash --url=https://domain-final --analyze
   npx emdash site import asatech-site.emdash --url=https://domain-final --plan=<DIGEST> --confirm
   ```

7. **Verifikasi:**

   ```bash
   curl -I https://domain-final/
   curl -I https://domain-final/_emdash/admin    # 302 ke login
   curl -s https://domain-final/sitemap.xml
   ```

   Uji login passkey, autosave, publish, upload media, draft preview, lalu
   restart aplikasi dan pastikan konten + session tetap ada.

### 14.3 Hal yang mudah salah di cPanel

- **`npm ci` menghapus `node_modules`.** Session admin disimpan di
  `./.astro/sessions` (lihat `cacheDir` di `astro.config.mjs`), bukan di
  `node_modules`, supaya tidak ikut terhapus. Tetap backup `.astro/` bila perlu.
- **Jangan menimpa `data.db` saat deploy.** Simpan di app root dan backup
  sebelum update; `data.db-wal`/`-shm` ikut.
- **`uploads/` harus writable.** Media tidak boleh ditaruh di `dist/`.
- **Jangan unggah `node_modules` dari Windows.** `sharp` dan dependency native
  lain butuh binary Linux.
- **Passenger mengelola proses.** Jangan menjalankan `node app.js` manual di
  port yang sama; gunakan tombol Restart cPanel.
- **Satu proses.** SQLite + memory cache cocok untuk traffic rendah; jangan
  skalakan horizontal tanpa memindahkan database/session ke layanan eksternal.

### 14.4 Nilai final deployment `securesystem.id`

Nilai berikut adalah konfigurasi final untuk domain produksi. Semua sudah
disiapkan di paket `deploy/` (di-ignore Git, jangan commit).

| Item | Nilai |
|---|---|
| Domain | `securesystem.id` (tanpa `www`; `www` diarahkan 301 ke apex) |
| Application root | `asatech-app` (di luar `public_html`) |
| Startup file | `app.js` |
| Database | `data.db` kosong hasil `emdash migrate` (bukan `data.db` lokal) |
| Media | `uploads/` di app root, permission `0755` |
| Paket upload | `deploy/asatech-cpanel.zip` |

Environment di cPanel:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
EMDASH_ENCRYPTION_KEY=<kunci produksi, lihat deploy/env-cpanel.txt>
EMDASH_SITE_URL=https://securesystem.id
```

`PORT`, `VERCEL`, `DATABASE_URL`, `S3_*`, dan `REDIS_URL` tidak diisi.

Catatan DNS: domain sudah di-map di cPanel (document root `/securesystem.id`),
tetapi zone DNS baru disajikan setelah status domain di registrar bersih
(bukan `clientHold`). Selama status itu belum dicabut, AutoSSL dan passkey
admin tidak bisa diselesaikan. Ini di luar jangkauan kode aplikasi.

Verifikasi setelah aplikasi berjalan:

```bash
npm run verify:deploy -- https://securesystem.id
# untuk menguji instance lokal tanpa DNS:
node scripts/verify-deploy.mjs http://127.0.0.1:4399 --skip-dns
```

Skrip mencetak PASS/FAIL untuk A record, nameserver, sertifikat HTTPS, halaman
utama, lima header keamanan, `sitemap.xml`, `robots.txt`, redirect admin, dan
halaman setup admin. Exit code `1` jika ada yang gagal.

