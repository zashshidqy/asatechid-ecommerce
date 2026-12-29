import node from "@astrojs/node";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";

export default defineConfig({
	output: "server",
	adapter: node({
		mode: "standalone",
	}),
	// Simpan cache di dalam proyek (bukan node_modules) agar tidak hilang saat
	// `npm ci` di cPanel menghapus node_modules. Direktori ini di-gitignore.
	cacheDir: "./.astro",
	env: {
		schema: {
			INQUIRY_WHATSAPP_NUMBER: envField.string({
				context: "server",
				access: "secret",
				optional: true,
			}),
			INQUIRY_EMAIL: envField.string({
				context: "server",
				access: "secret",
				optional: true,
			}),
		},
	},
	image: {
		layout: "constrained",
		responsiveStyles: true,
	},
	// Astro meng-inline chunk script kecil (< assetsInlineLimit) ke HTML.
	// Inline script tidak membawa nonce, sehingga diblokir CSP publik
	// (`script-src 'self' 'nonce-…'`). Nonaktifkan inlining agar script
	// diemisi sebagai modul eksternal `/_astro/*.js` (ADR-034).
	vite: {
		plugins: [tailwindcss()],
		build: {
			assetsInlineLimit: 0,
		},
	},
	devToolbar: { enabled: false },
});
