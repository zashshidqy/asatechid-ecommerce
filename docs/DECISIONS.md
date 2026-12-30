# Technical Decisions (ADR ringkas)

## ADR-076 - Form produk disederhanakan tanpa menghapus data lama

**Status:** diterima (2026-12-30)

**Konteks:** Form produk menampilkan field yang redundan atau tidak dipakai publik (mata uang bebas, status stok internal, jadwal terbit, dan metadata SEO), sementara baris gambar dan multi-select produk terkait sulit dipakai di layar sempit.

**Keputusan:** Mata uang selalu dikirim `IDR`; ketersediaan memakai pilihan kanonik dengan fallback normalisasi nilai lama. Field SEO, jadwal terbit, dan status stok internal tidak ditampilkan, tetapi nilai yang sudah tersimpan dikirim ulang tanpa perubahan saat update. Baris gambar memakai kartu berpreview dan produk terkait memakai daftar checkbox (maks. 12).

**Konsekuensi:** Admin tidak dapat lagi mengubah metadata SEO/jadwal/status stok dari form produk; perubahan tersebut hanya bisa lewat data/API bila diperlukan. Nilai lama tetap aman saat edit melalui UI.

## ADR-075 - Aset OG DEMO adalah blocker produksi; konten legal tidak dikarang

**Status:** diterima (2026-12-30)

**Konteks:** `public/og-default-demo.png` masih dipakai sebagai fallback gambar OG/Twitter, dan teks halaman legal/privasi resmi belum tersedia. Membiarkan aset DEMO di produksi atau mengarang teks hukum melanggar aturan proyek.

**Keputusan:** `scripts/launch-check.ts` memperlakukan `public/og-default-demo.png` sebagai blocker pada mode produksi (warning pada `--staging`). Halaman legal/privasi tidak dibuat dan tidak ditautkan sampai teks resmi tersedia; statusnya dicatat di `docs/12-OPEN-DECISIONS.md`. `seed/seed.json` tetap dipertahankan sebagai fixture pengembangan karena tidak dimuat oleh runtime.

**Konsekuensi:** `npm run check:launch` produksi gagal sampai aset OG resmi diganti atau `seo.defaultOgImage` diisi. Publikasi halaman legal menunggu konten resmi pemilik.

## ADR-072 - Homepage dan `/about` harus aman tanpa PostgreSQL

**Status:** diterima (2026-12-30)

**Konteks:** Homepage sebelumnya dapat gagal saat query konten melempar dan tidak memiliki `<h1>` bila semua hero tidak aktif. `/about` bergantung pada catch-all page sehingga menjadi 404 tanpa DB.

**Keputusan:** Tangkap kegagalan batch query homepage, render fallback hero dengan satu `<h1>`, dan sediakan `/about` eksplisit yang memakai konten DB bila tersedia atau state kosong non-fabrikasi.

**Konsekuensi:** Situs tetap memiliki struktur metadata dan heading dasar saat DB belum tersedia; konten resmi tetap wajib diisi lewat admin.

## ADR-073 - Audit route legacy bersifat konfiguratif

**Status:** diterima (2026-12-30)

**Konteks:** `scripts/site-audit.mjs` memaksa asumsi seed `/posts/welcome` walau route itu bukan route publik wajib.

**Keputusan:** Hapus asumsi tersebut. Route legacy hanya diperiksa bila path dicantumkan dalam `SITE_AUDIT_LEGACY_ROUTES`.

**Konsekuensi:** Audit tidak menghasilkan warning untuk route historis yang memang sudah dipensiunkan.

## ADR-074 - Prefix `/_emdash/*` retired dan unavailable

**Status:** diterima (2026-12-30)

**Konteks:** Runtime custom tidak memakai route CMS lama, tetapi request prefix lama masih dapat mencapai resolver publik.

**Keputusan:** Middleware mengembalikan 404 sebelum auth, redirect, atau rendering untuk `/_emdash` dan turunannya. Kode client publik tidak lagi mencari selector legacy.

**Konsekuensi:** URL lama tidak dipulihkan. Importer, migration, test fixture, dan catatan historis tetap ada untuk kebutuhan migrasi/data.

## ADR-071 - Field gambar admin memilih dari Pustaka media

**Status:** diterima (2026-12-30)

**Konteks:** URL gambar manual rawan salah dan tidak konsisten dengan media persisten server.

**Keputusan:** Semua field gambar admin memakai dialog yang membaca `/api/admin/media` dan mengisi URL media terpilih. Input URL dibuat read-only; unggah tetap dilakukan lewat `/admin/media`.

**Konsekuensi:** Pengguna harus mengunggah gambar terlebih dahulu ke Pustaka media. URL eksternal tidak lagi dapat dimasukkan dari form admin.

## ADR-070 - Semua collection editor memakai route page terpisah

**Status:** diterima (2026-12-30)

**Konteks:** Form tambah/edit panjang tidak boleh berada di halaman list atau panel samping.

**Keputusan:** Produk, artikel, hero, CCTV, kategori, brand, tag, dan penulis memakai route `/admin/<collection>/new` untuk tambah serta `/admin/<collection>/<id>` untuk edit. Halaman editor menyediakan tombol kembali ke list. API dan validasi existing tetap dipakai.

**Konsekuensi:** Deep-link editor dan browser back bekerja lebih jelas. Route editor memakai client-side API fetch untuk memuat item edit.

## ADR-069 - Dashboard admin memakai visual teal referensi tanpa data fiktif

**Status:** diterima (2026-12-30)

**Konteks:** Referensi UI memakai sidebar teal, latar biru muda, KPI cards, donut, bar list, dan chart trend.

**Keputusan:** Terapkan pola visual tersebut pada dashboard custom. Komponen visual hanya memakai statistik PostgreSQL yang sudah tersedia. Chart trend bersifat visual ringkasan, bukan histori, sampai repository menyediakan data time-series nyata.

**Konsekuensi:** Dashboard kini lebih dekat dengan referensi, tetapi label dan metrik tetap mengikuti domain katalog ASATECHID. Data historis tidak boleh diarang.

## ADR-068 - Editor collection memakai workspace fokus pada halaman list

**Status:** diterima (2026-12-30)

**Konteks:** Form create/edit collection panjang berada di aside sempit sehingga sulit dipindai dan diisi.

**Keputusan:** Tombol tambah dan edit mengaktifkan mode `is-editing` pada halaman collection yang sama. Daftar disembunyikan, editor memakai lebar maksimum 980px, form grid dua kolom pada desktop, dan tombol batal kembali ke daftar. Mobile tetap satu kolom.

**Konsekuensi:** URL tidak berubah dan backend/API tetap sama. Route editor terpisah dapat ditambahkan bila browser back/deep-link ke draft menjadi kebutuhan nyata.

## ADR-067 - TRUST_PROXY opt-in, batas offset pagination, dan housekeeping sesi

**Status:** diterima (2026-12-29)

**Konteks:** Di belakang LiteSpeed/Passenger, `clientAddress` bisa berupa alamat proxy bersama sehingga bucket rate limit global dan rentan lockout; sebaliknya mempercayai `X-Forwarded-For` mentah saat aplikasi dapat diakses langsung memungkinkan spoofing. Offset pagination tanpa batas atas dapat memicu query mahal. `deleteExpiredSessions` sudah ada tetapi belum dipanggil.

**Keputusan:**
- `resolveClientIp` (`src/lib/security/client-ip.ts`) hanya membaca `X-Forwarded-For`/`X-Real-IP` bila `TRUST_PROXY` bernilai truthy (`1/true/yes/on`), mengambil entri paling kanan yang valid, lalu fallback ke `clientAddress` atau `unknown`. Login dan inquiry memakai helper ini dengan hash SHA-256.
- `normalizePagination` membatasi offset maksimum default 100.000 (`defaults.maxOffset` dapat menimpa) selain batas `limit` yang sudah ada.
- Login sukses memanggil `deleteExpiredSessions()` secara best-effort; kegagalan pembersihan hanya dilog dan tidak menggagalkan login.
- Dry-run importer mencetak ringkasan published/total dan edge relasi yang cocok/tidak cocok tanpa menulis database.

**Konsekuensi:**
- Produksi cPanel sebaiknya menyetel `TRUST_PROXY=true` setelah verifikasi header proxy; tanpa itu semua klien berbagi bucket IP proxy.
- Rate limiter tetap in-memory per proses; multi-proses membutuhkan penyimpanan bersama (belum dipilih).
- Traffic tinggi tetap memerlukan cron housekeeping sesi terpisah.

## ADR-066 - EmDash dihapus; trafik publik/admin sepenuhnya custom

**Status:** diterima (2026-12-29)

**Konteks:** Seluruh route publik, admin, auth, media, settings, redirect, inquiry, sitemap, dan robots sudah memiliki implementasi custom di Astro + Drizzle/PostgreSQL. EmDash masih tersisa sebagai dependency, integrasi `astro.config.mjs`, live config, plugin SEO Review, dan fallback halaman legacy. Keberadaannya menambah 400+ paket, advisory runtime, warning bundle, dan risiko route lama terbuka.

**Keputusan:**
- Hapus dependency `emdash`, `@emdash-cms/blocks`, `@astrojs/react`, `react`, `react-dom`, `@astrojs/vercel`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, dan `ioredis`; `astro.config.mjs` hanya memakai adapter `@astrojs/node` standalone.
- Hapus `src/live.config.ts`, `emdash-env.d.ts`, `src/plugins/seo-review/`, `src/utils/site-identity.ts`, `src/lib/seo-review/review.ts`, `src/components/PortableBlock.astro`, dan fallback legacy pada `src/pages/[slug].astro`. Halaman custom non-ada/draft/terjadwal langsung 404.
- Google Sitemap/robots memakai route file Astro custom (`src/pages/sitemap.xml.ts`, `robots.txt.ts`) yang membaca konten published dari PostgreSQL.
- Data historis `data.db`/`uploads/` tetap disimpan di luar runtime sebagai sumber/backup importer.
- Override `css-select`, `css-what`, dan `domutils` untuk menutup advisory transitive Astro; sisa 4 moderate hanya dev dependency `drizzle-kit`.

**Konsekuensi:**
- Route `/_emdash/*` tidak lagi tersedia; admin hanya `/admin/*`. Prefix `/_emdash` tetap diblokir dari redirect/robots sebagai sisa defensif.
- Tidak ada fallback EmDash untuk halaman yang belum diimpor; semua konten publik wajib ada di PostgreSQL.
- Vercel/S3/Redis tidak lagi menjadi target deployment; produksi berjalan di cPanel Node + PostgreSQL + `media-library/` persisten.

## ADR-065 - EmDash resync maps taxonomy, relations, bylines, and normalizes CCTV items

**Status:** diterima sementara (2026-12-29)

- `scripts/import-emdash.ts` is now an explicit resync: `--apply` upserts rows by source ID and replaces product images, post tags, and related edges for imported entities. It will overwrite admin edits to imported fields on the next run; document/avoid running it after editing those records in admin.
- Taxonomy kind is derived from `_emdash_taxonomy_defs`/`taxonomies.name`/usage: `tag` terms go to `tags`, product categories to `categories.kind=product`, post categories to `categories.kind=post`. Old wrongly imported tag rows in `categories` are removed.
- Relations are read from `_emdash_relations` + `_emdash_content_references`: product→brand fills `products.brand_id`, related products/posts fill `product_related`/`post_related` in `sort_order`.
- Post authors come from `_emdash_bylines` + `_emdash_content_bylines` (fallback `primary_byline_id`), with `role_label` mapped to `author_role`.
- `cctv_packages.items` repeater objects (`{ item }`) are normalized to `string[]`; legacy objects already stored in PostgreSQL are also normalized on read. Collection names accept both `products`/`posts` and `ec_products`/`ec_posts`.
- Media references accept raw IDs, JSON objects/strings, and external URLs. Legacy `/media/<file>.<ext>` URLs already in PostgreSQL are rewritten to canonical extensionless URLs during apply.

## ADR-064 - Public media URLs are extensionless (`/media/<base>~<ext>`)

**Status:** diterima (2026-12-29)

**Konteks:** Production LiteSpeed/DomaiNesia intercepts requests ending in an image extension before they reach Node, so `/media/<file>.<ext>` returned 404 from CDN/cache even though files exist in `media-library/`.

**Keputusan:**
- Physical files stay in `MEDIA_STORAGE_DIR` as `<base>.<ext>`.
- Public URLs use `/media/<base>~<ext>` via `mediaUrlForName`; `resolveMediaFileName`/route `/media/[filename]` maps tokens back to `<base>.<ext>` and still accepts legacy full names for direct/Node access.
- `jpeg` is accepted as a supported extension next to `jpg`.
- Media base names may contain uppercase letters (EmDash ULIDs such as `01M83BH46F01D6J2HKM7GMA7WC.png`); extensions must be lowercase. This lets imported media files be served/listed without renaming physical files.
- Existing PostgreSQL rows with legacy `/media/<file>.<ext>` URLs are migrated with `canonicalMediaUrl` (importer apply step); external URLs are untouched.

**Konsekuensi:** Cache/CDN rules must treat `/media/*` extensionless URLs as dynamic or proxy to Node. Old links ending in `.jpg`/`.png` remain intercepted by LiteSpeed until content URLs are resynced; no physical media is renamed.

## ADR-063 - EmDash import is explicit, read-only by default, and preserves source

**Status:** diterima sementara (2026-12-28)

- `scripts/import-emdash.ts` reads EmDash SQLite using Node `node:sqlite`; no EmDash internal table is modified.
- Default command is dry-run. Write mode requires explicit `--apply` and `DATABASE_URL`; source `data.db` gets a timestamped sibling backup before PostgreSQL writes.
- Only custom schema fields with direct mappings are imported. Unsupported relations/fields stay out of scope rather than being guessed.
- Media copies from configured `uploads/` to `MEDIA_STORAGE_DIR` and stores same-origin canonical `/media/<base>~<ext>` URLs (ADR-064); missing media does not fabricate URLs.
- Local source currently has zero custom content rows, so production import still requires cPanel source inspection and dry-run review.
- Production first apply (2026-12-28) imported rows but missed relations/taxonomy/items mapping; ADR-065 resync fixes that mapping and requires a follow-up `--apply` after backup.


## ADR-062 - Public content routes use custom repositories with safe empty state

**Status:** diterima sementara (2026-12-28)

- Public product, post, taxonomy, homepage, showcase, and search routes read published rows through existing Drizzle repositories.
- Detail bodies render through `renderPortableTextHtml`; article headings use `annotateHeadings`; unknown Portable Text blocks remain skipped safely.
- Search uses server-rendered `/search` plus bounded `GET /api/search`; no client inline script or EmDash LiveSearch remains.
- Missing/unconfigured PostgreSQL returns empty/404 states for migrated routes instead of reading stale SQLite content. Data import must happen before production cutover.
- EmDash remains installed for admin/runtime compatibility until migration audit, import, sitemap/robots, launch checks, and production verification finish.


## ADR-061 - Public listing slice uses custom PostgreSQL rows and structural card mappers

**Status:** diterima sementara (2026-12-28)

- Public product/post listings use existing Drizzle repositories, published visibility SQL, and offset pagination.
- Card components receive small structural view models from `src/utils/public-mappers.ts`; no EmDash entry shape or image optimizer remains in these components.
- Public image URLs render as ordinary same-origin `<img>` URLs. Custom `/media/*` remains source for new uploads; old EmDash media migration stays separate.
- This slice does not change detail routes, taxonomy filters, homepage data, or import/cutover policy.


## ADR-060 - Media library custom berbasis file persisten di `/media` tanpa tabel database

**Status:** diterima (2026-12-28)

**Konteks:** Pengganti `/_emdash/api/media/file/*` diperlukan agar admin custom dapat mengunggah gambar tanpa bergantung pada EmDash. Menambah tabel media berarti migrasi database production baru, sedangkan kebutuhan saat ini hanya menyimpan gambar dan menghasilkan URL publik yang stabil.

**Keputusan:**
- File disimpan di direktori persisten `media-library/` (dapat diubah lewat `MEDIA_STORAGE_DIR`), terpisah dari `uploads/` EmDash, dan diabaikan git. Nama file hasil `<slug-ascii>-<16 hex>.<ext>` sehingga tidak pernah memakai nama dari klien secara langsung.
- Tipe file ditentukan dari magic bytes (JPG, PNG, WebP, GIF, AVIF); SVG, HTML, teks, dan format lain ditolak meskipun `Content-Type`/ekstensi klien mengaku gambar. Ukuran maksimal 5 MB dan body multipart dibatasi secara streaming (`readLimitedFormData`, allowance 64 KB untuk overhead multipart).
- API admin: `GET /api/admin/media` (pagination limit default 24, maks 100), `POST /api/admin/media` (multipart field `file`), `DELETE /api/admin/media/[name]`; semuanya hanya role `admin`, error generik, `no-store`. Daftar dibaca dari direktori dan diurutkan berdasarkan `mtime` terbaru.
- Route publik `GET/HEAD /media/[filename]` memvalidasi nama dengan allowlist ketat (huruf kecil/angka/`.`/`_`/`-`, ekstensi gambar didukung, tanpa `..`/slash/backslash), mengembalikan `Content-Type` dari ekstensi tervalidasi, `X-Content-Type-Options: nosniff`, `Cache-Control: public, max-age=31536000, immutable`, dan `Cross-Origin-Resource-Policy: same-origin`.

**Konsekuensi:**
- Tidak ada tabel/relasi media di database; metadata hanya `size`/`mtime` dari filesystem, tidak ada alt text, judul, folder, atau pelacakan penggunaan. Menghapus file yang masih dipakai konten akan membuat URL 404 (UI menampilkan konfirmasi).
- Direktori `media-library/` wajib dipersistenkan dan di-backup di cPanel; tanpa itu file hilang saat redeploy.
- Daftar media membaca seluruh isi direktori per request; cukup untuk skala kecil, perlu indeks/cache bila jumlah file besar.
- Belum ada integrasi dengan field media EmDash atau pembersihan file yatim; file yang diunggah harus disalin URL-nya ke field gambar konten secara manual.

## ADR-059 - Admin custom memakai shell sendiri dan API JSON koleksi ber-guard admin

**Status:** diterima (2026-12-28)

**Konteks:** Admin custom yang ada baru mencakup login, dashboard, inquiry, settings, redirect, dan halaman. Pemilik meminta UI dan fitur admin custom mirip EmDash agar seluruh konten dapat dikelola tanpa panel `/_emdash/admin`, sementara route publik masih berjalan di EmDash dan belum ada PostgreSQL lokal untuk uji integrasi.

**Keputusan:**
- Shell bersama `AdminLayout.astro` + `styles/admin.css` dengan prefix `.adm-*`/`body.adm-body` agar tidak bocor ke storefront; navigasi dikelompokkan (Utama, Konten, Taksonomi, Aset & komunikasi, Situs), seluruh item konten bersifat admin-only. Halaman lama dimigrasikan tanpa mengubah kontrak API-nya.
- Pola koleksi: satu halaman `/admin/<koleksi>` berisi daftar + form create/edit (edit memakai state di memori, tanpa route detail terpisah); API `GET/POST /api/admin/<koleksi>` dan `GET/PUT/DELETE /api/admin/<koleksi>/[id]`. Semua endpoint memeriksa `canPerformAdminActions` di handler, memvalidasi query/body lewat `src/lib/api/admin-validation.ts` atau modul per-koleksi, mengembalikan error generik, `no-store`, dan 405 dengan header `Allow`.
- Body produk/artikel/halaman memakai editor teks minimal (`##`/`###`/paragraf) yang dikonversi ke Portable Text memakai parser yang sama; `PUT` menolak perubahan body (`409`) bila konten lama memuat blok Portable Text lanjutan yang tidak dapat diputar balik oleh editor teks, sehingga metadata/status tetap dapat diubah tanpa menimpa body. Belum ada editor kaya WYSIWYG, preview draf, atau revisi.
- Relasi produk (`product_images`, `product_related`) dan artikel (`post_tags`, `post_related`) ditulis dalam transaksi; referensi kategori divalidasi sesuai `kind`, brand/penulis/tag/relasi harus ada, dan self-reference ditolak.
- `publishedAt` diisi otomatis saat pertama kali terbit, dipertahankan saat tetap terbit, dan dikosongkan saat tidak terbit; hero memiliki flag tambahan `isActive`.
- Media library diputuskan terpisah pada ADR-060.

**Konsekuensi:**
- UI admin kini mencakup produk, artikel, halaman, penulis, kategori, brand, tag, hero, CCTV, media, settings, redirect, dan inquiry. Seluruh UI memakai DOM API/`textContent` tanpa `innerHTML`.
- Selama EmDash belum dilepas, data yang dibuat di admin custom belum tampil di route publik produk/artikel/kategori/tag/brand/beranda/hero/CCTV; perlu migrasi route dan impor data sebelum cutover.
- Karena belum ada PostgreSQL lokal, verifikasi hanya berupa unit/route test tanpa DB, typecheck, dan build. Login, mutasi, dan upload media dengan PostgreSQL production belum teruji dan perlu dicek setelah production 500 teratasi.
- Editor teks minimal membatasi pengalaman editorial dibanding EmDash; konten dengan blok Portable Text lanjutan hanya dapat diubah metadata/statusnya (body tidak dapat disunting) sampai editor kaya dibuat.

## ADR-058 - Irisan 1 Fase 7: settings, halaman statis, dan redirect custom terhubung ke publik

**Status:** diterima (2026-12-28)

**Konteks:** `site_settings`, `pages`, dan `redirects` sudah dapat dikelola lewat admin custom, tetapi route publik dan head/SEO masih membaca EmDash/SQLite. Data production ketiga tabel custom belum diimpor, sehingga peralihan langsung tanpa fallback berisiko membuat situs publik kehilangan identitas atau halaman lama 404. CSP publik juga belum mengizinkan inline script tanpa nonce.

**Keputusan:**
- `Base.astro` memuat settings publik lewat `loadPublicSiteSettings`: baris `site_settings` id `default` dari PostgreSQL bila ada; bila belum ada baris, `DATABASE_URL` belum tersedia, atau query gagal, fallback ke `getSiteSettings()` EmDash lalu ke default bawaan. Head/SEO (title, description, robots, canonical, Open Graph, Twitter, article meta) dan JSON-LD `WebSite`/`BlogPosting` kini dirender sendiri oleh `Base.astro`, tanpa `EmDashHead`/`EmDashBodyStart`/`EmDashBodyEnd`. Script JSON-LD inline memakai nonce CSP (`Astro.locals.cspNonce`) dan serialisasi aman `safeJsonLdSerialize`; nilai tidak valid diabaikan. `content` prop dipertahankan agar kompatibel selama masa transisi.
- `[slug].astro` memeriksa halaman custom lewat `getPageBySlug` (semua status) sebelum EmDash. Halaman `isPublished` dan sudah melewati `publishedAt` dirender sebagai konten custom; draft/terjadwal/arsip menghasilkan 404 dan meng-override halaman EmDash dengan slug sama. Bila baris custom tidak ada atau query database gagal, route sementara fallback ke EmDash. SEO halaman custom memakai `seoTitle`, `seoDescription`, `canonicalUrl`, `noindex`, dan `publishedAt`; canonical fallback ke origin + path, dan dihilangkan untuk `noindex`.
- Body halaman custom dirender oleh `renderPortableTextHtml` (renderer sendiri tanpa dependency baru): allowlist blok paragraf/h2–h6/blockquote/list bullet/number; teks selalu di-escape; mark `strong`/`em`/`code`/`underline`/`strike-through`/`superscript`/`subscript` dan mark link hanya dirender bila href lolos allowlist (`http`, `https`, `mailto`, `tel`, path relatif `/`, fragmen `#`; tanpa kredensial, backslash, kontrol, atau protocol-relative). Blok/mark tak dikenal dilewati dengan aman.
- Middleware meresolusi redirect aktif untuk request publik `GET`/`HEAD`: lookup `fromPath` dengan normalisasi trailing slash yang sama seperti validator admin, lewati prefix `/admin`, `/api`, `/media`, `/_astro`, `/_emdash` dan root, pertahankan query string ke tujuan, hanya status 301/302/307/308 dan tujuan internal/http(s) aman, abaikan self-loop, dan fail-open bila query database gagal. Respons redirect memakai `Cache-Control: public, max-age=0, must-revalidate` dan tetap mendapat header keamanan/CSP.
- UI admin halaman statis dan panel admin diperbarui agar tidak lagi menyatakan halaman belum tampil di publik.

**Konsekuensi:**
- Selama data EmDash belum diimpor, fallback menjaga route lama tetap hidup; begitu baris custom terbit dengan slug sama, baris custom menimpa EmDash. Setelah migrasi data dan EmDash dihapus, fallback harus dilepas.
- Halaman custom hanya mendukung subset Portable Text teks/link/list; gambar, embed, tabel, atau blok lanjutan belum dirender dan tetap aman dilewati.
- `EmDashHead/BodyStart/BodyEnd` tidak lagi dirender di halaman publik, sehingga fitur edit bar/plugin/fragment EmDash di frontend publik tidak tersedia; panel `/_emdash` tetap berfungsi.
- Belum ada cache settings/redirect; setiap request publik melakukan query singkat ke PostgreSQL (dengan pool kecil). Bila trafik naik, pertimbangkan cache TTL pendek dan invalidasi dari admin.
- Uji dengan PostgreSQL nyata (halaman terbit/draft, override slug EmDash, redirect aktif, settings custom) belum dapat dijalankan di lokal karena PostgreSQL lokal tidak tersedia; verifikasi production diperlukan setelah deploy.

## ADR-057 - Batas minimum password admin diturunkan menjadi 8 karakter

**Status:** diterima (2026-12-28)

**Konteks:** Pemilik meminta batas minimum password admin aplikasi diturunkan dari 12 menjadi 8 karakter agar provisioning akun lebih mudah. Keputusan ADR-052 sebelumnya menetapkan 12 karakter. Panel admin hanya dilindungi password (Argon2id, rate limit login, cookie sesi HttpOnly/Strict) dan belum memiliki 2FA atau kebijakan rotasi password.

**Keputusan:**
- `PASSWORD_MIN_LENGTH` di `src/lib/auth/password.ts` menjadi 8 karakter; batas maksimum tetap 128 karakter dan validasi kekuatan lain tidak berubah.
- Permintaan pemilik diterima dengan risiko disadari: password 8 karakter lebih rentan terhadap tebakan/credential stuffing. Password admin tetap harus acak dan tidak memakai kata umum; rate limit login tetap berlaku per-proses.
- `npm run admin:create` dan login memakai validasi yang sama sehingga akun dengan password 8 karakter dapat dibuat dan diverifikasi.

**Konsekuensi:**
- Password admin 8 karakter diterima; pemilik menanggung risiko keamanan yang lebih tinggi dibanding batas 12 karakter.
- Bila kelak 2FA atau kebijakan password lebih ketat ditambahkan, batas ini perlu ditinjau ulang.
- ADR-052 poin password minimum 12 karakter digantikan oleh ADR ini; ketentuan lain ADR-052 tetap berlaku.

## ADR-056 - Admin halaman statis memakai editor teks minimal yang tidak menimpa blok lanjutan

**Status:** diterima (2026-12-27)

**Konteks:** Tabel `pages` sudah ada di schema custom dan repository publik `getPublishedPageBySlug`/`listPublishedPages` sudah tersedia, tetapi admin belum dapat mengelola halaman tanpa panel EmDash. Route publik `[slug].astro` masih membaca EmDash, sehingga CRUD halaman harus terisolasi di `/admin/pages` dan `/api/admin/pages`. Editor kaya belum disetujui; menyimpan ulang body hasil parsing sederhana dapat merusak blok Portable Text yang tidak didukung.

**Keputusan:**
- `GET/POST /api/admin/pages` dan `GET/PUT/DELETE /api/admin/pages/[id]` hanya untuk role `admin`, dengan guard ganda (middleware + handler) dan `checkSameOrigin` untuk mutasi. UUID divalidasi sebelum query; body maks 32 KB; daftar mendukung filter `status=published|draft` dan pagination limit 20/maks 50.
- Validasi halaman: judul wajib maksimal 160 karakter; slug wajib huruf kecil/angka/tanda hubung tunggal maksimal 100 karakter dan menolak slug route sistem (`admin`, `api`, `media`, `products`, `posts`, `category`, `tag`, `contact`, `404`, `500`, `index`, `search`); `isPublished` dan `noindex` wajib boolean; judul SEO maksimal 160, deskripsi SEO maksimal 320, URL kanonis opsional harus http/https tanpa kredensial/fragmen/backslash; duplikat slug mengembalikan 409 termasuk unique violation.
- Body disimpan sebagai Portable Text JSONB. Editor teks minimal memetakan satu baris non-kosong menjadi satu blok paragraf, `## ` menjadi `h2`, dan `### ` menjadi `h3`, dengan kunci blok acak dan validasi karakter kontrol, maksimal 20.000 karakter input, 200 blok, dan 4.000 karakter per blok.
- `analyzePageBody` hanya menandai body dapat disunting bila seluruh blok dapat diputar balik tanpa kehilangan tipe/gaya/mark/link/list. `PUT` yang menyertakan `body` pada halaman dengan blok lanjutan ditolak 409; permintaan tanpa `body` tetap boleh memperbarui judul, slug, status, dan SEO dengan body lama dipertahankan.
- Saat halaman diterbitkan pertama kali, `publishedAt` diisi waktu sekarang; saat tetap terbit, nilai lama dipertahankan; saat tidak terbit, `publishedAt` dikosongkan. Saat memperbarui halaman yang sudah terbit tanpa tanggal, `publishedAt` null dipertahankan.
- `/admin/pages` ditambahkan ke halaman admin-only di middleware dan tautan dari `/admin` hanya muncul untuk role `admin`. UI merender semua nilai tidak tepercaya lewat DOM `textContent`/API DOM tanpa `innerHTML`, menampilkan error per field, state loading/kosong/error, konfirmasi hapus, dan peringatan bahwa halaman belum tampil di route publik.

**Konsekuensi:**
- Halaman dengan blok lanjutan (gambar, list, link, mark, atau blok non-teks) belum dapat diubah isinya lewat UI ini; metadata dan statusnya tetap dapat diubah tanpa menimpa body.
- Halaman custom belum dibaca route publik `[slug].astro`; integrasi head/SEO dan resolusi route publik tetap menjadi pekerjaan fase migrasi.
- Bila route tetap baru ditambahkan di root, daftar slug sistem di validator harus diperbarui bersamaan.
- Integration test dan verifikasi UI dengan login nyata + PostgreSQL belum dapat dijalankan sampai `DATABASE_URL` tersedia.

## ADR-055 - Admin pengaturan situs dan redirect memakai API JSON ber-guard admin

**Status:** diterima (2026-12-26)

**Konteks:** Tabel `site_settings` dan `redirects` sudah ada di schema custom, tetapi admin belum dapat mengelola identitas situs maupun aturan redirect tanpa panel EmDash. Route publik masih memakai EmDash, sehingga fitur ini harus terisolasi di `/admin/*` dan `/api/admin/*` serta tidak mengubah perilaku publik sampai fase migrasi route.

**Keputusan:**
- `GET/PUT /api/admin/settings` membaca/menulis satu baris `site_settings` id `default` lewat repository admin. Validasi: judul wajib 1–120 karakter; tagline/URL/OG opsional dengan batas panjang; URL situs harus origin http/https tanpa kredensial, path, query, atau fragmen; gambar OG boleh path relatif aman atau URL http/https tanpa kredensial; pemisah judul wajib diisi maksimal 12 karakter dan spasi awal/akhir dipertahankan.
- `GET/POST /api/admin/redirects` dan `GET/PUT/DELETE /api/admin/redirects/[id]` memakai UUID tervalidasi, filter `active`, pagination limit 20/maks 50, body maks 4 KB, dan kode status 301/302/307/308. Duplikat `fromPath` mengembalikan 409, termasuk saat unique constraint menangkap race; self-redirect ditolak.
- `fromPath` dinormalkan tanpa trailing slash, wajib path internal, dan tidak boleh menyentuh prefix sistem `/admin`, `/api`, `/media`, `/_astro`, `/_emdash`. `toPath` boleh path internal aman atau URL http/https tanpa kredensial. Segmen `.`/`..` serta percent-encoded traversal (`%2e`, `%2f`, `%5c`) ditolak.
- `/admin/settings` dan `/admin/redirects` ditambahkan ke daftar halaman admin-only di middleware; API tetap memeriksa role `admin` di handler sebagai pertahanan berlapis, dan mutasi melewati `checkSameOrigin` melalui aturan `/api/admin/*`.
- UI hanya memakai DOM API/`textContent` (tanpa `innerHTML`), menampilkan error per field, state loading/kosong/error, serta konfirmasi sebelum hapus redirect. Tautan dari `/admin` hanya muncul untuk role `admin`.
- Error API selalu generik; detail database/constraint tidak dikirim ke klien.

**Konsekuensi:**
- Pengaturan dan redirect sudah dapat dikelola di backend custom, tetapi belum memengaruhi route publik. Saat migrasi route, resolusi redirect publik harus menormalkan trailing slash dengan aturan yang sama dan memutuskan perilaku rantai redirect; `findActiveRedirect` saat ini masih pencocokan exact.
- Path sistem sengaja tidak dapat dijadikan sumber redirect. Perubahan aturan prefix harus disertai update test dan review keamanan.
- Belum ada riwayat perubahan/rollback pengaturan dan belum ada hapus massal redirect (sengaja).
- Integration test dengan PostgreSQL dan verifikasi UI dengan sesi login nyata masih terblokir sampai `DATABASE_URL` tersedia.

## ADR-054 - Proteksi Origin/CSRF mutasi admin dan admin inquiry minimal

**Status:** diterima (2026-12-26)

**Konteks:** Mutasi admin custom (login/logout, API admin, halaman admin-only) membutuhkan perlindungan CSRF yang tidak bergantung pada header internal EmDash. Setelah audit, inquiry sudah tersimpan ke repository custom, tetapi belum ada API/halaman admin untuk membaca dan mengubah statusnya.

**Keputusan:**
- `checkSameOrigin` (`src/lib/security/origin.ts`) mewajibkan bukti same-origin untuk metode tidak aman: `Sec-Fetch-Site` harus `same-origin`/`none` bila ada, `Origin` harus cocok dengan `SITE_URL` atau origin Host/protokol request tervalidasi, fallback `Referer` harus same-origin, atau `Sec-Fetch-Site: same-origin` eksplisit. `Origin: null`, origin asing, dan permintaan tanpa bukti ditolak 403 dengan pesan generik.
- Middleware menerapkan pemeriksaan tersebut pada mutasi `/api/admin/*`, halaman `/admin/inquiries` (bila ada metode tidak aman), `/api/auth/login`, dan `/api/auth/logout`. Route admin API dan halaman `/admin/inquiries` hanya untuk role `admin`; shell `/admin` tetap untuk staf aktif. Route API tetap memeriksa role lagi sebagai pertahanan berlapis.
- `GET /api/admin/inquiries` memakai parser query ketat (status enum, limit 20/maks 50, offset), dan `PATCH /api/admin/inquiries/[id]` memvalidasi UUID serta enum status dengan body JSON maks 2 KB. Respons selalu `no-store`, error generik, dan tidak ada endpoint hapus massal.
- Respons item inquiry hanya memuat field yang dibutuhkan admin; tanggal diserialisasi ISO. UI `/admin/inquiries` merender nilai tidak tepercaya memakai `textContent`/DOM API, bukan `innerHTML`.

**Konsekuensi:**
- Browser same-origin tidak memerlukan token CSRF tambahan; request tanpa `Origin`/`Referer`/Fetch Metadata (misalnya tool CLI atau server-to-server) ditolak untuk mutasi auth/admin.
- Reverse proxy harus mempertahankan Host publik dan `X-Forwarded-Proto` yang benar, atau `SITE_URL` harus diset sesuai origin publik; jika tidak, mutasi same-origin dapat 403.
- Cookie `SameSite=Strict` tetap dipertahankan sebagai lapisan tambahan. Bila kelak dibutuhkan alur lintas situs, diperlukan desain CSRF token eksplisit.
- Data kontak inquiry terekspos hanya lewat API ber-guard admin; UI dan mutasi status tetap memerlukan integration test dengan PostgreSQL nyata.

## ADR-053 - Hardening backend custom hasil audit pra-migrasi route

**Status:** diterima (2026-12-26)

**Konteks:** Audit sebelum menambah mutasi admin menemukan beberapa risiko operasional dan validasi: pool PostgreSQL tanpa listener `error`/timeout koneksi, inquiry dapat memicu error PostgreSQL karena byte NUL atau FK `product_id` yang tidak ada, ringkasan brand publik tidak memeriksa `publishedAt`, cookie logout tidak mencerminkan atribut cookie sesi, dan `/admin/login/` terjebak redirect login. Rate limit per-IP juga bergantung pada cara Passenger meneruskan IP klien.

**Keputusan:**
- Pool PostgreSQL memakai `connectionTimeoutMillis` 5000 ms dan listener `error` yang hanya mencatat pesan generik; `max` tetap dibatasi 1–5 (default 3).
- `POST /api/inquiry` menolak karakter kontrol/NUL pada nama/pesan, menormalkan CRLF menjadi LF, menolak `sourceUrl` yang diawali `//` atau mengandung `\`, dan memastikan `productId` (bila diisi) merujuk produk published. Produk tidak ditemukan mengembalikan 400 generik per field, bukan 500 FK.
- `publicBrandSummary` menerima `now` dan menyaring brand yang belum melewati `publishedAt`, termasuk saat brand datang dari relasi produk.
- Logout menghapus cookie dengan `HttpOnly`, `Secure` (sesuai request), `SameSite=Strict`, dan `Path=/`. Respons JSON menambahkan `X-Content-Type-Options: nosniff`.
- Pengecekan path middleware menormalkan trailing slash sebelum klasifikasi `/admin/*` dan `/api/admin/*`.
- Rate limit tetap memakai `clientAddress` dari Astro; mempercayai `X-Forwarded-For` mentah tidak dilakukan sampai ada kebijakan trusted proxy yang diuji di Passenger. Ini dicatat sebagai blocker deployment.

**Konsekuensi:**
- Database yang tidak dapat dijangkau gagal lebih cepat (timeout 5 detik) dan error idle client tidak langsung mematikan proses; query aplikasi tetap harus menangani error generik.
- Inquiry tanpa `productId` valid tetap ditolak; route publik yang mengirim `productId` wajib memakai ID produk published.
- Kebijakan proxy/IP dan pembaruan `scripts/launch-check.ts` masih menjadi pekerjaan sebelum launch; lihat `docs/TODO.md`.

## ADR-052 - Auth admin custom memakai Argon2id, token sesi HMAC, dan guard middleware

**Status:** diterima (2026-12-26)

**Konteks:** Migrasi dari EmDash membutuhkan auth admin yang tidak bergantung pada passkey/tabel internal EmDash. Runtime target Node 22.23.4 belum menyediakan Argon2 di `node:crypto`. Tidak boleh ada kredensial default atau penyimpanan token plaintext.

**Keputusan:**
- Gunakan `@node-rs/argon2` setelah verifikasi runtime menghasilkan dan memverifikasi hash `$argon2id$`; parameter 19 MiB, 2 pass, 1 lane (baseline OWASP). Gagal verifikasi/dependency tidak di-fallback diam-diam ke algoritma lain.
- Password minimal 12 karakter (diubah menjadi 8 karakter oleh ADR-057); provisioning hanya lewat `npm run admin:create` dengan `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan opsional `ADMIN_ROLE`; tidak ada kredensial default.
- Token sesi 256-bit acak; database hanya menyimpan HMAC-SHA256 dengan `SESSION_SECRET` minimal 32 karakter. Masa berlaku 8 jam; `password_hash` tidak pernah dipilih oleh query sesi.
- Cookie `asatech_session` memakai HttpOnly, SameSite=Strict, Path=/, dan Secure bila request HTTPS, `X-Forwarded-Proto: https`, atau `NODE_ENV=production`.
- Middleware server-side memvalidasi cookie ke database untuk `/admin/*` dan `/api/admin/*`; halaman admin butuh staf aktif, API admin butuh role `admin`. Redirect login hanya menerima tujuan `/admin...`.
- Login memakai rate limit in-memory, batas body 4 KB, pesan generik, dan verifikasi Argon2 dummy untuk email tak dikenal agar timing tidak membedakan akun.

**Konsekuensi:**
- `DATABASE_URL` dan `SESSION_SECRET` wajib untuk login/admin; tanpa itu endpoint mengembalikan 503 generik.
- Rate limit hanya per-proses; deployment multi-proses memerlukan penyimpanan bersama.
- Pemeriksaan Origin/CSRF eksplisit dan pencabutan sesi massal saat perubahan password belum diimplementasikan saat ADR ini ditulis; proteksi Origin/CSRF kemudian ditambahkan di ADR-054, sedangkan pencabutan sesi massal saat perubahan password masih belum ada.
- Login dan alur admin belum diuji terhadap PostgreSQL nyata.

## ADR-051 - API publik custom memakai validasi ketat, body limit, dan rate limit in-memory

**Status:** diterima (2026-12-26)

**Konteks:** Situs membutuhkan endpoint kesehatan dan inquiry yang aman tanpa menambah layanan eksternal wajib (Redis) atau membocorkan detail internal.

**Keputusan:**
- `GET /api/health` hanya mengembalikan status service dan database (`connected`/`not_configured`/`unreachable`) dengan cek `select 1` ber-timeout 3 detik.
- `POST /api/inquiry` mewajibkan `application/json`, membatasi body 16 KB sambil streaming, memvalidasi field secara ketat, memakai honeypot `website`, dan rate limit 5 permintaan/10 menit per IP yang di-hash.
- Honeypot mengembalikan 200 `{ ok: true }` agar bot tidak belajar; error validasi mengembalikan pesan generik per field; error server tidak pernah mengembalikan `DATABASE_URL` atau stack trace.
- Respons API memakai `Cache-Control: no-store`, method selain yang didukung mengembalikan 405 dengan header `Allow`.

**Konsekuensi:**
- Rate limiter hilang saat proses restart dan tidak berbagi antar-proses; cukup untuk satu Passenger process, bukan jaminan global.
- Penyimpanan inquiry memerlukan PostgreSQL dan migration custom; tanpa itu endpoint mengembalikan 503.
- Perubahan skema inquiry harus disertai pembaruan validasi dan test.

## ADR-050 - Backend custom memakai Drizzle + PostgreSQL dengan repository publik terpisah

**Status:** diterima (2026-12-26)

**Konteks:** Migrasi bertahap dari EmDash ke Astro SSR membutuhkan schema custom yang tidak menyentuh tabel internal EmDash. Route publik harus tetap berjalan selama migrasi, sementara data draft/terjadwal tidak boleh bocor. PostgreSQL cPanel juga belum diverifikasi sehingga migration harus bisa digenerate dan dicek secara offline.

**Keputusan:**
- Gunakan `drizzle-orm` + `pg` dengan schema PostgreSQL eksplisit di `src/lib/db/schema/index.ts`; tabel EmDash tidak disentuh dan `drizzle-kit push` tidak dipakai untuk production.
- `drizzle.config.ts` tidak mewajibkan `DATABASE_URL` untuk `generate`/`check`; koneksi aplikasi dibuat lazy di `src/lib/db/client.ts` dengan pool default 3 (maksimum 5).
- `cctv_packages`, `hero_slides`, authors/bylines, pages, dan site settings dipertahankan sebagai tabel custom; body Portable Text disimpan sebagai JSONB agar konversi tidak spekulatif.
- Repository publik hanya mengembalikan data published dan sudah melewati jadwal terbit; draft, arsip, dan konten terjadwal disaring di SQL. Repository admin dipisahkan (mulai dari inquiries) dan guard server wajib sebelum pemanggilan.
- Query sesi hanya memilih field pengguna yang aman; `password_hash` tidak ikut dikembalikan.
- Pagination memakai offset dengan pengambilan `limit + 1` untuk menentukan halaman berikutnya; input limit selalu dibatasi.
- Test unit berjalan tanpa database untuk helper murni dan bentuk SQL filter publik.

**Konsekuensi:**
- Runtime membutuhkan `DATABASE_URL` yang valid dan PostgreSQL yang tersedia; tanpa itu repository akan gagal saat dipanggil.
- Migration `0000_init_custom_backend.sql` belum terbukti pada PostgreSQL nyata sampai database test tersedia.
- Strategi URL media/upload pengganti `/_emdash/api/media/file/*`, preview, revisi, dan penjadwalan tetap keputusan terbuka sebelum route publik dipindahkan.
- EmDash dan route publik lama tetap aktif sampai fase migrasi route, data, dan penghapusan selesai.

## ADR-049 - Seed mendeklarasikan relasi `products_brand` untuk produk-merek

**Status:** diterima (2026-12-23)

**Konteks:** Field `brands.products` merujuk relasi bernama `products_brand`, dan database lokal juga mengikat `products.brand` ke relasi yang sama (sisi `parent`). Namun `seed/seed.json` tidak memiliki array `relations`, sehingga auto-seed/setup situs baru (termasuk cPanel) gagal dengan `SchemaError: Relation "products_brand" not found` dan meninggalkan schema parsial. Database lokal lolos karena relasi tersebut pernah dibuat manual lewat admin.

**Keputusan:**
- Deklarasikan relasi `products_brand` di `seed/seed.json`: parent `products`, child `brands`, `parentLabel`/`parentLabelSingular` "Produk", `childLabel` "Merek", `maxChildrenPerParent: 1`.
- Ikat `products.brand` ke `products_brand` sisi `parent` dan `brands.products` ke sisi `child`.
- Field referensi lain (`posts.related_posts`, `products.related_products`) tetap dibiarkan dibuat otomatis oleh EmDash.

**Konsekuensi:**
- Fresh install dan retry setup pada database parsial berhasil; schema seed kembali selaras dengan database lokal.
- Bila nama relasi diubah, kedua field referensi dan entri `relations` harus diperbarui bersamaan.
- Build ulang (`npm run build`) diperlukan setelah perubahan seed karena seed dibundel ke `dist/server`.

## ADR-048 - cPanel memakai Node standalone + Passenger, bukan konfigurasi Vercel

**Status:** diterima (2026-12-12)

**Konteks:** Pemilik meminta deployment ke cPanel. Hosting cPanel menjalankan aplikasi Node melalui Phusion Passenger (*Setup Node.js App*) di filesystem persisten, sehingga tidak membutuhkan layanan eksternal seperti konfigurasi Vercel. EmDash memakai `node:sqlite` dan media lokal pada jalur non-Vercel.

**Keputusan:**
- cPanel memakai jalur yang sudah ada: adapter `@astrojs/node` (`mode: "standalone"`), SQLite `data.db`, storage lokal `uploads/`, dan session filesystem. Tidak ada `VERCEL=1`, Neon, R2, atau Redis di cPanel.
- Tambahkan `app.js` sebagai *Application startup file* Passenger. cPanel menyediakan `PORT`; `HOST` diarahkan ke `127.0.0.1`.
- Untuk non-Vercel, `cacheDir` diatur ke `./.astro` agar session tidak berada di `node_modules` dan tidak terhapus saat `npm ci`.
- Database produksi dimulai kosong (bukan menyalin `data.db` lokal, karena passkey admin lokal terikat `localhost`), lalu konten dipindahkan dengan `emdash site export/import`.
- Dependency dipasang di server Linux; `node_modules` Windows tidak diunggah karena `sharp` membutuhkan binary native Linux.

**Konsekuensi:**
- cPanel wajib menyediakan Node >= 22.23.4 dan menu Setup Node.js App; jika tidak, deployment ini tidak bisa dijalankan.
- Proses tunggal + SQLite + memory cache hanya cocok untuk traffic rendah; scaling horizontal memerlukan database/session eksternal.
- Konfigurasi Vercel tidak berubah dan tetap menjadi alternatif.

## ADR-047 — Vercel memakai Neon PostgreSQL, R2, dan Redis; lokal tetap mandiri

**Status:** diterima (Phase 7, 2026-11-30)

**Konteks:** Vercel Functions tidak menyediakan filesystem persisten untuk `data.db`, `uploads/`, atau session lintas instance. Development lokal tidak boleh bergantung layanan cloud atau menimpa data aktif.

**Keputusan:** Saat `VERCEL=1`, gunakan `@astrojs/vercel`, adapter EmDash `postgres()` ke Neon melalui pooled `DATABASE_URL`, `s3()` ke Cloudflare R2, serta `sessionDrivers.redis()` untuk session Astro. Pool aplikasi dibatasi lima koneksi per function instance. Semua environment production wajib divalidasi saat config dimuat. Tanpa `VERCEL=1`, pertahankan adapter Node, SQLite `data.db`, local `uploads/`, dan cache memori. Migrasi situs memakai `emdash site export/import`; tidak ada SQL langsung.

**Konsekuensi:** Build Vercel gagal cepat bila credential tidak lengkap. Production memerlukan tiga layanan eksternal dan prosedur backup masing-masing. Build-time session config memasukkan URL Redis ke artifact Vercel yang dilindungi; perubahan URL memerlukan rebuild. Deployment nyata tetap diblokir sampai akun, credential, domain/URL Preview, migrasi, dan persistence diuji.

## ADR-046 — Motion publik progresif dan menghormati reduced motion

**Status:** diterima (Phase 10, 2026-11-30)

**Konteks:** Pemilik meminta GSAP + ScrollTrigger untuk animasi kartu, Motion untuk hover, dan Lenis untuk smooth scroll. Halaman publik harus tetap aksesibel dan ringan.

**Keputusan:** Satu initializer publik memakai GSAP `ScrollTrigger.batch()` untuk reveal sekali, `motion/mini` untuk hover scale pada perangkat pointer presisi, serta Lenis yang disinkronkan ke ticker GSAP. Selector memakai class kartu existing tanpa mengubah markup. Initializer berhenti sebelum membuat efek bila `prefers-reduced-motion: reduce` aktif.

**Konsekuensi:** JavaScript publik bertambah. Konten tetap SSR dan langsung tersedia tanpa JavaScript; animasi hanya progressive enhancement. Touch device tidak menjalankan hover effect dan reduced-motion memakai scroll native.

## ADR-045 — Pisahkan CTA tanya dan checkout WhatsApp

**Status:** diterima (Phase 10, 2026-11-25)

**Konteks:** Pemilik meminta semua produk dan paket memiliki CTA WhatsApp terpisah untuk pertanyaan dan checkout, serta memberikan format pesan checkout.

**Keputusan:** `InquiryCta` merender **Tanya via WhatsApp** dengan konteks nama/URL dan **Checkout via WhatsApp** dengan identitas pelanggan, detail produk, quantity, harga, subtotal, dan ringkasan. Kedua CTA memilih sapaan pagi/siang/sore berdasarkan waktu `Asia/Jakarta` saat diklik. Produk mengikuti quantity selector; paket memakai quantity 1. Harga tidak valid dibiarkan kosong.

**Konsekuensi:** Istilah checkout hanya memulai percakapan pemesanan eksternal. Situs tetap tidak memiliki cart, order persistence, payment, shipping calculation, atau klaim transaksi berhasil.

## ADR-044 — Paket CCTV menjadi collection dan ikon kategori dihapus

**Status:** diterima (Phase 10, 2026-11-25)

**Konteks:** Pemilik ingin mengunggah foto paket CCTV melalui EmDash dan meminta fitur ikon kategori produk dihapus. Paket sebelumnya berupa array statis di beranda; ikon kategori memakai collection pendamping karena taxonomy tidak mendukung image field.

**Keputusan:** Buat collection non-routable `cctv_packages` dengan draft/revision, image, harga, repeater isi paket, status jasa pasang, dan urutan tampil. Migrasikan enam paket pemilik sebagai entri terbit serta unggah tiga foto lokal yang tersedia ke Media Library. Hapus collection `product_category_profiles`, utilitas pemetaan, komponen fallback SVG, dan seluruh media pada tile kategori.

**Konsekuensi:** Foto, harga, isi, publikasi, dan urutan paket dapat dikelola lewat admin tanpa deploy. Paket tanpa foto tetap memakai placeholder. Kategori produk tetap ada sebagai taxonomy/filter, tetapi tile dan admin tidak lagi memiliki ikon.

## ADR-043 — Quantity selector memakai stok opsional CMS

**Status:** diterima (Phase 10, 2026-11-25)

**Konteks:** Desain quantity selector meminta Tailwind CSS, ikon Lucide, dan maksimum berdasarkan stok. Proyek belum memakai Tailwind/Lucide dan model produk hanya memiliki status ketersediaan tanpa angka stok.

**Keputusan:** Integrasikan Tailwind CSS melalui plugin Vite resmi dan gunakan paket aktif `@lucide/astro` (bukan `lucide-astro` yang deprecated). Tambahkan field EmDash opsional `products.stock` berupa bilangan ≥ 0. Selector reusable menerima `max`; nilai kosong tidak diberi batas karangan, nilai 0 menyembunyikan selector, dan nilai ≥ 1 membatasi tombol plus. Data produk tidak diisi otomatis.

**Konsekuensi:** Admin harus mengisi stok aktual agar batas maksimum aktif. CSS bundle kini melewati pipeline Tailwind, tetapi komponen tetap server-rendered dan interaksinya memakai JavaScript kecil tanpa framework klien.

## ADR-042 — Quantity produk dihitung sebelum membuka WhatsApp

**Status:** diterima (Phase 10, 2026-11-25)

**Konteks:** Pemilik meminta sapaan sesuai waktu WIB serta subtotal dan total berdasarkan quantity pada CTA produk satuan. Paket CCTV harus tetap memakai CTA sederhana.

**Keputusan:** Detail produk satuan menampilkan input bilangan minimal 1. Saat tautan WhatsApp diklik, script klien memilih sapaan dari zona `Asia/Jakarta`, membaca harga valid yang sudah dibentuk server, lalu memperbarui quantity, subtotal, total quantity, dan total harga pada pesan. Klik berulang menghitung ulang dari harga satuan, bukan dari total sebelumnya. Paket CCTV tidak menerima input quantity. Harga invalid tetap menghasilkan nilai total kosong agar sistem tidak mengarang harga.

**Konsekuensi:** Perhitungan hanya menyiapkan teks untuk WhatsApp; situs tidak membuat cart, order, pembayaran, atau klaim transaksi berhasil. JavaScript diperlukan untuk sapaan waktu nyata dan quantity selain nilai template awal.

## ADR-041 — Kontak resmi mengaktifkan inquiry produk dan paket CCTV

**Status:** diterima (Phase 10, 2026-11-24)

**Konteks:** Pemilik memberikan nomor WhatsApp lokal dan email marketing resmi. Validator inquiry mensyaratkan format internasional. Paket CCTV sebelumnya selalu menampilkan tombol nonaktif meski kanal inquiry tersedia.

**Keputusan:** Nomor dikonfirmasi menjadi format internasional `+62` dan disimpan bersama email hanya melalui `INQUIRY_WHATSAPP_NUMBER`/`INQUIRY_EMAIL` pada environment yang diabaikan Git. Detail produk dan kartu paket memakai `resolveInquiryContact()` serta `InquiryCta` yang sama. Pesan paket memuat nama paket dan URL section paket di beranda; tidak ada form, penyimpanan lead, atau klaim transaksi berhasil.

**Konsekuensi:** CTA WhatsApp/email aktif saat env tersedia dan tetap nonaktif aman saat env hilang/tidak valid. Environment production tetap harus diisi terpisah; `.env` lokal tidak ikut deploy. Nomor/email tidak di-hard-code ke source.

## ADR-040 — Footer mengikuti pola storefront tanpa menyalin data pihak lain

**Status:** diterima (Phase 10, 2026-11-21)

**Konteks:** Pemilik meminta footer diselaraskan dengan pola vinsteknik.id. Data kontak, sosial, pembayaran, dan pengiriman resmi ASATECH belum lengkap.

**Keputusan:** Terapkan struktur kolom dan hierarki visual storefront secara orisinal memakai route lokal yang tersedia. Jangan salin identitas, teks, kontak, aset, metode pembayaran, atau mitra pengiriman Vins Teknik. Bagian yang belum punya data resmi tidak dirender.

**Konsekuensi:** Footer lebih mudah dipindai dan siap diperluas setelah data resmi diberikan, tanpa tautan palsu. Pemilik kemudian mengonfirmasi pembayaran BCA, Mandiri, BNI, BRI, dan GoPay serta pengiriman SiCepat, KiriminAja, JNE, dan J&T Express; semuanya ditampilkan sebagai tile teks tanpa mengambil aset pihak lain.

## ADR-039 — Paket CCTV ditranskripsikan dari brosur pemilik

**Status:** diterima sementara (Phase 10, 2026-11-12)

**Konteks:** Pemilik memberikan brosur penawaran yang memuat kamera satuan, 6 paket CCTV, dan paket solar panel. Pemilik meminta hanya penawaran CCTV paketan ditampilkan.

**Keputusan:** Tampilkan 6 paket CCTV statis dari brosur pada beranda. Kamera satuan dan paket solar panel dikecualikan. Nama merek, jumlah kamera, teknologi, resolusi, harga, komponen, serta status jasa pasang hanya ditulis bila terbaca jelas; kode model yang kabur tidak ditebak. CTA tetap nonaktif sampai kanal kontak dikonfigurasi.

**Konsekuensi:**
- Beranda menampilkan data penawaran dari sumber pemilik, bukan data DEMO karangan.
- Harga mengikuti brosur dan tetap perlu dikonfirmasi; lima paket diberi catatan jasa pasang mengikuti kondisi lapangan, sedangkan paket Uniview ditandai termasuk jasa pasang sesuai brosur.
- Data masih berada di kode. Migrasi ke collection CMS diperlukan agar perubahan harga dan isi paket tidak memerlukan deploy.
- Area media memakai placeholder kamera SVG 4:3 sampai foto aktual tersedia; prop gambar opsional menjaga layout tetap stabil tanpa mengarang foto produk.
- Tidak ada checkout atau klaim keberhasilan transaksi.

## ADR-038 — Shell publik memakai aset logo yang diberikan

**Status:** diterima (Phase 10, 2026-11-12)

**Konteks:** Pemilik memberikan `public/LOGO ASATECH.png` dan meminta aset tersebut dipakai di header serta footer. Shell sebelumnya memakai wordmark placeholder atau logo dari Site Settings.

**Keputusan:** `Logo.astro` memakai aset tersebut secara langsung pada kedua lokasi, dengan alt mengikuti judul situs, dimensi intrinsik 2000×800, dan ukuran tampilan responsif. Nama file dipertahankan; URL spasi ditulis sebagai `%20`.

**Konsekuensi:**
- Header dan footer memakai identitas visual yang sama tanpa duplikasi markup.
- Penggantian logo melalui Site Settings tidak lagi mengubah logo shell sampai strategi prioritas aset diputuskan ulang.
- Rasio intrinsik mencegah layout shift; file PNG asli tetap dikirim tanpa pipeline optimasi Astro karena berada di `public/`.

## ADR-037 — Katalog merek memakai sisi balik relasi produk

**Status:** diterima (Phase 10, 2026-11-09)

**Konteks:** Tile logo merek perlu membuka katalog produk merek tersebut. `getEmDashCollection().where` hanya memfilter kolom, taxonomy, dan byline; field referensi `products.brand` disimpan sebagai edge relasi dan tidak dapat difilter sebagai kolom biasa.

**Keputusan:** Tambah field referensi balik `products` pada collection `brands`, terikat ke sisi `child` relasi `products_brand` yang sudah ada. Route `/products/brand/{id}` memuat merek dengan `getEmDashEntry()` dan produk terhubung dengan `getEmDashReferences()`. Collection `brands` tetap non-routable; route ini adalah landing katalog terfilter, bukan halaman profil merek CMS.

**Konsekuensi:**
- Tile merek dapat menjadi tautan tanpa query string massal atau SQL langsung.
- URL memakai ID stabil karena collection merek non-routable belum memiliki slug publik yang dijamin unik.
- Produk draft tetap tidak tampil karena resolver referensi publik hanya mengembalikan target terbit.
- Jika halaman profil merek dan slug publik ditambahkan nanti, strategi URL serta redirect dari ID harus ditinjau ulang.

## ADR-036 — Metadata ikon kategori memakai collection pendamping

**Status:** digantikan ADR-044 pada 2026-11-25; fitur dihapus atas permintaan pemilik (Phase 2)

**Konteks:** Term taxonomy EmDash 1.3 mendukung label, slug, parent, dan deskripsi, tetapi tidak menyediakan custom image field. Admin harus dapat mengunggah ikon kategori lewat Media Library tanpa mengganti route canonical atau taxonomy produk.

**Keputusan:** Tambah collection non-routable `product_category_profiles` dengan `name`, `taxonomy_slug` unik, dan `icon` bertipe image. Storefront mencocokkan profil ke `product_category` berdasarkan slug, memprioritaskan gambar CMS, lalu memakai `CategoryIcon.astro` sebagai fallback.

**Konsekuensi:**
- Kategori dan assignment produk tetap dikelola lewat taxonomy `product_category`.
- Ikon dikelola lewat menu **Ikon Kategori Produk** di EmDash.
- Editor harus menjaga `taxonomy_slug` sama dengan slug taxonomy; constraint unik mencegah dua profil untuk slug sama.
- Schema database yang sudah ada harus dievolusi terpisah dari deploy kode; seed hanya menjaga fresh install tetap sinkron.

## ADR-001 — Baseline Astro + EmDash dari template Starter (Node.js)

**Status:** diterima (Phase 0)

**Konteks:** Proyek baru; `docs/02-ARCHITECTURE.md` belum tersedia di repo. README meminta scaffold dari template resmi EmDash yang sesuai target deployment. Cloudflare Workers + D1 + R2 disebut sebagai *kandidat*, bukan keputusan final.

**Keputusan:** Memakai template resmi **Starter** varian **Node.js** (SQLite + storage lokal) melalui file resmi `emdash-cms/templates/starter`, karena `create-emdash` hanya interaktif dan tidak bisa dijalankan non-interaktif di lingkungan ini.

**Konsekuensi:**
- Development lokal tanpa akun cloud.
- Deployment final belum dikunci; migrasi ke Cloudflare nanti memerlukan varian `starter-cloudflare` atau penyesuaian adapter/D1/R2.
- Struktur sengaja minimal agar desain dan content model dibangun pada fase berikutnya.

## ADR-002 — Versi dependency

**Status:** diterima

- Astro `^7.4.2` (rilis stabil terbaru per 2026-10-21).
- EmDash `^1.3.0` (CLI melaporkan v1.3.1 saat dijalankan).
- `@astrojs/node` `^11.1.5`, React/ReactDOM `^19.2.4` (diperlukan admin EmDash).
- TypeScript strict di `tsconfig.json`.

**Catatan:** Node.js minimum **v22.23.4** (dari Astro/EmDash). Mesin pengembangan sudah memakai v22.23.4 sejak 2026-10-26 (lihat ADR-014); CI/deployment tetap harus memakai versi tersebut.

## ADR-003 — Konten DEMO, bukan data bisnis

**Status:** diterima

Seed hanya berisi dua entri bertanda `(DEMO)`. Tidak ada produk, harga, SKU, stok, merek, nomor kontak, domain, atau konfigurasi pembayaran. Semua data bisnis menunggu input owner. Catatan: `docs/12-OPEN-DECISIONS.md` yang disebut di `docs/README.md` belum ada di repo, sehingga daftar keputusan terbuka sementara dicatat di `docs/TODO.md`.

## ADR-004 — SEO: pakai bawaan EmDash dulu

**Status:** diterima

EmDash menyimpan field SEO per entri (`title`, `description`, `image`, `canonical`, `noIndex`) dan menyediakan `getSeoMeta()` + `EmDashHead`. Phase 0 hanya memakai jalur ini. SEO Review UI kustom (SERP preview + audit) dikerjakan terpisah di Phase 5 dan tidak boleh menduplikasi tag head.

## ADR-005 — Bahasa dan locale awal

**Status:** diterima

Konten publik Bahasa Indonesia (`<html lang="id">`, format tanggal `id-ID`). Multi-bahasa di luar MVP.

## ADR-006 — Tidak ada patch paksa untuk audit

**Status:** diterima

`npm audit` menemukan 6 high severity pada `zod` transitive milik `emdash`. Perbaikan otomatis menurunkan `emdash` ke 0.36.0 (breaking). Tidak diterapkan; pantau rilis upstream dan evaluasi ulang sebelum launch.

## ADR-007 — Design token provisional & system font stack

**Status:** diterima (Phase 1)

**Konteks:** Brand guideline ASATECHID belum tersedia. Halaman harus tetap tampil rapi dan mudah diganti.

**Keputusan:**
- Semua warna, font, spacing, radius, dan bayangan berada di `src/styles/tokens.css`.
- Font memakai system stack (`system-ui`, `Segoe UI`, dst.) agar tidak ada dependensi jaringan dan tidak mengklaim font brand resmi.
- Palet netral hangat + satu aksen hijau gelap, semuanya ditandai *provisional*.

**Konsekuensi:** Mengganti brand cukup mengubah token; komponen tidak menyimpan nilai warna mentah. Perlu audit ulang kontras setelah token final.

## ADR-008 — Shell tanpa sidebar widget bawaan

**Status:** diterima (Phase 1)

**Konteks:** `WidgetArea` EmDash merender UI bawaan (judul/placeholder berbahasa Inggris) dan menduplikasi input pencarian di halaman artikel.

**Keputusan:** Halaman artikel memakai layout satu kolom. Konten terkait akan dibangun eksplisit pada Phase 3 dari relasi konten, bukan dari widget generik.

**Konsekuensi:** `sidebar` widget area tetap ada di seed tetapi belum dipakai; dapat dihapus pada Phase 3 bila tidak diperlukan.

## ADR-009 — Aksesibilitas baseline

**Status:** diterima (Phase 1)

- Skip link ke `#main`.
- Satu `<h1>` per halaman, landmark `header`/`nav`/`main`/`footer` dengan label.
- `:focus-visible` global 3px; target sentuh minimum 2.75rem untuk kontrol utama.
- Menu mobile memakai `<details>/<summary>` (tanpa JS untuk membuka), ditutup dengan Escape, dan input pencarian EmDash diberi `aria-label` lewat skrip kecil.
- `prefers-reduced-motion` menonaktifkan transisi/animasi.
- Kontras teks diuji ≥ 4.5:1 untuk teks normal.

**Konsekuensi:** Skrip kecil bergantung pada class internal EmDash (`.emdash-live-search-input`); perlu dicek ulang saat upgrade EmDash.

## ADR-010 — Model konten Phase 2: `products` + `brands` + taxonomy `product_category`

**Status:** diterima (Phase 2), menunggu tinjauan setelah `02-ARCHITECTURE.md` tersedia

**Konteks:** `docs/02-ARCHITECTURE.md` dan dokumen `04`–`10`, `12`–`17` belum ada. PRD hanya menetapkan kebutuhan fungsional (F-02, F-03, F-06) tanpa skema final.

**Keputusan:**
- `products` routable di `/products/{slug}` dengan field: `title`, `excerpt`, `description` (portableText), `featured_image`, `brand` (reference), `related_products` (reference diri), `specifications` (repeater), `price`, `currency`, `availability`, `sku`, `featured`.
- `brands` dibuat sebagai collection **non-routable** (tanpa `urlPattern`) karena belum ada kebutuhan halaman merek dan belum ada data merek nyata.
- Kategori memakai taxonomy bawaan `product_category` (hierarkis) alih-alih collection terpisah, agar arsip kategori memakai mekanisme EmDash (`getTaxonomyTermsWithCacheHint`, filter `where`).

**Konsekuensi:**
- Menambah halaman merek nanti cukup memberi `urlPattern` pada `brands` + route baru; tidak perlu migrasi data.
- Kategori tidak punya body/SEO sendiri; bila nanti butuh konten kategori, perlu collection terpisah.
- `sku` belum unik secara constraint; validasi keunikan harus ditambahkan sebelum dipakai untuk transaksi.

## ADR-011 — Kebijakan harga & ketersediaan yang jujur

**Status:** diterima (Phase 2)

**Konteks:** Tidak ada data harga, mata uang, atau stok nyata. Menampilkan angka placeholder berisiko menyesatkan.

**Keputusan:**
- Harga hanya dirender bila `price` berupa angka valid **dan** `currency` berisi kode non-kosong. Format memakai `Intl.NumberFormat("id-ID")`; kode mata uang tak dikenal tetap ditampilkan agar tidak ambigu.
- Ketersediaan hanya dirender bila nilainya salah satu opsi select (`Tersedia`, `Tidak tersedia`, `Pre-order`).
- Bila kosong, halaman detail menampilkan “Harga belum tersedia” / “Ketersediaan belum tersedia” plus catatan singkat; kartu listing menyembunyikan baris meta.
- Tidak ada tombol beli/checkout/CTA kontak sampai kanal inquiry dikonfigurasi (Phase 6).
- Product/Offer JSON-LD ditunda ke Phase 4 dengan syarat data valid.

**Konsekuensi:** Data bisnis yang belum lengkap tidak pernah dirender sebagai fakta. Perubahan opsi `availability` harus disertai migrasi nilai lama.

## ADR-012 — Produk terkait eksplisit, fallback kategori, `featured` difilter di memori

**Status:** diterima (Phase 2)

**Konteks:** Relasi `related_products` bisa kosong; tipe `WhereValue` pada EmDash 1.3.x tidak menerima boolean sehingga `featured` tidak bisa difilter di query.

**Keputusan:**
- Halaman detail memakai `references.related_products` bila ada. Bila kosong, mengambil produk terbit lain dalam kategori yang sama (kecuali dirinya), maksimal 3.
- Reference lookup tidak menghidrasi taxonomy; `getTermsForEntries("products", ids, "product_category")` dipanggil untuk melengkapi badge kategori pada kartu terkait.
- Beranda mengambil 12 produk terbaru lalu memfilter `featured === true` di memori (maksimal 3 tampil).

**Konsekuensi:** Fallback kategori bisa menampilkan produk yang tidak dikurasi; ini disengaja agar halaman tidak kosong. Filter `featured` di memori perlu diganti query terindeks bila katalog melewati satu halaman kandidat.

## ADR-013 — Verifikasi alur konten memakai HTTP API EmDash + session dev-bypass

**Status:** diterima (Phase 2, khusus development)

**Konteks:** Setup passkey tidak dapat diselesaikan headless dan `emdash content` CLI memerlukan token yang tidak dikeluarkan oleh dev-bypass. Admin UI butuh browser.

**Keputusan:** Verifikasi tulis dilakukan dengan memanggil API internal EmDash memakai cookie session dari `GET /_emdash/api/auth/dev-bypass` dan header `X-EmDash-Request: 1`: `POST /_emdash/api/content/{collection}`, `POST .../{id}/publish`, `DELETE .../{id}`, `DELETE .../{id}/permanent`.

**Konsekuensi:** Endpoint dev-bypass hanya aktif saat `import.meta.env.DEV`. Prosedur ini tidak boleh dipakai di production dan bukan pengganti uji UI admin manual. Entri uji selalu dihapus permanen setelah verifikasi.

## ADR-014 — Upgrade Node.js ke v22.23.4 (user-level)

**Status:** diterima (2026-10-26)

**Konteks:** Astro 7 menolak berjalan di Node v22.22.2 dan mensyaratkan `>=22.23.4`. Mesin pengembangan memakai Fedora 43 dengan Node dari paket sistem; `sudo` tidak tersedia tanpa kata sandi dan tidak ada Node version manager.

**Keputusan:**
- Mengunduh tarball resmi `node-v22.23.4-linux-x64` dari `nodejs.org`, memverifikasi checksum SHA-256 terhadap `SHASUMS256.txt`, lalu mengekstrak ke `~/.local/opt/`.
- Membuat symlink `node`, `npm`, `npx`, `corepack` di `~/.local/bin` (sudah lebih awal di `PATH` daripada `/usr/bin`).
- Memasang ulang dependency dengan `npm ci` memakai Node baru, termasuk native binding (`@libsql`, `sharp`, `lightningcss`, `@astrojs/compiler`).

**Konsekuensi:**
- Shell baru otomatis memakai Node v22.23.4; tidak perlu mengubah paket sistem.
- Upgrade Node di masa depan cukup mengganti symlink `~/.local/opt/node` dan menjalankan `npm ci`.
- CI dan server produksi harus dipasangi versi yang sama; versi ini belum diuji pada runtime deployment final.
- Perubahan tidak tercatat di repository (di luar proyek) sehingga harus didokumentasikan di `README`/pipeline saat deployment disiapkan.

## ADR-015 — Penulis artikel memakai bylines EmDash

**Status:** diterima (Phase 3)

**Konteks:** PRD F-04 meminta artikel memiliki penulis. EmDash 1.3 menyediakan entitas **bylines** yang terhubung ke kredit konten, lengkap dengan nama tampilan, bio, avatar, dan label peran. Membuat collection `authors` sendiri akan menduplikasi fitur bawaan dan memutus integrasi admin.

**Keputusan:**
- Penulis artikel menggunakan bylines EmDash (`bylines` di root seed + `bylines` pada entri konten), bukan collection kustom.
- Seed berisi satu byline DEMO (`tim-demo`) dengan bio yang menyatakan dirinya fiktif.
- Halaman detail menampilkan byline inline di header dan kotak “Tentang penulis” dengan bio; kartu artikel menampilkan nama penulis.

**Konsekuensi:**
- Avatar byline dirender dari `avatarStorageKey` melalui endpoint media EmDash, dengan fallback inisial bila tidak ada avatar.
- Bila nanti butuh halaman penulis publik, route dapat dibangun di atas byline yang sudah ada tanpa migrasi model.
- Bio/avatar adalah data DEMO sampai penulis sungguhan diisi melalui admin.

## ADR-016 — Daftar isi dirender server dengan anchor hasil generate

**Status:** diterima (Phase 3)

**Konteks:** Artikel panjang membutuhkan daftar isi, tetapi menambah JavaScript untuk scroll-spy/TOC memperbesar bundle dan tidak perlu untuk kebutuhan dasar. Editor EmDash tidak menjamin setiap heading memiliki anchor manual.

**Keputusan:**
- `annotateHeadings()` memindai blok Portable Text `h2`/`h3`, membuat slug stabil dari teks (dengan sufiks numerik untuk duplikat), menempelkan `_tocId`, dan mengembalikan daftar heading.
- `PortableBlock.astro` merender elemen heading dengan `id` tersebut; `TableOfContents.astro` merender tautan anchor dari data yang sama.
- Desktop memakai rail sticky; di bawah 64rem rail disembunyikan dan diganti `<details>` di atas isi artikel. Tidak ada JavaScript.

**Konsekuensi:**
- Anchor berubah bila teks heading diedit; tautan lama ke bagian tersebut bisa putus. Belum ada mekanisme override anchor manual.
- Hanya `h2`/`h3` yang masuk daftar isi; heading di dalam blok kustom tidak terdeteksi.
- Bila nanti butuh penanda bagian aktif saat scroll, JavaScript progresif dapat ditambahkan tanpa mengubah markup dasar.

## ADR-017 — Urutan referensi pada seed harus menunjuk entri lebih awal

**Status:** diterima (Phase 3)

**Konteks:** Seed EmDash menyelesaikan `$ref:` saat entri target sudah dibuat. Referensi ke entri yang muncul **setelah** entri sumber akan dilewati dengan peringatan, dan pada `--on-conflict update` referensi tersebut hilang.

**Keputusan:**
- Semua nilai `$ref:` di `seed.json` hanya menunjuk entri yang posisinya lebih awal di array `content`.
- Artikel pertama (`panduan-memilih-produk-demo`) sengaja tidak memiliki `related_posts` eksplisit; halaman detail memakai fallback kategori yang sama. Artikel lain menunjuk artikel pertama.
- Seed diverifikasi dengan menerapkannya berulang (`--on-conflict update`) tanpa peringatan referensi.

**Konsekuensi:**
- Menambah relasi baru harus memperhatikan urutan array; dokumentasi ini menjadi pengingat.
- Relasi dua arah memerlukan salah satu sisi memakai fallback atau dipasang setelah kedua entri ada.
- Bila seed dijalankan pada database kosong, fallback kategori memastikan halaman artikel pertama tetap memiliki bacaan lanjutan.

## ADR-018 — Satu origin publik untuk canonical, OG, sitemap, dan robots

**Status:** diterima (Phase 4)

**Konteks:** Metadata yang dibangun dari `Astro.url.origin` mengikuti host request. Di balik reverse proxy TLS, origin internal (`http://...`) berbeda dari origin publik (`https://...`), sehingga canonical dan sitemap bisa salah. EmDash sendiri punya `getPublicOrigin()` internal dengan urutan: `config.siteUrl` → `EMDASH_SITE_URL`/`SITE_URL` → origin request.

**Keputusan:**
- `src/utils/site-url.ts` menjadi satu-satunya tempat resolusi origin, dengan urutan: site setting `url` → `config.siteUrl` → `process.env.EMDASH_SITE_URL`/`SITE_URL` → `import.meta.env` (build-time) → origin request.
- `Base.astro` memakai helper ini untuk canonical, `siteUrl` JSON-LD, dan gambar sosial absolut.
- `getSeoMeta()` pada halaman konten menerima origin yang sama, sehingga canonical dari SEO panel tetap konsisten.
- Canonical membuang query string; halaman `noindex` tidak mengeluarkan canonical sama sekali.

**Konsekuensi:**
- Produksi wajib mengisi `EMDASH_SITE_URL` (atau site setting `url`). Tanpa itu perilaku kembali ke origin request.
- Halaman pagination (`?cursor=`) dikanonikalkan ke halaman pertama.
- Redirect bawaan EmDash tetap memakai origin request pada header `Location`; ini tidak memengaruhi canonical.

## ADR-019 — JSON-LD artikel via page context, Product ditunda

**Status:** diterima (Phase 4)

**Konteks:** `EmDashHead` membangun JSON-LD dari `PublicPageContext`. `pageType: "article"` + `canonical` + `articleMeta` menghasilkan `BlogPosting`; tipe lain menghasilkan `WebSite`. Product/Offer membutuhkan harga, mata uang, dan ketersediaan yang belum tersedia.

**Keputusan:**
- Artikel mengirim `pageType="article"`, `articleMeta` (published, modified, author), dan canonical sehingga `BlogPosting` dirender lengkap dengan `image`, `url`, tanggal, penulis, dan publisher.
- Produk dan halaman statis tetap `pageType="website"`; tidak ada `Product`/`Offer` JSON-LD sampai data penawaran valid tersedia.
- Tidak menulis JSON-LD manual di template.

**Konsekuensi:**
- Halaman produk saat ini mendapat JSON-LD `WebSite` bawaan EmDash (bukan `Product`). Ini bukan markup yang salah, tetapi belum memberi rich result produk.
- Saat harga/stok tersedia, tambahkan `Product` JSON-LD lewat kontribusi page metadata/plugin dan uji dengan validator; jangan menduplikasi tag.
- Author JSON-LD berupa `Person` dengan nama tampilan; URL profil belum ada.

## ADR-020 — Gambar sosial default berupa placeholder DEMO

**Status:** diterima (Phase 4)

**Konteks:** Belum ada brand guideline atau aset sosial resmi. Halaman tanpa gambar utama tetap membutuhkan `og:image` agar tautan yang dibagikan tidak kosong.

**Keputusan:**
- Menyediakan `public/og-default-demo.png` (1200×630) yang secara eksplisit menulis “DEMO — ganti gambar sosial sebelum publikasi”.
- `Base.astro` memakai urutan: gambar entri/SEO panel → `settings.seo.defaultOgImage.url` → placeholder DEMO.
- Admin dapat mengganti default melalui Site Settings tanpa mengubah kode.

**Konsekuensi:**
- Placeholder tidak boleh dipakai di produksi; ganti melalui Site Settings atau ganti file dan perbarui dokumentasi.
- Placeholder memakai token warna provisional, bukan identitas brand final.

## ADR-021 — Redirect lama memakai fitur bawaan EmDash + seed

**Status:** diterima (Phase 4)

**Konteks:** Entri DEMO `welcome` dihapus permanen; tautan lama ke `/posts/welcome` sebaiknya tidak berakhir 404. EmDash menyediakan redirect manager dan dukungan `redirects` di seed.

**Keputusan:**
- Menambahkan redirect 301 `/posts/welcome` → `/posts` di seed, sehingga dapat direproduksi di environment baru.
- Redirect produksi berikutnya ditambahkan lewat admin atau seed setelah URL lama diketahui; tidak ada daftar manual di kode.

**Konsekuensi:**
- Redirect seed diberi `groupName: "DEMO"` agar mudah dikenali dan dihapus.
- Redirect mengembalikan `Location` absolut berdasarkan origin request; canonical tetap memakai origin publik terkonfigurasi.

## ADR-022 — SEO Review dibangun sebagai plugin native EmDash dengan Block Kit

**Status:** diterima (Phase 5)

**Konteks:** Roadmap Phase 5 meminta UI pratinjau SERP, audit, skor, dan publish gate. EmDash 1.3 menyediakan `editorPanels` untuk panel di editor konten, route plugin untuk data panel, Block Kit (`@emdash-cms/blocks`) untuk UI deklaratif, dan hook `content:beforePublish` untuk kebijakan publikasi. Membangun UI React kustom atau halaman admin terpisah akan menduplikasi mekanisme editor dan gate.

**Keputusan:**
- SEO Review adalah plugin native `definePlugin` dengan entrypoint `src/plugins/seo-review/index.ts`, didaftarkan di `astro.config.mjs` sebagai `format: "native"`.
- Panel didaftarkan lewat `admin.editorPanels` untuk `posts`, `products`, dan `pages`; route `panel` mengembalikan blok Block Kit, bukan HTML/React.
- Kapabilitas plugin dibatasi: `content:read`, `content:revisions:read`, `schema:read`, `hooks.content-policy:register`.
- Route panel memakai permission `content:read_drafts`; dispatch editor EmDash tetap menegakkan kepemilikan entri (`content:edit_own`/`edit_any`).
- Logika audit dan adapter dipisahkan ke `src/lib/seo-review/` sebagai modul murni yang dapat diuji tanpa CMS.

**Konsekuensi:**
- Panel mengikuti gaya dan batasan Block Kit (teks biasa, bukan Markdown); pratinjau SERP adalah simulasi, bukan render HTML Google.
- Plugin berjalan in-process dengan akses penuh host; kapabilitas tetap ditegakkan oleh `PluginContextFactory`, tetapi tidak ada isolasi sandbox.
- Menambah koleksi yang diaudit cukup mengubah daftar `REVIEWED_COLLECTIONS` dan panel; gate mengikuti daftar yang sama.
- Dependency `@emdash-cms/blocks` menambah ukuran bundle admin; warning chunk > 500 kB tetap ada dan tidak memengaruhi halaman publik.

## ADR-023 — Panel mengaudit revisi draf terakhir yang tersimpan

**Status:** diterima (Phase 5)

**Konteks:** Acceptance Phase 5 mensyaratkan UI memakai data draf dan konsisten dengan output final. Baris konten EmDash menyimpan data live dan `draftRevisionId`; slug yang diedit distaging sebagai `_slug` di revisi draf. Membaca hanya baris live akan menampilkan konten terbit, bukan yang sedang diedit.

**Keputusan:**
- Panel memuat baris konten (`ctx.content.get`) lalu menggabungkannya dengan revisi draf (`ctx.content.getRevision`) bila `draftRevisionId` ada.
- Kunci berawalan `_` dibuang dari data revisi; `_slug` dipakai sebagai slug efektif bila ada, meniru `hydrateDraftData()` milik EmDash.
- Publish hook memakai data yang sudah dihidrasi EmDash (`event.content`), sehingga gate menilai data yang benar-benar akan diterbitkan.
- Panel menyatakan secara eksplisit bahwa perubahan yang belum disimpan tidak terlihat.

**Konsekuensi:**
- Pengguna harus menyimpan draf sebelum panel menampilkan perubahan terbaru.
- Bila revisi draf hilang/rusak, panel jatuh ke data live; publish gate tetap memakai hidrasi ketat EmDash dan dapat menolak jika hidrasi gagal.
- Perilaku ini bergantung pada bentuk internal revisi EmDash (`_slug`); perlu ditinjau saat upgrade mayor.

## ADR-024 — Publish gate hanya memblokir masalah wajib

**Status:** diterima (Phase 5)

**Konteks:** Gate yang memblokir semua temuan akan menghambat alur editorial normal (misalnya konten pendek atau deskripsi memakai tagline). Sebaliknya, gate yang tidak memblokir apa pun tidak memenuhi tujuan Phase 5.

**Keputusan:**
- Gate `content:beforePublish` hanya memblokir tiga kondisi: judul halaman kosong, konten utama kosong (tanpa teks dan tanpa blok media), dan slug kosong.
- Deskripsi yang jatuh ke tagline situs, panjang judul/deskripsi, alt gambar, konten tipis, tautan rusak, dan canonical berbeda tetap berupa peringatan/saran dan **tidak** memblokir.
- Bila audit gate sendiri gagal (error tak terduga), hook mencatat error dan **tidak** membatalkan publikasi; kegagalan plugin tidak boleh mengunci CMS.
- Alasan penolakan dikembalikan sebagai pesan `PUBLISH_REJECTED` yang menyebut temuan wajib.

**Konsekuensi:**
- Konten yang lolos gate belum tentu “baik” secara SEO; skor dan checklist tetap menjadi panduan.
- Perubahan cakupan gate harus disertai pembaruan unit test dan dokumentasi.
- Gate berjalan untuk ketiga koleksi; koleksi lain tidak terpengaruh.

## ADR-025 — Skor audit memakai bobot tetap dan dilabeli panduan internal

**Status:** diterima (Phase 5)

**Konteks:** Skor numerik mudah disalahartikan sebagai prediksi peringkat Google. Bobot arbitrer juga dapat menyesatkan bila tidak dijelaskan.

**Keputusan:**
- Skor = 100 dikurangi total bobot temuan, dibatasi 0–100.
- Bobot tetap: wajib 25, peringatan 8, saran 2, info 0.
- Panel menampilkan rincian bobot dan teks “panduan editorial internal, bukan prediksi peringkat Google”.
- Label skor: “Publikasi diblokir” bila gate aktif, “Baik” ≥ 85, “Cukup” ≥ 70, selain itu “Perlu perbaikan”.
- Pemeriksaan tautan lokal rusak hanya berjalan di panel karena memerlukan daftar path terbit; publish hook melewatinya (`knownLocalPaths: null`) agar tetap cepat.

**Konsekuensi:**
- Skor tidak membandingkan antar-situs dan tidak mengukur Core Web Vitals, kecepatan, atau crawlability.
- Menambah pemeriksaan baru mengubah skor; bobot harus ditinjau agar tidak menumpuk hukuman untuk masalah sejenis.
- Pemeriksaan tautan di panel memakai maksimal 200 entri terbit per koleksi; katalog yang jauh lebih besar dapat melewatkan path lama (tidak ada positif palsu, tetapi bisa ada negatif palsu).

## ADR-026 — CTA kontak config-driven, tanpa form atau penyimpanan lead

**Status:** diterima (Phase 6)

**Konteks:** Phase 6 meminta CTA WhatsApp/kontak yang benar-benar dikonfigurasi, dengan opsi form hanya bila pemilik menginginkan penyimpanan lead. Pemilik memilih WhatsApp + email dan **tidak** memilih form. Nomor/email sebenarnya belum diberikan, sehingga CTA tidak boleh memakai nilai karangan atau menampilkan tautan rusak.

**Keputusan:**
- Nomor dan email dibaca dari env server `INQUIRY_WHATSAPP_NUMBER` dan `INQUIRY_EMAIL`, dideklarasikan lewat `env.schema` Astro dengan `context: "server"`, `access: "secret"`, dan `optional: true`.
- Halaman produk meresolusi konfigurasi sekali, mencatat peringatan bila nilai tidak valid, dan meneruskan hasilnya ke `InquiryCta`.
- Hanya kanal valid yang dirender. Bila tidak ada kanal valid, CTA diganti tombol `disabled` dan pesan “Kanal kontak belum tersedia”; tidak ada tautan eksternal atau status sukses palsu.
- Pesan WhatsApp/email memuat judul produk dan URL canonical produk, sehingga admin mengetahui konteks permintaan.
- Tidak ada form, endpoint inquiry, tabel lead, atau pengiriman email server-side. Situs tidak menyimpan isi pesan; catatan privasi ditampilkan di CTA.
- WhatsApp membuka tab baru dengan `rel="noopener noreferrer"`; email memakai `mailto:`.

**Konsekuensi:**
- CTA produksi tetap nonaktif sampai env diisi. Ini disengaja dan harus dilaporkan sebagai blocker data, bukan diisi dengan nomor contoh.
- Mengubah nilai kontak memerlukan restart proses; nilai tidak dirahasiakan tetapi tidak dikirim ke bundle client.
- Karena tidak ada penyimpanan, belum ada spam control/rate limit. Bila form ditambahkan nanti, diperlukan validasi server, persetujuan privasi, dan akses admin terbatas (sesuai PRD F-07).
- CTA hanya ada di halaman detail produk; halaman kontak khusus dan CTA site-wide ditunda.

## ADR-027 — Validasi nomor WhatsApp dan pembentukan tautan inquiry

**Status:** diterima (Phase 6)

**Konteks:** `wa.me` membutuhkan nomor internasional tanpa `+`, spasi, atau tanda baca. Situs tidak mengetahui kode negara pengguna/pemilik, sehingga nomor lokal berawalan `0` tidak dapat dikonversi dengan aman. Tautan `mailto:` juga bisa rusak bila alamat mengandung karakter query.

**Keputusan:**
- Normalisasi WhatsApp menerima `+`, digit, spasi, titik, tanda hubung, dan tanda kurung; hanya digit yang disimpan. Nomor harus 8–15 digit dan tidak boleh berawalan `0`.
- Nomor yang tidak valid dianggap tidak dikonfigurasi; kanal lain tetap dirender. Peringatan server tidak mencantumkan nilai mentah.
- Email divalidasi dengan pola konservatif (karakter umum, tanpa spasi/`?`/`&`/`#`), maksimal 254 karakter.
- Judul, URL, subjek, dan body di-encode dengan `encodeURIComponent` sebelum dimasukkan ke tautan.
- Unit test mencakup nomor internasional valid, nomor lokal/terlalu pendek/terlalu panjang/berisi huruf, email valid/tidak valid, konfigurasi kosong, dan encoding pesan.

**Konsekuensi:**
- Pemilik wajib memberi nomor format internasional (mis. `+62 ...`); nomor lokal akan ditolak dengan peringatan.
- Tidak ada inferensi kode negara atau konversi otomatis, sehingga tidak ada tebakan yang bisa menghasilkan tautan ke nomor salah.
- Perubahan aturan validasi harus disertai pembaruan test dan dokumentasi env.

## ADR-028 — CSP publik dengan nonce, CSP admin EmDash tidak ditimpa

**Status:** diterima (Phase 7)

**Konteks:** EmDash sudah memasang baseline header dan CSP ketat untuk `/_emdash/*`, tetapi halaman publik belum punya CSP. Astro punya fitur `security.csp`, tetapi fitur itu global dan dapat bentrok dengan CSP/inline bootstrap admin EmDash. Halaman publik memuat satu inline script header dan beberapa blok `<style>` scoped Astro.

**Keputusan:**
- `src/middleware.ts` menambahkan CSP hanya untuk path non-`/_emdash`.
- Nonce acak per request dibuat dengan `node:crypto`, disimpan di `Astro.locals.cspNonce`, dan dipakai inline script header.
- `script-src 'self' 'nonce-…'`; tidak ada `'unsafe-inline'` untuk script.
- `style-src 'self' 'unsafe-inline'` karena Astro merender scoped style sebagai `<style>` inline.
- `frame-ancestors 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `connect-src 'self'`.
- `X-Frame-Options: SAMEORIGIN` disetel eksplisit untuk publik; CSP admin EmDash dibiarkan.
- HSTS hanya ditambahkan bila request HTTPS langsung atau `X-Forwarded-Proto: https`.
- Header memakai pola set-if-absent agar kebijakan host/CDN yang lebih ketat tetap menang.
- Saat `astro dev` saja, `script-src` menambah `'unsafe-eval'` dan `connect-src` menambah `ws:`/`wss:` untuk Vite HMR; build produksi tidak memuatnya.

**Konsekuensi:**
- Inline script baru di halaman publik wajib memakai nonce atau dipindah ke modul same-origin; jika tidak, akan diblokir.
- `style-src 'unsafe-inline'` melemahkan perlindungan CSS injection, tetapi tidak mengeksekusi script.
- Reverse proxy wajib meneruskan `X-Forwarded-Proto` agar HSTS aktif di balik TLS termination.
- Astro CSP global tidak diaktifkan agar admin tetap berfungsi.

## ADR-029 — Audit situs dan launch check sebagai gerbang rilis

**Status:** diterima (Phase 7)

**Konteks:** Pemeriksaan SEO, aksesibilitas, header, sitemap, dan data produksi sebelumnya manual dan mudah terlewat. Sebagian pemeriksaan memerlukan server berjalan; sebagian lain cukup membaca file/env.

**Keputusan:**
- `scripts/site-audit.mjs` (tanpa dependency) mengaudit route inti + URL sitemap: status, title/description/canonical/robots, OG, JSON-LD, heading, alt, ID duplikat, link safety, label dasar, header keamanan, robots, dan admin surface. Mode `--production` memeriksa dev-bypass/API admin.
- `scripts/launch-check.ts` memeriksa `EMDASH_ENCRYPTION_KEY`, `EMDASH_SITE_URL`, kontak, marker DEMO di seed, file sensitif terlacak, dan keberadaan dokumen wajib. Mode `--staging` menurunkan DEMO/kontak menjadi warning.
- Keduanya dijalankan manual/CI; `check:launch` sengaja gagal sampai data produksi tersedia.
- `audit:site` memerlukan server; `check:launch` tidak.

**Konsekuensi:**
- Audit statis tidak menggantikan browser/E2E, screen reader, atau Core Web Vitals lapangan.
- Menambah route/header/metadata baru harus disertai pembaruan audit.
- `check:launch` akan gagal selama DEMO/domain/kontak belum final; ini disengaja, bukan regresi.

## ADR-030 — Override zod 4.6.7 untuk menutup advisory memory exhaustion

**Status:** diterima (Phase 7)

**Konteks:** `npm audit` melaporkan 6 high dari `zod@4.5.4` (GHSA-mrhx-c7xc-m3w5, CWE-770). EmDash dan paket `@emdash-cms/*` mem-pin `zod` tepat 4.5.4, sehingga `npm audit fix` tidak menawarkan perbaikan tanpa perubahan breaking.

**Keputusan:**
- Tambahkan `"overrides": { "zod": "4.6.7" }` di `package.json`.
- Verifikasi ulang: `npm ls zod` (semua 4.6.7), `npm audit` (0), typecheck, 33 test, build, dan `emdash doctor` semuanya lulus.

**Konsekuensi:**
- Override berada di luar jaminan versi EmDash; tinjau ulang setiap upgrade EmDash.
- Bila EmDash membutuhkan perilaku spesifik 4.5.4, override harus dilepas dan risiko didokumentasikan.
- Advisory ini adalah DoS memory, bukan eksekusi kode; tetap ditutup karena murah dan kompatibel.

## ADR-031 — Backup database di-untrack; history lama masih menjadi blocker

**Status:** diterima (Phase 7)

**Konteks:** `data.db.bak-20261026` terlacak di Git dan sudah ada di remote `main`. File berisi user dev dan konten demo; pemeriksaan tidak menemukan token/kredensial aktif. Database dan upload tidak boleh berada di repository.

**Keputusan:**
- Jalankan `git rm --cached data.db.bak-20261026` (file lokal tetap ada).
- Tambahkan `data.db.*` ke `.gitignore` di samping `data.db` dan `data.db-*`.
- Dokumentasikan prosedur backup/restore di `docs/10-DEPLOYMENT.md`.
- Catat bahwa purge history dan rotasi kunci adalah blocker operasional sebelum repo dianggap aman/publik.

**Konsekuensi:**
- Menghapus dari commit terbaru tidak menghapus data dari history/remote.
- Jika repo pernah publik, `EMDASH_ENCRYPTION_KEY` dan sesi admin harus dianggap perlu rotasi.
- Backup produksi harus disimpan terenkripsi di luar repository dan diuji restore.

## ADR-032 — Admin lokal memakai passkey; dev-bypass hanya fallback

**Status:** diterima (2026-10-28)

**Konteks:** EmDash 1.x tidak memakai username/password; autentikasi admin berbasis **passkey (WebAuthn)**. Wizard setup menolak membuat admin bila `users` sudah berisi baris (`ADMIN_EXISTS`, HTTP 400), sehingga akun sisa `dev@emdash.local` dari dev-bypass memblokir setup permanen. Saat pengujian, `POST /_emdash/api/content/{collection}` juga mengembalikan `401 NOT_AUTHENTICATED` meski sesi valid (GET/PUT/publish 200) pada proses dev server yang dijalankan sebelum reset + setup.

**Keputusan:**
- Akun admin lokal adalah akun passkey asli yang didaftarkan lewat wizard `/_emdash/admin` di browser.
- Untuk mereset jalur setup, gunakan `POST /_emdash/api/setup/dev-reset` (dev-only) setelah snapshot `VACUUM INTO`; jangan menghapus tabel EmDash dengan SQL langsung.
- Setelah reset/setup (atau setelah mengubah konfigurasi/plugin), **restart dev server** sebelum menguji tulis. Gejala state basi: create konten 401 `NOT_AUTHENTICATED` sementara endpoint lain normal.
- `dev-bypass` tetap dipakai untuk uji otomatis/headless dan bukan pengganti uji UI admin; endpoint ini 403 di production.

**Konsekuensi:**
- Passkey terikat ke origin (`localhost:4321`); mengganti host/port memerlukan pendaftaran passkey baru.
- Reset user menghapus seluruh baris `users` (termasuk passkey), tetapi tidak menyentuh koleksi/konten/media.
- Diagnosis 401 pada create tidak boleh disimpulkan sebagai bug otorisasi kode sebelum dev server di-restart dan sesi diuji ulang.

## ADR-033 — DESIGN.md sebagai acuan visual, bukan brand atau data

**Status:** diterima (Phase 8, 2026-10-28)

**Konteks:** `docs/DESIGN.md` mendeskripsikan homepage bergaya "Technova" lengkap dengan nama produk, harga, dan promo contoh. Dokumen itu tidak memuat brand guideline resmi ASATECHID dan sebagian isinya bertentangan dengan `docs/AGENTS.md` §5 (gradient dekoratif, sparkle, animasi) serta larangan mengarang produk/harga/brand.

**Keputusan:**
- DESIGN.md dipakai sebagai acuan **visual dan struktural** (palet, tipografi, spacing, urutan section); istilah "Technova" tidak dipakai di UI, metadata, atau kode.
- Semua nama produk, merek, harga, dan angka diskon di DESIGN.md dianggap placeholder dan **tidak** dimasukkan ke kode maupun seed.
- Kartu produk memakai placeholder yang jujur: `MediaPlaceholder` bertanda DEMO, harga `—`/“Harga belum tersedia”, harga coret hanya bila `compareAtPrice` terisi.
- Gradient dibatasi pada hero dan banner promo; sparkle/animasi ringan dan wajib menghormati `prefers-reduced-motion`.
- Banner promo dan quick category tidak mengarang konten: dirender hanya bila ada sumber data CMS, selain itu section disembunyikan atau memakai empty state.
- Cart dan wishlist tidak menampilkan angka/total palsu sebelum checkout dan penyimpanan tersedia.

**Konsekuensi:**
- Warna dan font dari DESIGN.md tetap provisional; jika brand guideline resmi terbit, token di `src/styles/tokens.css` harus diganti dan kontras diuji ulang.
- Section beranda bisa tampak lebih kosong dari mockup sampai data produk dan promo tersedia; ini disengaja.
- Menambah konten promo nyata memerlukan keputusan model data (site setting atau collection), yang dicatat sebagai open item Phase 8.

## ADR-034 — Script publik dibundel sebagai modul eksternal, bukan inline

**Status:** diterima (Phase 8, 2026-10-28)

**Konteks:** CSP publik memakai `script-src 'self' 'nonce-…'` (ADR-028). Astro meng-inline chunk script yang lebih kecil dari `vite.build.assetsInlineLimit` (default 4096 byte) menjadi `<script type="module">…</script>` tanpa nonce, sehingga browser memblokirnya dan progressive enhancement (menu header, carousel) tidak berjalan. Menambahkan atribut `nonce` pada `<script>` membuat Astro memperlakukannya sebagai `is:inline` (kode mentah, tanpa bundling), sehingga `import` tidak terselesaikan.

**Keputusan:**
- `vite.build.assetsInlineLimit` disetel `0` agar script Astro selalu diemisi sebagai `/_astro/*.js` dan dimuat lewat `src` (diizinkan `script-src 'self'`).
- Semua inisialisasi klien publik dikumpulkan di `src/scripts/public-client.ts` dan diimpor sekali dari `Base.astro`.
- Tidak ada inline script aplikasi di halaman publik; nonce CSP tetap dipakai untuk kebutuhan lain yang benar-benar inline.

**Konsekuensi:**
- Aset kecil (gambar/font yang diimpor lewat CSS/JS) tidak lagi di-inline sebagai data URI; ada tambahan request, tetapi ukurannya kecil.
- Menambah halaman dengan script interaktif cukup menambah initializer di `public-client.ts`; jangan menulis `<script nonce>` berisi `import`.
- Perilaku ini bergantung pada heuristik inlining Astro; tinjau ulang saat upgrade mayor (cek `script-src` di console browser, bukan hanya status 200).
- Ditemukan juga bahwa `scripts/site-audit.mjs` memakai slug kategori hardcoded; audit kini menemukan kategori pertama dari beranda agar tetap valid saat data taxonomy berubah.

## ADR-035 — Realignment storefront mempertahankan route Inggris dan menghapus hero lama

**Status:** diterima (Phase 9, 2026-11-02)

**Konteks:** `docs/DESIGN.md` berubah dari mockup gadget "Technova" menjadi blueprint katalog berbasis audit publik Vins Teknik. Route `/products` dan `/products/category/*` sudah berjalan, memiliki canonical, sitemap, redirect, dan verifikasi SEO. Hero carousel serta banner DEMO berasal dari dokumen lama dan tidak terverifikasi pada referensi baru.

**Keputusan:**
- Pertahankan route publik Inggris (`/products`, `/products/category/*`) sebagai canonical. Route contoh Indonesia dalam DESIGN.md diperlakukan sebagai blueprint informasi, bukan kontrak URL.
- Hapus hero carousel dan seluruh banner promo DEMO dari homepage. Homepage disusun product-first: merek, kategori, produk terbaru, rekomendasi, semua produk, lalu artikel.
- Phase 9 dikerjakan sebagai vertical slice P0: token semantik provisional, header/footer catalog-first, category/brand tiles, product card dense-catalog, homepage, dan katalog dasar.
- Nama, logo, produk, kategori, kontak, pembayaran, kurir, harga, rating, jumlah terjual, stok, dan aset Vins Teknik tidak disalin.
- Cart, wishlist, quantity, checkout, review, tracking, dan promo tidak dirender sebagai aksi aktif sampai data serta backend nyata tersedia.

**Konsekuensi:**
- Tidak ada migrasi URL atau redirect baru pada slice ini; risiko perubahan canonical minimum.
- Warna baru tetap provisional sampai brand guideline ASATECHID tersedia.
- Brand tile awalnya tampil tanpa tautan; ADR-037 kemudian menyetujui tautan ke katalog terfilter merek tanpa mengubah collection menjadi routable.
- Product card hanya memakai field yang tersedia di schema saat ini. Harga pembanding, rating, review count, jumlah terjual, dan stok numerik ditunda sampai model serta sumber datanya disetujui.
- Komponen/script homepage lama (`HeroCarousel`, `PromoBanner`, `QuickCategoryCard`, `FilterTabs`, `hero-carousel.ts`) dihapus setelah pencarian referensi memastikan tidak dipakai lagi.

## ADR-037 - Daftar full-width dan editor terpisah untuk seluruh CRUD admin

**Status:** diterima (2026-12-30)

**Konteks:** Halaman daftar collection admin masih memakai grid `.adm-collection` dua kolom dengan panel editor tersembunyi; kolom 380px tetap memakan ruang sehingga daftar tampak sempit. Halaman tambah/edit juga masih membawa markup dan script daftar yang tidak terpakai. Halaman statis dan redirect masih mencampur form tambah/edit dengan daftar dalam satu halaman.

**Keputusan:**
- Halaman daftar setiap koleksi CRUD hanya memuat panel daftar dengan modifier `.adm-collection--list` (`display: block`) agar memakai lebar penuh; tidak ada form atau script editor tersembunyi.
- Halaman tambah (`/admin/<collection>/new`) dan edit (`/admin/<collection>/<id>`) hanya memuat editor dengan modifier `.adm-collection--editor`, tautan kembali ke daftar, dan script yang hanya menangani formulir.
- Halaman statis dan redirect mengikuti pola route terpisah yang sama; validasi field per-field, peringatan konten Portable Text lanjutan, filter status, dan pagination dipertahankan.
- Kontrak API, nama field payload, dan perilaku simpan/hapus tidak diubah.

**Konsekuensi:**
- Setiap koleksi admin memiliki tiga route (daftar, tambah, edit) dan perubahan markup harus menjaga pasangan ID elemen dengan `requireEl`.
- Perubahan CSS/route baru terlihat di production setelah `npm run build` dan restart aplikasi; build lama tetap menyajikan daftar sempit.
- Tidak ada perubahan schema database atau endpoint API.

## ADR-036 - Filter katalog memakai route kategori dan disclosure mobile

**Status:** diterima (Phase 10, 2026-11-07)

**Konteks:** Referensi Vins Teknik memakai katalog padat dengan filter desktop/mobile. Proyek sudah memiliki route kategori canonical dan pagination cursor, tetapi belum punya shell filter. Filter merek, harga, sorting, dan page-size belum punya kontrak query/data yang aman.

**Keputusan:**
- Tambahkan `CatalogLayout`, sidebar kategori desktop, toolbar hasil, active chip, dan reset.
- Filter kategori memakai link route canonical `/products/category/{slug}`, bukan query baru atau JavaScript client-side.
- Mobile memakai `<details>` keyboard-native. Drawer modal dengan focus trap tidak dibuat karena filter saat ini hanya kumpulan link navigasi; kompleksitas drawer ditunda sampai filter multi-field membutuhkan state sementara.
- Listing menampilkan maksimal 20 produk per cursor page agar lebih dekat ke pola katalog padat tanpa mengubah backend pagination.
- Sorting hanya dilabeli `Terbaru` sesuai query aktual; tidak ada kontrol sorting palsu.

**Konsekuensi:**
- Filter dapat dipakai tanpa JavaScript, URL dapat dibagikan, dan perubahan kategori otomatis mereset cursor.
- Halaman kategori tetap canonical/indexable sesuai keputusan route lama; tidak muncul kombinasi query filter massal.
- Filter merek, harga, drawer modal, page-size, dan sorting menunggu dukungan data/query nyata.
- Pola pengalaman diadaptasi, tetapi brand, aset, data, dan source code Vins Teknik tidak disalin.

