# Keputusan Terbuka

Status: 2026-12-30.

Daftar hal yang **belum diputuskan atau datanya belum tersedia**. Sampai ada keputusan resmi, proyek memakai default aman di kolom kanan. Jangan mengarang nilai untuk mengisi kolom yang kosong.

| # | Topik | Status | Default aman saat ini | Dibutuhkan untuk |
|---|---|---|---|---|
| 1 | Domain produksi | `https://securesystem.id` aktif | `SITE_URL` di env production | Selesai; pastikan konsisten di cPanel |
| 2 | Nomor WhatsApp resmi | Diterima; tersimpan di env, bukan Git | CTA memakai `INQUIRY_WHATSAPP_NUMBER` | Selesai; pastikan ada di env cPanel |
| 3 | Email kontak resmi | Diterima; tersimpan di env, bukan Git | CTA memakai `INQUIRY_EMAIL` | Selesai; pastikan ada di env cPanel |
| 4 | Produk, SKU, harga, stok, kategori, merek resmi | Sebagian berasal dari import/seed; verifikasi pemilik | Data tanpa harga/stok resmi tidak menampilkan klaim | Katalog produksi final |
| 5 | Brand guideline (warna/font/logo) | Belum ada | Token provisional `src/styles/tokens.css` | Identitas visual final |
| 6 | Foto/aset produk resmi | Sebagian media import; verifikasi lisensi/kualitas | Placeholder "Gambar belum tersedia" | Halaman produk final |
| 7 | Target deployment | **cPanel Node.js App (Passenger) + PostgreSQL + media lokal** | Satu app, `media-library/` persisten | Backup/restore & monitoring |
| 8 | Provider pembayaran | Belum ada | Tidak ada checkout/pembayaran | Phase 11 |
| 9 | Ongkir, pajak, retur | Belum ada | Tidak ada klaim kebijakan | Phase 11, halaman kebijakan |
| 10 | Halaman legal (privasi, syarat, retur) | Belum final; teks resmi belum diberikan | Tidak ada halaman/tautan legal yang dikarang; menunggu konten resmi | Publikasi produksi |
| 11 | Kode verifikasi Search Console/Bing | Belum ada | Tidak ada file/kode verifikasi palsu | Submit sitemap |
| 12 | Analytics/tracking | Belum diputuskan | Tidak ada analytics/pihak ketiga | Pengukuran traffic |
| 13 | Data DEMO/SEED | `seed/seed.json` fixture dev (tidak dimuat runtime); `og-default-demo.png` masih ada | `og-default-demo.png` adalah blocker produksi di `check:launch`; data resmi menunggu pemilik | Publikasi final |
| 14 | Backup/retensi | Prosedur ada di `docs/10-DEPLOYMENT.md`; retensi resmi belum ditetapkan | Backup sebelum deploy/migrasi + rutin disarankan | Operasi produksi |
| 15 | Admin users & role | Custom auth Argon2id + sesi DB; provisioning via `admin:create` | Tidak ada password default; role admin/editor | Operasi produksi |
| 16 | Storage media produksi | File lokal persisten `MEDIA_STORAGE_DIR` | `media-library/` di app root, backup terpisah | Selesai untuk cPanel |
| 17 | Email pengiriman server-side | Belum ada | Tidak ada pengiriman email | Form/notifikasi |
| 18 | Purge history Git `data.db` | Backup lama masih ada di history | Repo tidak memuat secret production; rotasi kredensial bila perlu | Repo publik aman |
| 19 | Rotasi password PostgreSQL production | Belum dikonfirmasi selesai | Lakukan rotasi + `unset DATABASE_URL` setelah sesi SSH | Keamanan kredensial |
| 20 | Kebijakan privasi CTA/inquiry | Form inquiry menyimpan data ke PostgreSQL; teks privasi final belum ada | Hanya simpan data yang dikirim pengguna; akses admin-only | Publikasi produksi |
| 21 | Nama merek/legal entity | "ASATECHID Commerce" masih placeholder | Tampilkan nama sesuai konten resmi | Footer/legal/SEO |
| 22 | Model promo | Belum ada | Tidak ada banner promo DEMO | Promo homepage/detail |
| 23 | Rating, review, jumlah terjual, stok numerik | Belum ada | Field tidak ditampilkan | Kartu/detail produk lengkap |
| 24 | Galeri, berat, minimum order | Belum ada | Satu gambar utama + spesifikasi tersedia | Detail produk/fulfillment |
| 25 | Provider pelacakan resi/chat/aplikasi | Belum ada | Fitur tidak dirender | Fitur lanjutan |
| 26 | Housekeeping sesi kedaluwarsa | Dibersihkan saat login sukses | Tidak ada cron khusus; tambah bila traffic tinggi | Operasi jangka panjang |
| 27 | Trusted proxy/IP | `TRUST_PROXY` opt-in; production cPanel disarankan `true` setelah verifikasi header proxy | Default `false` (pakai `clientAddress`) | Rate limit akurat |

## Keputusan yang sudah diambil

Lihat `docs/DECISIONS.md` (ADR-001 s.d. ADR-066). Yang paling relevan:

- ADR-050 s.d. ADR-066: backend custom Drizzle/PostgreSQL, auth admin, media extensionless, importer resync, sitemap/robots custom, resolusi IP via `TRUST_PROXY`, batas offset pagination, penghapusan EmDash.
- ADR-028/029: CSP nonce + HSTS, audit situs & launch check sebagai gerbang rilis.
- ADR-035: route `/products` dipertahankan; hero/banner DEMO lama dihapus.

## Cara menutup keputusan

1. Pemilik memberi nilai/keputusan resmi (bukan contoh).
2. Update env di cPanel/konten admin, lalu jalankan `npm run check:launch`.
3. Jalankan `npm run audit:site -- --base https://securesystem.id --production`.
4. Catat keputusan di `docs/DECISIONS.md` dan perubahan di `docs/CHANGELOG.md`.
5. Tandai baris terkait di tabel ini selesai.
