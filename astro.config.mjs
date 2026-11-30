import node from "@astrojs/node";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField, memoryCache, sessionDrivers } from "astro/config";
import emdash, { local, s3 } from "emdash/astro";
import { libsql, sqlite } from "emdash/db";

const isVercel = process.env.VERCEL === "1";

function requireVercelEnv(name) {
	const value = process.env[name]?.trim();
	if (!value) throw new Error(`[vercel] Environment variable ${name} wajib diisi.`);
	return value;
}

const vercelEnv = isVercel
	? {
			tursoUrl: requireVercelEnv("TURSO_DATABASE_URL"),
			tursoToken: requireVercelEnv("TURSO_AUTH_TOKEN"),
			redisUrl: requireVercelEnv("REDIS_URL"),
		}
	: undefined;

if (isVercel) {
	for (const name of [
		"S3_ENDPOINT",
		"S3_BUCKET",
		"S3_ACCESS_KEY_ID",
		"S3_SECRET_ACCESS_KEY",
		"S3_REGION",
		"S3_PUBLIC_URL",
		"EMDASH_ENCRYPTION_KEY",
		"EMDASH_SITE_URL",
	]) {
		requireVercelEnv(name);
	}
}

export default defineConfig({
	output: "server",
	adapter: isVercel
		? vercel({
				maxDuration: 60,
			})
		: node({
				mode: "standalone",
			}),
	// Cache memori hanya aman untuk proses Node lokal/tunggal.
	...(isVercel
		? {}
		: {
				cache: {
					provider: memoryCache(),
				},
			}),
	...(vercelEnv
		? {
				session: {
					driver: sessionDrivers.redis({ url: vercelEnv.redisUrl }),
				},
			}
		: {}),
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
	integrations: [
		react(),
		emdash({
			database: vercelEnv
				? libsql({
						url: vercelEnv.tursoUrl,
						authToken: vercelEnv.tursoToken,
						migrationAuthTokenEnv: "TURSO_AUTH_TOKEN",
					})
				: sqlite({ url: "file:./data.db" }),
			storage: isVercel
				? s3()
				: local({
						directory: "./uploads",
						baseUrl: "/_emdash/api/media/file",
					}),
			plugins: [
				{
					id: "seo-review",
					version: "1.0.0",
					entrypoint: "/src/plugins/seo-review/index.ts",
					format: "native",
				},
			],
		}),
	],
	devToolbar: { enabled: false },
});
