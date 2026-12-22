// Entry point untuk cPanel / Phusion Passenger.
//
// cPanel "Setup Node.js App" menjalankan file ini sebagai proses aplikasi.
// Passenger menyediakan PORT lewat environment; server standalone Astro
// (@astrojs/node mode "standalone") membaca HOST dan PORT dari environment
// lalu mendengarkan port tersebut.
//
// Jalankan `npm run build` sebelum aplikasi ini dijalankan sehingga
// `dist/server/entry.mjs` tersedia.
import "./dist/server/entry.mjs";
