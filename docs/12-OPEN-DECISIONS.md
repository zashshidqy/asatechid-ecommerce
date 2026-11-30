# Keputusan Terbuka

Status: Phase 10, 2026-11-24.

Daftar hal yang **belum diputuskan atau datanya belum tersedia**. Sampai ada
keputusan resmi, proyek memakai default aman di kolom kanan. Jangan mengarang
nilai untuk mengisi kolom yang kosong.

| # | Topik | Status | Default aman saat ini | Dibutuhkan untuk |
|---|---|---|---|---|
| 1 | Domain produksi | Belum ada | Preview memakai URL `*.vercel.app`; canonical production final menunggu domain | Canonical, OG, sitemap, Search Console |
| 2 | Nomor WhatsApp resmi | Diterima 2026-11-24; tersimpan di env deployment/lokal, bukan Git | CTA WhatsApp memakai `INQUIRY_WHATSAPP_NUMBER` | Selesai; salin env ke production |
| 3 | Email kontak resmi | Diterima 2026-11-24; tersimpan di env deployment/lokal, bukan Git | CTA email memakai `INQUIRY_EMAIL` | Selesai; salin env ke production |
| 4 | Produk, SKU, harga, stok, kategori, merek | Belum ada | Hanya produk DEMO; harga/stok tidak ditampilkan | Katalog produksi |
| 5 | Brand guideline (warna/font/logo) | Belum ada | Token provisional di `src/styles/tokens.css` | Identitas visual final |
| 6 | Foto/aset produk | Belum ada | Placeholder “Gambar belum tersedia” | Halaman produk final |
| 7 | Target deployment | Vercel dipilih sebagai target pertama; belum deploy | Lokal tetap Node/SQLite; production memakai Vercel + Turso + R2 + Redis | Credential, migrasi, verifikasi persistence |
| 8 | Provider pembayaran | Belum ada | Tidak ada checkout/pembayaran | Phase 11 |
| 9 | Ongkir, pajak, retur | Belum ada | Tidak ada klaim kebijakan | Phase 11, halaman kebijakan |
| 10 | Halaman legal (privasi, syarat, retur) | Belum ada | Tidak ada form/lead; belum ada halaman legal final | Publikasi produksi |
| 11 | Kode verifikasi Search Console/Bing | Belum ada | Tidak ada file/kode verifikasi palsu | Submit sitemap |
| 12 | Analytics/tracking | Belum diputuskan | Tidak ada analytics/pihak ketiga | Pengukuran traffic |
| 13 | Locale konten EmDash | Masih `en` | Konten ditulis Indonesia; locale CMS tidak diubah | Konsistensi i18n |
| 14 | Data DEMO | Masih ada | Semua ditandai DEMO; `check:launch` gagal | Publikasi produksi |
| 15 | Backup/retensi | Belum diputuskan | Prosedur di `docs/10-DEPLOYMENT.md`; retensi contoh 7 harian + 4 mingguan | Operasi produksi |
| 16 | Admin users & role | Hanya user dev/lokal | Passkey admin; akses dibatasi | Operasi produksi |
| 17 | Storage media produksi | Cloudflare R2 dipilih untuk Vercel; credential belum ada | Local `uploads/` tetap untuk development | Bucket, API token, public URL, backup |
| 18 | Email pengiriman server-side | Belum ada | Tidak ada pengiriman email | Form/notifikasi |
| 19 | Git history `data.db` | Ada di history + remote | File di-untrack; history belum dipurge | Repo aman/publik |
| 20 | Rotasi `EMDASH_ENCRYPTION_KEY` | Belum | Kunci lokal ada; rotasi belum | Jika history dianggap bocor |
| 21 | Kebijakan privasi CTA | Belum final | CTA menyatakan situs tidak menyimpan pesan | Publikasi produksi |
| 22 | Nama merek/legal entity | Belum ada | “ASATECHID Commerce” (placeholder) | Footer/legal/SEO |
| 23 | Model promo | Belum ada | Section promo disembunyikan; tidak ada banner DEMO | Promo homepage/detail |
| 24 | Rating, review, jumlah terjual, stok numerik | Belum ada | Field tidak ditampilkan | Kartu/detail produk lengkap |
| 25 | Galeri, berat, minimum order | Belum ada | Satu gambar utama + spesifikasi yang tersedia | Detail produk/fulfillment |
| 26 | Halaman merek publik | Filter katalog per merek tersedia di `/products/brand/{id}`; profil/directory merek penuh belum diputuskan | Tile logo menaut ke katalog merek | Profil/directory merek penuh |
| 27 | Provider pelacakan resi/chat/aplikasi | Belum ada | Fitur tidak dirender | Fitur P1/P2 Phase 9 |

## Keputusan yang sudah diambil

Lihat `docs/DECISIONS.md` (ADR-001…ADR-041). Yang paling relevan untuk launch:

- ADR-026/027: CTA kontak config-driven, tanpa form/lead.
- ADR-028: CSP publik + nonce, HSTS, header keamanan.
- ADR-029: audit situs & launch check sebagai gerbang rilis.
- ADR-035: route `/products` dipertahankan; hero/banner DEMO lama dihapus; realignment dimulai sebagai vertical slice P0.

## Cara menutup keputusan

1. Pemilik memberi nilai/keputusan resmi (bukan contoh).
2. Update `.env`/seed/konten, lalu jalankan `npm run check:launch`.
3. Jalankan `npm run audit:site -- --base <origin> --production`.
4. Catat keputusan di `docs/DECISIONS.md` dan perubahan di
   `docs/CHANGELOG.md`.
5. Hapus baris terkait dari tabel ini atau tandai selesai.
