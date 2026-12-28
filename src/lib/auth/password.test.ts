import assert from "node:assert/strict";
import test from "node:test";

import {
	hashPassword,
	PASSWORD_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	validatePasswordStrength,
	verifyPassword,
} from "./password.ts";

test("password strength enforces minimum and maximum length", () => {
	assert.equal(
		validatePasswordStrength("a".repeat(PASSWORD_MIN_LENGTH - 1)).ok,
		false,
	);
	assert.equal(validatePasswordStrength("a".repeat(PASSWORD_MIN_LENGTH)).ok, true);
	assert.equal(
		validatePasswordStrength("a".repeat(PASSWORD_MAX_LENGTH + 1)).ok,
		false,
	);
});

test("hashPassword produces Argon2id hashes that verify only the right password", async () => {
	const password = "kata-sandi-uji-yang-panjang";
	const encoded = await hashPassword(password);

	assert.match(encoded, /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
	assert.equal(await verifyPassword(encoded, password), true);
	assert.equal(await verifyPassword(encoded, "kata-sandi-lain"), false);
});

test("verifyPassword rejects malformed hashes, empty passwords, and non-Argon2id hashes", async () => {
	assert.equal(await verifyPassword("not-a-hash", "apa-saja"), false);
	assert.equal(await verifyPassword("", "apa-saja"), false);
	assert.equal(await verifyPassword("$argon2id$rusak", "apa-saja"), false);
	assert.equal(
		await verifyPassword(
			"$argon2i$v=19$m=19456,t=2,p=1$c2FsdHNhbHRzYWx0$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
			"apa-saja",
		),
		false,
	);
});

test("hashPassword refuses weak passwords", async () => {
	await assert.rejects(() => hashPassword("pendek"), /minimal/i);
});
