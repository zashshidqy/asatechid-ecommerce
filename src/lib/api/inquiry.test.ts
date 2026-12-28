import assert from "node:assert/strict";
import test from "node:test";

import {
	INQUIRY_HONEYPOT_FIELD,
	normalizeInquiryPhone,
	validateInquirySubmission,
} from "./inquiry.ts";

const NOW = new Date("2026-12-26T12:00:00.000Z");

test("accepts a valid inquiry with email and normalizes fields", () => {
	const result = validateInquirySubmission(
		{
			name: "  Budi Santoso ",
			email: " Budi@Example.COM ",
			message: "  Saya ingin bertanya tentang produk ini.  ",
			productId: "product-demo-beta",
			sourceUrl: "/products/produk-demo-beta",
			consent: true,
			[INQUIRY_HONEYPOT_FIELD]: "",
		},
		NOW,
	);

	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.kind, "accept");
	if (result.kind !== "accept") return;
	assert.deepEqual(result.data, {
		name: "Budi Santoso",
		email: "Budi@Example.COM",
		phone: null,
		message: "Saya ingin bertanya tentang produk ini.",
		productId: "product-demo-beta",
		sourceUrl: "/products/produk-demo-beta",
		consentAt: NOW,
	});
});

test("accepts phone-only inquiries and normalizes local/international input", () => {
	const result = validateInquirySubmission({
		name: "Siti",
		phone: "0812-3456-7890",
		message: "Mohon info ketersediaan produk.",
	});
	assert.equal(result.ok, true);
	if (!result.ok || result.kind !== "accept") return;
	assert.equal(result.data.email, null);
	assert.equal(result.data.phone, "081234567890");
	assert.equal(result.data.consentAt, null);

	assert.equal(normalizeInquiryPhone("+62 812 3456 7890"), "+6281234567890");
	assert.equal(normalizeInquiryPhone("+62 abc 812"), null);
	assert.equal(normalizeInquiryPhone("1234567"), null);
});

test("honeypot entries and non-string honeypot values are silently treated as spam", () => {
	const spam = validateInquirySubmission({
		name: "Bot",
		email: "bot@example.com",
		message: "Pesan spam yang cukup panjang.",
		[INQUIRY_HONEYPOT_FIELD]: "https://spam.example",
	});
	assert.deepEqual(spam, { ok: true, kind: "spam" });

	const numericHoneypot = validateInquirySubmission({
		name: "Bot",
		email: "bot@example.com",
		message: "Pesan spam yang cukup panjang.",
		[INQUIRY_HONEYPOT_FIELD]: 1,
	});
	assert.deepEqual(numericHoneypot, { ok: true, kind: "spam" });
});

test("rejects NUL/control characters and protocol-relative source URLs", () => {
	const nulName = validateInquirySubmission({
		name: "Budi\u0000Santoso",
		email: "budi@example.com",
		message: "Pesan yang cukup panjang untuk lolos.",
	});
	assert.equal(nulName.ok, false);
	if (nulName.ok) return;
	assert.ok(nulName.errors.name);

	const nulMessage = validateInquirySubmission({
		name: "Budi",
		email: "budi@example.com",
		message: "Pesan dengan byte\u0000nul di tengah.",
	});
	assert.equal(nulMessage.ok, false);
	if (nulMessage.ok) return;
	assert.ok(nulMessage.errors.message);

	const normalized = validateInquirySubmission({
		name: "Budi",
		email: "budi@example.com",
		message: "Baris pertama\r\nBaris kedua\tdengan tab.",
	});
	assert.equal(normalized.ok, true);
	if (!normalized.ok || normalized.kind !== "accept") return;
	assert.equal(normalized.data.message, "Baris pertama\nBaris kedua\tdengan tab.");

	for (const sourceUrl of ["//evil.example/x", "/\\evil.example", "/ok\u0000"]) {
		const result = validateInquirySubmission({
			name: "Budi",
			email: "budi@example.com",
			message: "Pesan yang cukup panjang untuk lolos.",
			sourceUrl,
		});
		assert.equal(result.ok, false);
		if (result.ok) return;
		assert.ok(result.errors.sourceUrl, sourceUrl);
	}
});

test("rejects invalid contact, field lengths, and unsafe values with generic errors", () => {
	const tooShort = validateInquirySubmission({
		name: "A",
		email: "not-an-email",
		phone: "abc",
		message: "pendek",
		productId: "bad id!",
		sourceUrl: "https://evil.example/page",
		consent: "yes",
	});
	assert.equal(tooShort.ok, false);
	if (tooShort.ok) return;
	assert.deepEqual(Object.keys(tooShort.errors).sort(), [
		"consent",
		"email",
		"message",
		"name",
		"phone",
		"productId",
		"sourceUrl",
	]);

	const noContact = validateInquirySubmission({
		name: "Budi",
		message: "Pesan yang cukup panjang untuk lolos.",
	});
	assert.equal(noContact.ok, false);
	if (noContact.ok) return;
	assert.equal(noContact.errors.contact, "Email atau nomor telepon wajib diisi.");

	const notObject = validateInquirySubmission(["bukan", "objek"]);
	assert.equal(notObject.ok, false);

	const tooLong = validateInquirySubmission({
		name: "Budi",
		email: "budi@example.com",
		message: "a".repeat(2001),
	});
	assert.equal(tooLong.ok, false);
	if (tooLong.ok) return;
	assert.ok(tooLong.errors.message);
});
