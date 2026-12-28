#!/usr/bin/env node
/**
 * Provisioning akun staf custom (tanpa kata sandi bawaan).
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='...' npm run admin:create
 *
 * Optional:
 *   ADMIN_ROLE=admin|editor   (default: admin)
 *
 * Kata sandi dibaca dari environment agar tidak tersimpan di riwayat shell
 * sebagai argumen perintah. Script tidak pernah mencetak hash atau kata sandi.
 */

import { closeDb, isDatabaseConfigured } from "../src/lib/db/client.ts";
import { createUser, findUserByEmail, normalizeUserEmail } from "../src/lib/db/repositories/users.ts";
import { hashPassword, validatePasswordStrength } from "../src/lib/auth/password.ts";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(message: string): never {
	console.error(`Gagal: ${message}`);
	process.exit(1);
}

async function main(): Promise<void> {
	const email = normalizeUserEmail(process.env.ADMIN_EMAIL ?? "");
	const password = process.env.ADMIN_PASSWORD ?? "";
	const role = (process.env.ADMIN_ROLE ?? "admin").trim();

	if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
		fail("ADMIN_EMAIL wajib diisi dengan alamat email yang valid.");
	}
	if (role !== "admin" && role !== "editor") {
		fail("ADMIN_ROLE harus 'admin' atau 'editor'.");
	}
	const strength = validatePasswordStrength(password);
	if (!strength.ok) {
		fail(`ADMIN_PASSWORD tidak memenuhi syarat: ${strength.message}`);
	}
	if (!isDatabaseConfigured()) {
		fail("DATABASE_URL belum dikonfigurasi.");
	}

	try {
		const existing = await findUserByEmail(email);
		if (existing) {
			console.error(
				"Gagal: email tersebut sudah terdaftar. Script ini tidak mengubah akun yang ada.",
			);
			process.exitCode = 1;
			return;
		}
		const passwordHash = await hashPassword(password);
		const user = await createUser({ email, passwordHash, role });
		console.log(`Akun berhasil dibuat: ${user.email} (peran: ${user.role}).`);
	} catch {
		console.error("Gagal: akun tidak dapat dibuat. Periksa koneksi database dan migration.");
		process.exitCode = 1;
	} finally {
		await closeDb().catch(() => undefined);
	}
}

await main();
