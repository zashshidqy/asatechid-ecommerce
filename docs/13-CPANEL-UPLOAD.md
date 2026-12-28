# 13 — Cara Upload ke cPanel (Panduan Langkah demi Langkah)

Panduan ini ditulis untuk diikuti sambil membuka cPanel, tanpa perlu paham
kode. Setiap langkah menyebutkan apa yang diklik, apa yang diisi, dan apa
yang harus terlihat setelahnya.

Target akhir: `https://securesystem.id` menampilkan situs ASATECHID (bukan
halaman placeholder DomaiNesia), dan admin bisa dibuka di
`https://securesystem.id/_emdash/admin`.

---

## 0. Posisi Anda sekarang (update 2026-12-23)

| Hal | Status |
|---|---|
| Domain `securesystem.id` | ✅ Aktif, mengarah ke `36.50.77.147` |
| Sertifikat HTTPS | ✅ Aktif (halaman dibuka dengan `https://`) |
| Halaman di domain | ✅ Sudah dilayani aplikasi Node (wizard setup EmDash), bukan placeholder DomaiNesia |
| Akun cPanel | `securesy` - home directory `/home/securesy`, IP `36.50.77.147` |
| Folder app di server | ✅ `/home/securesy/asatech-app` (source, `dist/`, `data.db`, `uploads/`, `node_modules/`) |
| Node.js App di cPanel | ✅ Node 24, root `asatech-app`, startup `app.js`, URL `securesystem.id` |
| Dependency & build | ✅ Terpasang; build ulang bersih sukses (`ROOT=200`, `ADMIN=302`) |
| Sisa langkah | Setup admin & import konten selesai - restart, cek tampilan/hero, lalu `npm run verify:deploy -- https://securesystem.id` |

Karena itu, urutan yang masih perlu dikerjakan: **selesaikan install
dependency → restart → pastikan domain masuk ke aplikasi Node → verifikasi.**

---

## 1. Yang Anda butuhkan

- File **`deploy/asatech-cpanel.zip`** (13,6 MB) di komputer Anda.
- Login cPanel DomaiNesia (akun `securesy`, home directory `/home/securesy`).
- Browser (Chrome/Edge/Firefox).
- Waktu ± 15–30 menit.

Isi zip (sudah final, tidak perlu build ulang):

| Di dalam zip | Fungsinya |
|---|---|
| `app.js` | File yang dijalankan Passenger untuk menyalakan aplikasi |
| `dist/` | Hasil build situs (HTML/JS/CSS/server) |
| `src/`, `public/`, `seed/`, `scripts/` | Sumber & aset proyek |
| `package.json`, `package-lock.json` | Daftar dependency yang dipasang server |
| `astro.config.mjs`, `tsconfig.json`, `emdash-env.d.ts` | Konfigurasi |
| `data.db` | Database SQLite **kosong** yang sudah dimigrasi |
| `uploads/` | Folder kosong untuk media yang diunggah nanti |

Yang **tidak** ada di zip (dan tidak boleh ditambahkan): `node_modules`
(dari Windows, tidak cocok dengan Linux), `.env`, `.git`, `data.db` lokal
(berisi admin `localhost`), `uploads/` lokal.

---

## 2. Alur singkat

```
TAHAP 1  Upload zip ke /home/securesy/asatech-app lalu Extract
TAHAP 2  cPanel > Setup Node.js App > Create Application
TAHAP 3  Isi 4 Environment Variables
TAHAP 4  Klik Run NPM Install  ->  tunggu  ->  Klik Restart
TAHAP 5  Cek di browser: https://securesystem.id
TAHAP 6  Buat passkey admin di /_emdash/admin/setup
TAHAP 7  Pindahkan konten dari lokal (emdash site export/import)
```

---

## TAHAP 1 — Upload file ke server

### 1.1 Buka File Manager
1. Login ke cPanel.
2. Klik **File Manager**.
3. Di bilah alamat atas, klik ikon **🏠 Home** sehingga Anda berada di
   `/home/securesy/`. Anda harus melihat folder seperti `public_html`,
   `asatech-app`, `logs`, dan folder domain `securesystem.id`.

### 1.2 Masuk ke folder aplikasi
1. Buka folder **`asatech-app`**.
2. Ini adalah folder aplikasi (Application root). **Jangan** taruh aplikasi di
   dalam `public_html` atau di dalam folder domain `securesystem.id`.

### 1.3 Upload zip
1. Klik **Upload** di toolbar atas.
2. Pilih file `asatech-cpanel.zip` dari komputer Anda.
3. Tunggu sampai muncul "Upload complete".
4. Klik **Go Back to /home/securesy/asatech-app**.

### 1.4 Extract
1. Klik kanan `asatech-cpanel.zip` → **Extract**.
2. Pastikan tujuan extract adalah `/home/securesy/asatech-app`.
3. Klik **Extract Files** → tunggu sampai selesai → **Close**.

### 1.5 Cek hasil extract
Kembali ke folder `asatech-app`. Yang harus terlihat langsung di situ:

```
app.js                  package.json
astro.config.mjs        package-lock.json
dist/                   scripts/
emdash-env.d.ts         seed/
public/                 src/
tsconfig.json           uploads/
data.db                 .env.example
```

**Kalau berbeda:**

| Yang Anda lihat | Yang harus dilakukan |
|---|---|
| Ada folder `asatech-cpanel/` di dalam `asatech-app/` | Buka folder itu → **Select All** → **Move** ke `/home/securesy/asatech-app` → hapus folder `asatech-cpanel` yang sudah kosong |
| File tersebar di folder lain (misalnya `public_html`) | Pindahkan semuanya ke `/home/securesy/asatech-app` |
| `package.json` tidak terlihat | Zip belum ter-extract di folder yang benar — ulangi 1.3–1.4 |

### 1.6 Hapus zip
Klik kanan `asatech-cpanel.zip` → **Delete** (hemat 13 MB). File zip tidak
dibutuhkan lagi setelah extract.

---

## TAHAP 2 — Buat aplikasi Node.js di cPanel

### 2.1 Buka menu
1. Di cPanel, cari dan klik **Setup Node.js App**.
2. Klik tombol **Create Application**.

### 2.2 Isi form

Isi persis seperti tabel ini:

| Kolom di form | Isi |
|---|---|
| **Node.js version** | `24.24.0 (recommended)` — biarkan pilihan ini |
| **Application mode** | ubah dari `Development` menjadi **`Production`** |
| **Application root** | `asatech-app` |
| **Application URL** | `securesystem.id` (pilih domain dari dropdown, jangan tambah `/`) |
| **Application startup file** | `app.js` |
| **Passenger log file** | `/home/securesy/logs/passenger.log` |

> Pastikan folder `/home/securesy/logs/` sudah ada. Kalau belum, buat dulu di
> File Manager (di Home → **+ Folder** → nama `logs`).

### 2.3 Simpan
Klik **Create Application**.

### 2.4 Pastikan berhasil

Setelah dibuat, halaman akan menampilkan panel aplikasi dengan:
- ringkasan **Application root** = `/home/securesy/asatech-app`,
- bagian **Environment variables**,
- tombol **Run NPM Install** dan **Restart**.

Kalau **Run NPM Install** muncul dengan pesan *"package.json file is required"*,
berarti isi `asatech-app` belum benar — ulangi Tahap 1.5.

---

## TAHAP 3 — Isi Environment Variables

Masih di halaman aplikasi yang sama, cari bagian **Environment variables**.

1. Klik **ADD VARIABLE**.
2. Isi kolom **Name** dan **Value** sesuai tabel.
3. Klik **DONE** pada baris itu.
4. Ulangi untuk semua baris yang diperlukan.

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `127.0.0.1` |
| `EMDASH_ENCRYPTION_KEY` | nilai dari file `deploy/env-cpanel.txt` (baris `EMDASH_ENCRYPTION_KEY=...`) |
| `EMDASH_SITE_URL` | `https://securesystem.id` |
| `INQUIRY_WHATSAPP_NUMBER` | nomor WhatsApp format internasional dari `.env` lokal (mis. `+62 8xx...`, tanpa awalan `0`) |
| `INQUIRY_EMAIL` | email kontak dari `.env` lokal |
| `DATABASE_URL` | connection string PostgreSQL custom: `postgresql://USER:PASSWORD@HOST:5432/DATABASE` (dari menu PostgreSQL Databases) |
| `SESSION_SECRET` | string acak minimal 32 karakter untuk sesi admin custom |
| `SITE_URL` | `https://securesystem.id` |
| `DATABASE_POOL_MAX` | `3` (opsional, dibatasi 1-5) |

Dua variabel `INQUIRY_*` bersifat opsional tetapi diperlukan agar CTA WhatsApp/email dan halaman kontak aktif; tanpa keduanya tombol tampil nonaktif "Kanal kontak belum tersedia". Empat variabel `DATABASE_URL`, `SESSION_SECRET`, `SITE_URL`, dan `DATABASE_POOL_MAX` (opsional) dibutuhkan oleh backend custom (auth/admin/API); sementara route publik masih memakai EmDash + SQLite `data.db`. Setelah menambah/mengubah nilainya, klik **Restart** aplikasi, lalu terapkan migration custom `npm run db:migrate` lewat Terminal cPanel dengan `DATABASE_URL` tersedia.

Cara menyalin kunci enkripsi dengan aman:

1. Buka `deploy/env-cpanel.txt` di komputer Anda dengan Notepad.
2. Salin **hanya nilainya** (diawali `emdash_enc_v1_`, panjang 65 karakter).
3. Tempel ke kolom **Value**. Pastikan tidak ada spasi di awal/akhir.

Aturan yang mudah salah:

- Nama variabel **huruf besar semua** dan pakai garis bawah.
- `EMDASH_SITE_URL` harus `https://securesystem.id` — ada `https://`, tanpa
  garis miring di akhir.
- Kalau `NODE_ENV` sudah ada otomatis dari mode Production, **jangan
  diduplikasi** — cukup pastikan nilainya `production`.
- **Jangan** menambahkan `PORT`, `VERCEL`, `S3_*`, atau `REDIS_URL`.

---

## TAHAP 4 — Install dependency lalu Restart

### 4.1 Run NPM Install
1. Klik **Run NPM Install**.
2. Tunggu 3–10 menit. Server sedang mengunduh semua dependency Linux.
3. Jangan menutup halaman.

Tanda berhasil: tidak ada dialog merah, dan di File Manager folder
`node_modules` berubah dari 55 bytes menjadi **ratusan MB** (klik **Reload**).

### 4.2 Restart
1. Klik **Restart**.
2. cPanel biasanya menampilkan pesan: *"The application restart is requested
   through restart.txt and applies on the next request..."* — **ini normal**.
   Restart baru dijalankan saat ada kunjungan ke domain.
3. Buka `https://securesystem.id` di browser (lihat Tahap 5). Kunjungan itu
   yang mengeksekusi restart.

---

## TAHAP 5 — Cek hasil di browser

Buka alamat berikut satu per satu. Bandingkan dengan hasil yang diharapkan:

| Alamat | Seharusnya |
|---|---|
| `https://securesystem.id/` | Halaman depan situs ASATECHID (hero carousel, produk) — **bukan** tulisan "Hosted by DomaiNesia" |
| `https://securesystem.id/sitemap.xml` | Daftar URL halaman (XML) |
| `https://securesystem.id/robots.txt` | Teks aturan crawler |
| `https://securesystem.id/_emdash/admin` | Pindah otomatis ke halaman login admin |
| `https://securesystem.id/_emdash/admin/setup` | Halaman pembuatan akun admin pertama |

Kalau masih muncul **"Hosted by DomaiNesia - Your website is ready to be
launched"**, berarti domain masih dilayani file placeholder dari folder
`securesystem.id`, belum lewat aplikasi Node. Periksa: Application URL di
Setup Node.js App harus `securesystem.id`, lalu klik Restart dan buka lagi
domainnya.

### Cek otomatis (opsional, dari komputer Anda)

Di folder proyek, jalankan:

```powershell
npm run verify:deploy -- https://securesystem.id
```

Skrip memeriksa 13 hal (DNS, nameserver, HTTPS, halaman utama, 5 header
keamanan, sitemap, robots, redirect admin, halaman setup admin). Target:
**13/13 PASS** dan tulisan "Deployment sehat."

---

## TAHAP 6 — Buat akun admin

1. Buka `https://securesystem.id/_emdash/admin/setup`.
2. Daftarkan admin pertama menggunakan **passkey** (Windows Hello, Touch ID,
   atau kunci keamanan).
3. Passkey ini terikat ke domain `securesystem.id` lewat HTTPS. Akun admin
   dari `localhost` tidak bisa dipakai di sini dan sebaliknya.

> Login admin hanya bekerja lewat `https://`. Jangan buka admin lewat `http://`
> atau lewat IP.

---

## TAHAP 7 — Pindahkan konten dari lokal

Jalankan dari komputer lokal (bukan dari cPanel). Pastikan dev server lokal (`npm run dev`) berjalan dan situs produksi belum berisi konten aktif (lihat Troubleshooting I bila muncul `This site already has content`).

```bash
npx emdash site export --url=http://localhost:4321 --output=asatech-site.emdash
npx emdash login --url=https://securesystem.id
npx emdash site import asatech-site.emdash --url=https://securesystem.id --analyze
npx emdash site import asatech-site.emdash --url=https://securesystem.id --plan=<DIGEST> --confirm
```

Opsi `--analyze` yang berguna: `--use-target-title --use-target-tagline` (mempertahankan judul/tagline situs target) dan `--map-principal=dev@emdash.local=<email-admin-produksi>` (memetakan author konten ke admin produksi).

Setelah import:

1. Di server jalankan `touch ~/asatech-app/tmp/restart.txt` agar cache schema/redirect dimuat ulang.
2. Paket export sudah membawa media (mis. 24 file, 2.5 MiB), tetapi cek Admin → **Collections → hero_slides**: pastikan gambar hero 1920×1080 untuk tiap slide dan perbaiki bila resolusinya kurang.
3. Uji: edit satu produk → **Publish** → klik **Restart** di cPanel → buka halaman produk, pastikan perubahan dan gambar tetap ada.

---

## TAHAP 8 — Deploy ulang nanti (setelah ada perubahan kode)

Di komputer lokal:

```powershell
npm run build
# lalu upload ulang dist/ (dan src/ bila berubah), atau buat zip baru
```

Di server (File Manager):

1. **Backup** dulu: salin `data.db` dan folder `uploads/` ke folder lain.
2. Timpa folder `dist/` (dan file sumber yang berubah).
3. **Jangan menimpa `data.db` dan `uploads/`** — keduanya berisi data produksi.
4. Kalau `package.json`/`package-lock.json` berubah: klik **Run NPM Install**.
5. Klik **Restart**, lalu buka domain dan jalankan `npm run verify:deploy`.

---

## Troubleshooting — "Kalau muncul pesan ini, lakukan ini"

### A. "package.json file is required. Add package.json file to run npm install"
`package.json` tidak ada di Application root.
→ Buka File Manager `/home/securesy/asatech-app`, pastikan `package.json`
terlihat langsung di situ. Kalau ada di subfolder, pindahkan isinya ke atas.

### B. "An error occured during installation of modules. Web application is inaccessible by its address http://securesystem.id/"
Dialog ini muncul kalau `npm install` gagal **atau** cPanel gagal menghubungi
domain setelah install. Cara memisahkan keduanya:
→ Buka File Manager, klik **Reload**, lihat ukuran `node_modules`.
- Ukuran **ratusan MB** → install sebenarnya sukses; masalahnya hanya cek
  domain. Pastikan domain bisa dibuka lewat HTTPS, lalu Restart.
- Tetap **55 bytes** → install memang gagal. Lihat huruf C.

### C. npm install gagal terus (node_modules tetap kosong)
Ambil pesan error aslinya lewat salah satu cara:

**Cara 1 — Terminal** (cPanel → Advanced → Terminal, kalau tersedia):
```bash
source ~/.bash_profile
cd ~/asatech-app
df -h .
rm -rf node_modules
npm install --omit=dev --no-audit --no-fund 2>&1 | tail -50
```
Baca 50 baris terakhir:
- `ENOSPC` atau disk 100% → ruang habis.
- `Killed` → RAM habis (paket 1 GB).
- `ETIMEDOUT` / `EAI_AGAIN` / `ECONNRESET` → jaringan ke registry npm.
- `ERESOLVE` → konflik versi dependency.

**Cara 2 — Cron** (kalau tidak ada Terminal):
1. Buat file `/home/securesy/asatech-app/npm-debug.sh` di File Manager dengan isi:

   ```bash
   #!/bin/bash
   source ~/.bash_profile 2>/dev/null
   cd /home/securesy/asatech-app || exit 1
   {
     date; whoami; node -v; npm -v; df -h .
     rm -rf node_modules
     npm install --omit=dev --no-audit --no-fund 2>&1 | tail -70
     du -sh node_modules 2>/dev/null
   } > /home/securesy/asatech-app/npm-debug.log 2>&1
   ```

2. cPanel → **Cron Jobs** → **Add New Cron Job** → pilih **Once Per Minute**
   → Command: `bash /home/securesy/asatech-app/npm-debug.sh` → simpan.
3. Tunggu 2–5 menit → buka `npm-debug.log` di File Manager → baca isinya.
4. **Hapus cron job** dan `npm-debug.sh` setelah selesai.

**Kalau penyebabnya RAM (paket 1 GB):**
- Tambahkan Environment Variable sementara `NODE_OPTIONS` = `--max-old-space-size=512`,
  lalu jalankan **Run NPM Install** lagi. Setelah install berhasil, **hapus**
  variabel itu.
- Solusi permanen: pakai paket dengan RAM 2 GB (DomaiNesia **Cirrus 2GB**:
  2 core, 2 GB RAM, 40 GB SSD, SSH, Redis, harga Rp112.500/bulan).

### D. `/home/securesy/logs/passenger.log` tidak ada
Aplikasi belum pernah dijalankan Passenger. Biasanya karena dependency belum
terpasang (lihat C). Pastikan folder `logs/` ada dan path log di aplikasi
benar.

### E. Masih tampil halaman placeholder DomaiNesia
Request belum masuk ke Passenger.
→ Pastikan di **Setup Node.js App**, **Application URL** = `securesystem.id`,
lalu **Restart** dan buka domain. Pastikan juga tidak ada `index.html`
placeholder di dalam `public_html`.

### F. Domain tidak bisa dibuka sama sekali
- Cek DNS: `Resolve-DnsName securesystem.id -Type A` → harus keluar IP hosting.
- Kalau NXDOMAIN → status domain di registrar (`clientHold`); hubungi DomaiNesia.
- Kalau SERVFAIL di semua nameserver DomaiNesia → zone DNS belum dibuat;
  minta support me-reload/membuat ulang zone.
- SSL: cPanel → **SSL/TLS Status** → **Run AutoSSL**.

### G. Halaman 502 atau error saat start
Baca `logs/passenger.log`. Penyebab umum:
- `Cannot find module './dist/server/entry.mjs'` → folder `dist/` tidak ada.
- `Cannot find module ...` dependency → jalankan ulang **Run NPM Install**.
- `EACCES` pada `data.db`/`uploads` → atur permission `0755`/`0644`.

### H. Setup admin gagal "Failed to apply seed" (`SEED_ERROR: Relation "products_brand" not found`)
Seed lama belum mendeklarasikan relasi `products_brand`, sehingga pembuatan schema situs baru berhenti di tengah. Perbaikannya sudah ada di `seed/seed.json` repo (ADR-049). Perbarui file di server lalu build ulang:

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd ~/asatech-app
curl -fsSL https://raw.githubusercontent.com/zashshidqy/asatechid-ecommerce/main/seed/seed.json -o seed/seed.json
npm run build
touch tmp/restart.txt
```

Muat ulang `https://securesystem.id/_emdash/admin/setup`, isi form, lalu klik **Lanjutkan →**. Database parsial yang tertinggal tidak perlu dihapus; auto-seed saat start akan melengkapi koleksi dan relasi yang belum ada. Jangan menimpa `data.db` atau `uploads/`.

### I. Import gagal "This site already has content" (`TRANSFER_TARGET_NOT_EMPTY`)
Importer EmDash menolak target yang masih punya baris di tabel yang dianggap konten. Situs baru dari seed masih menyisakan:
- `_emdash_relations` (3 relasi seed)
- `_emdash_redirects` (1 redirect DEMO `/posts/welcome`)

Backup `data.db` lalu kosongkan dua tabel itu di server (admin/passkey, opsi, dan koleksi tidak disentuh):

```bash
source /home/securesy/nodevenv/asatech-app/24/bin/activate
cd ~/asatech-app
mkdir -p ~/backup-db && cp -a data.db* ~/backup-db/

node --input-type=module -e "import { DatabaseSync } from 'node:sqlite'; const db = new DatabaseSync('./data.db'); db.exec('DELETE FROM _emdash_relations; DELETE FROM _emdash_redirects;'); console.log('relations=', db.prepare('select count(*) c from _emdash_relations').get().c, 'redirects=', db.prepare('select count(*) c from _emdash_redirects').get().c); db.close();"
```

Setelah `relations= 0 redirects= 0`, ulangi `emdash site import ... --analyze` lalu `--confirm` dengan plan digest baru. Setelah selesai jalankan `touch ~/asatech-app/tmp/restart.txt`.

---

## Alternatif — deploy lewat GitHub dari Terminal

Repo GitHub: `https://github.com/zashshidqy/asatechid-ecommerce` (branch `main`).
Karena repo publik, clone tidak perlu login. Jangan pernah commit `.env`,
`deploy/`, `data.db`, atau `uploads/` (semua sudah di-ignore).

Di cPanel → **Advanced → Terminal** (atau SSH `securesy@36.50.77.147`):

```bash
source ~/.bash_profile
node -v

cd ~
# kalau sudah ada folder lama tanpa data produksi:
[ -d asatech-app ] && mv asatech-app asatech-app.old
git clone https://github.com/zashshidqy/asatechid-ecommerce.git asatech-app
cd asatech-app

npm ci --omit=dev --no-audit --no-fund

# build (butuh RAM; kalau paket 1 GB berisiko OOM)
npm run build

# database kosong baru (tidak ada di repo)
npx emdash migrate --from-config --check
npx emdash migrate --from-config --expected-target-fingerprint=<DIGEST_DARI_OUTPUT>

mkdir -p uploads logs tmp
ls -la dist/server/entry.mjs data.db app.js
```

Lalu di cPanel UI: buat **Setup Node.js App** (Node 24, Production, root
`asatech-app`, URL `securesystem.id`, startup `app.js`, log
`/home/securesy/logs/passenger.log`), isi 4 Environment Variables, lalu:

```bash
mkdir -p ~/asatech-app/tmp && touch ~/asatech-app/tmp/restart.txt
```

Update berikutnya (backup `data.db` dan `uploads/` dulu — keduanya tidak
disentuh `git pull` karena di-ignore):

```bash
cd ~/asatech-app
git pull --ff-only
npm ci --omit=dev --no-audit --no-fund
npm run build
touch tmp/restart.txt
```

## Kamus istilah

| Istilah | Arti sederhana |
|---|---|
| **Application root** | Folder tempat aplikasi disimpan di server (`/home/securesy/asatech-app`) |
| **Startup file** | File yang dijalankan untuk menyalakan aplikasi (`app.js`) |
| **Passenger** | Program di cPanel yang menjalankan aplikasi Node dan meneruskan kunjungan domain ke aplikasi |
| **Run NPM Install** | Tombol untuk memasang semua dependency di server |
| **Restart (deferred)** | Permintaan restart yang baru berlaku saat ada kunjungan berikutnya |
| **AutoSSL** | Fitur cPanel untuk memasang sertifikat HTTPS gratis (Let's Encrypt) |
| **Passkey** | Cara login EmDash tanpa password, terikat ke domain HTTPS |
| **Placeholder DomaiNesia** | Halaman bawaan "Hosted by DomaiNesia" yang muncul kalau domain belum diarahkan ke aplikasi |

---

## Checklist akhir

- [ ] Folder `/home/securesy/asatech-app` berisi `app.js`, `package.json`, `dist/server/entry.mjs`, `data.db`, `uploads/`
- [ ] Node.js App: versi 24, mode Production, root `asatech-app`, URL `securesystem.id`, startup `app.js`
- [ ] Environment variables: `NODE_ENV`, `HOST`, `EMDASH_ENCRYPTION_KEY`, `EMDASH_SITE_URL`
- [ ] Run NPM Install berhasil (`node_modules` ratusan MB)
- [ ] Restart sudah diklik dan domain dibuka
- [ ] `https://securesystem.id/` menampilkan situs, bukan placeholder
- [ ] `npm run verify:deploy -- https://securesystem.id` → 13/13 PASS
- [ ] Admin bisa dibuat di `/_emdash/admin/setup`
- [ ] Konten sudah dimigrasi dan media hero diunggah ulang
- [ ] Setelah Restart, konten + media + session admin tetap ada
