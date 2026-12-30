# Keamanan & Privasi

Status: 2026-12-29. Arsitektur: **Astro 7 SSR + Drizzle/PostgreSQL + admin custom**. EmDash sudah dihapus dari runtime dan dependency.

Dokumen ini mencatat kontrol keamanan yang **sudah diterapkan** di kode, risiko yang masih terbuka, dan hal yang wajib dicek sebelum/ setelah rilis. Jangan menganggap dokumen ini jaminan keamanan menyeluruh.

## 1. Lingkup & model ancaman

Aset yang dilindungi:

- Akun admin custom dan sesi login (`asatech_session`).
- Database PostgreSQL (konten, user, sesi, inquiry, redirect).
- File media persisten di `MEDIA_STORAGE_DIR` (default `./media-library`).
- Secret server: `DATABASE_URL`, `SESSION_SECRET`, nilai `INQUIRY_*`, env cPanel.
- Konten draft/noindex yang belum boleh dibaca publik.
- Integritas halaman publik (XSS, clickjacking, open redirect, CSRF).

Di luar lingkup saat ini: pembayaran, order, pengiriman email server-side, object storage/CDN, dan analytics pihak ketiga.

Ancaman utama:

- Akses tidak sah ke `/admin/*` dan `/api/admin/*`.
- XSS lewat konten/admin atau parameter URL.
- CSRF pada mutasi admin/auth/inquiry.
- Clickjacking/pemuatan resource pihak ketiga.
- Penyalahgunaan login/inquiry (brute force, spam) dan spoofing IP.
- Kebocoran secret/kredensial ke repo atau log.
- Akses tidak sah ke database/backup/media.

## 2. Autentikasi & otorisasi admin

- Password di-hash dengan `@node-rs/argon2` (Argon2id). Verifikasi login memakai hash dummy saat email tidak ditemukan agar timing tetap mirip.
- Sesi dibuat acak 32 byte, disimpan di PostgreSQL sebagai HMAC-SHA256 dengan `SESSION_SECRET` (token mentah tidak disimpan di DB).
- Cookie `asatech_session`: `httpOnly`, `sameSite: strict`, `secure` pada HTTPS/`X-Forwarded-Proto: https`/`NODE_ENV=production`, `path=/`, TTL 8 jam.
- Middleware memeriksa sesi server-side untuk `/admin/*` (kecuali `/admin/login`) dan `/api/admin/*`:
  - tanpa sesi: halaman diarahkan **303** ke `/admin/login?next=...`; API mengembalikan **401**;
  - role tidak cukup: halaman/API mengembalikan **403**;
  - halaman/aksi khusus admin (mis. inquiries, settings, redirects, pages, media, konten) mewajibkan role `admin`; halaman shell tertentu boleh untuk staff aktif.
- Mutasi admin (`POST/PUT/PATCH/DELETE`) dan endpoint auth (`/api/auth/login`, `/api/auth/logout`) melewati pemeriksaan same-origin (`Origin`/`Referer`/`Sec-Fetch-Site`).
- Rate limit fixed-window in-memory **per proses** untuk login (10 percobaan/15 menit) dan inquiry (5/10 menit). IP klien di-resolve lewat `resolveClientIp`:
  - `X-Forwarded-For`/`X-Real-IP` **hanya** dipakai bila `TRUST_PROXY` truthy (`1/true/yes/on`), mengambil entri paling kanan yang valid;
  - entri paling kiri yang dikirim klien diabaikan (unit test spoofing); bila `TRUST_PROXY` mati seluruh header proxy diabaikan dan dipakai `clientAddress`;
  - selain itu memakai `clientAddress`; gagal semua menjadi `unknown`;
  - limiter tidak dibagi antar-proses/worker; Passenger multi-proses memerlukan penyimpanan bersama bila batas global dibutuhkan;
  - key disimpan sebagai hash SHA-256, bukan IP mentah.
  - Di cPanel/LiteSpeed/Passenger, aktifkan `TRUST_PROXY=true` hanya bila proxy menimpa atau menambahkan IP klien asli sebagai entri paling kanan dan aplikasi tidak dapat diakses langsung. Tanpa itu, biarkan kosong.
- Sesi kedaluwarsa dibersihkan best-effort setelah login sukses; kegagalan pembersihan tidak menggagalkan login.
- Tidak ada password default. Akun dibuat lewat `npm run admin:create` dengan env sementara.

## 3. Header keamanan

`src/middleware.ts` memasang pada semua respons (set-if-absent untuk CSP/nosniff/referrer/permissions agar kebijakan CDN lebih ketat tetap berlaku):

- `Content-Security-Policy`:
  - `default-src 'self'`, `base-uri 'self'`, `object-src 'none'`,
    `frame-ancestors 'self'`, `form-action 'self'`, `img-src 'self' data: https:`,
    `font-src 'self' data:`, `media-src 'self' https:`, `manifest-src 'self'`;
  - `style-src 'self' 'unsafe-inline'` (Astro scoped style);
  - `script-src 'self' 'nonce-...'` (nonce per request; script publik same-origin);
  - `connect-src 'self'`; hanya saat `astro dev` ditambah `'unsafe-eval'`/`ws:`/`wss:`.
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
- `X-Frame-Options: SAMEORIGIN`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains` bila request HTTPS (langsung atau `X-Forwarded-Proto: https`).
- Respons admin memakai `Cache-Control: no-store`; JSON API memakai `nosniff` dan tidak di-cache.

## 4. XSS, HTML, dan tautan

- Teks CMS di-escape oleh Astro secara default.
- Body halaman/artikel dirender lewat renderer Portable Text custom (`renderPortableTextHtml`) dengan escaping; tidak ada `innerHTML` dari input pengguna.
- JSON-LD diserialisasi dengan `safeJsonLdSerialize` (escape karakter berbahaya).
- Tautan WhatsApp memakai `target="_blank"` + `rel="noopener noreferrer"`.
- Redirect publik diambil dari tabel `redirects`; aturan validasi menolak URL berbahaya/eksternal dan middleware melewati prefix sistem (`/admin`, `/api`, `/media`, `/_astro`, `/_emdash`).
- Query string tidak dipantulkan ke HTML kecuali parameter paginasi yang di-encode dan divalidasi; offset pagination dibatasi (default maks 100.000).

## 5. Secret & data lokal

- `.env` di-gitignore; hanya `.env.example` yang dilacak.
- Secret produksi hanya di env cPanel/Passenger. `SESSION_SECRET` minimal 32 karakter; rotasi mencabut semua sesi aktif.
- `DATABASE_URL` harus URL-encoded untuk karakter khusus di password; jangan pernah ditempel ke chat/log/commit.
- `data.db*`, `uploads/`, `media-library/`, `.env`, dan dump/backup di-gitignore serta diperiksa `check:launch`.
- History Git lama masih memuat `data.db` backup: bila repo dipublikasikan, purge history dan rotasi kredensial terkait (lihat `docs/12-OPEN-DECISIONS.md`).
- Backup PostgreSQL (`pg_dump -Fc`) dan `media-library/` disimpan di luar repo, dibackup rutin, dan diuji restore.
- Log hanya mencatat error generik; tidak mencetak password, token, atau connection string.

## 6. Privasi

- Form inquiry menyimpan nama, kontak, pesan, dan produk terkait ke PostgreSQL; hanya dapat dibaca admin (`/admin/inquiries`). Honeypot dan rate limit mengurangi spam.
- Tidak ada analytics, cookie iklan, atau tracking pihak ketiga.
- Halaman error 404/500 memakai pesan generik dan `noindex, nofollow`.
- Teks kebijakan privasi final belum tersedia; jangan mengklaim kepatuhan sebelum teks resmi ditambahkan. Form hanya menyimpan data yang dikirim pengguna.
- Halaman legal resmi (`/legal`, `/privasi`, `/syarat`, `/pengiriman`, `/garansi`, `/retur`) belum tersedia dan **tidak ditautkan** dari footer/navigasi. Konten hukum resmi belum diberikan, sehingga tidak ada teks atau tautan legal yang dikarang; status dicatat di `docs/12-OPEN-DECISIONS.md`.

### Inventaris DEMO/SEED (2026-12-30)

- `seed/seed.json` — fixture pengembangan dengan 73 penanda `DEMO`; tidak dimuat oleh runtime (`src/` tidak memiliki pemanggil/loader seed) dan dipertahankan untuk referensi/migrasi.
- `public/og-default-demo.png` — fallback gambar OG/Twitter di `resolveSocialImageUrl` saat `seo.defaultOgImage` kosong; aset publik DEMO. Sebelum produksi ganti dengan aset resmi atau isi `seo.defaultOgImage` resmi. `npm run check:launch` sekarang **gagal** di mode produksi selama file ini masih ada (warning di `--staging`).
- `src/components/MediaPlaceholder.astro` — label generik `DEMO` hanya untuk entitas tanpa gambar; bukan konten produk.
- Konten produksi hanya berasal dari PostgreSQL; tidak ada script seed otomatis di runtime.

## 7. Upload & media

- File disimpan di `MEDIA_STORAGE_DIR` (default `./media-library`, persisten, di luar `dist/`).
- URL publik extensionless `/media/<base>~<ext>`; validasi nama file memakai allowlist karakter dan ekstensi lowercase, serta magic bytes untuk tipe yang didukung (`jpg/jpeg/png/webp/gif/avif`).
- Batas upload 5 MB; nama file baru memakai suffix acak; respons media memakai `X-Content-Type-Options: nosniff`, `Content-Type` eksplisit, dan cache panjang.
- Hanya admin/editor berwenang yang dapat mengunggah/menghapus media lewat API admin.
- Belum ada pemindaian malware atau CDN.

## 8. Dependensi

- Setelah EmDash dihapus, `npm audit --omit=dev` = **0 vulnerability**.
- Sisa 4 moderate hanya dev dependency `drizzle-kit` (transitif `esbuild` lama) tanpa perbaikan non-breaking per 2026-12-29.
- Override `zod`, `css-select`, `css-what`, `domutils` dipakai untuk menutup advisory transitive; tinjau ulang saat upgrade Astro.

## 9. Checklist keamanan produksi

- [ ] `SESSION_SECRET` produksi acak >= 32 karakter, disimpan di env cPanel, dan dibackup terpisah.
- [ ] `DATABASE_URL` production memakai password kuat yang sudah dirotasi bila pernah terekspos; URL-encoded.
- [ ] `SITE_URL` = origin HTTPS final (`https://securesystem.id`).
- [ ] `TRUST_PROXY=true` hanya setelah verifikasi LiteSpeed/Passenger mengisi/menambahkan IP asli di `X-Forwarded-For`.
- [ ] HTTPS aktif; HSTS dan 5 header keamanan terverifikasi pada respons nyata.
- [ ] `/admin` redirect ke login; `/api/admin/*` tanpa sesi = 401; `/_emdash/*` tidak tersedia (404).
- [ ] Media dan database berada di lokasi persisten dengan permission ketat.
- [ ] Backup PostgreSQL + media terenkripsi dan restore diuji.
- [ ] History Git bersih/diputuskan; secret production tidak pernah masuk repo.
- [ ] Data DEMO/SEED diganti data resmi; `public/og-default-demo.png` diganti aset OG resmi atau `seo.defaultOgImage` diisi; `npm run check:launch` lulus.
- [ ] `npm audit` ditinjau; sisa temuan dev didokumentasikan.
- [ ] Kebijakan privasi/kontak final tersedia setelah teks resmi disetujui.

## 10. Pelaporan insiden

Jika secret atau database diduga bocor:

1. Nonaktifkan situs/admin atau batasi akses.
2. Rotasi `SESSION_SECRET` (mencabut semua sesi), kredensial PostgreSQL, dan secret terkait.
3. Pulihkan dari backup yang bersih; periksa log akses.
4. Perbarui dependensi dan header bila penyebabnya diketahui.
5. Catat kronologi di `docs/CHANGELOG.md` tanpa menulis secret.
