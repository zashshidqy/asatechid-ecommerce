import { normalizeEmail } from "../inquiry/contact.ts";

export const INQUIRY_BODY_LIMIT_BYTES = 16 * 1024;
export const INQUIRY_HONEYPOT_FIELD = "website";
export const INQUIRY_MIN_NAME_LENGTH = 2;
export const INQUIRY_MAX_NAME_LENGTH = 100;
export const INQUIRY_MIN_MESSAGE_LENGTH = 10;
export const INQUIRY_MAX_MESSAGE_LENGTH = 2000;
export const INQUIRY_MAX_SOURCE_URL_LENGTH = 500;

export interface InquirySubmission {
	name: string;
	email: string | null;
	phone: string | null;
	message: string;
	productId: string | null;
	sourceUrl: string | null;
	consentAt: Date | null;
}

export type InquiryValidationResult =
	| { ok: true; kind: "accept"; data: InquirySubmission }
	| { ok: true; kind: "spam" }
	| { ok: false; errors: Record<string, string> };

const PRODUCT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/;
const PHONE_ALLOWED = /^\+?[\d\s().-]+$/;
const CONTROL_OR_WHITESPACE = /[\u0000-\u001f\u007f\s]/;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const CONTROL_CHARS_MESSAGE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(
	value: unknown,
	field: string,
	errors: Record<string, string>,
	maxLength: number,
): string | null {
	if (value === undefined || value === null) return null;
	if (typeof value !== "string") {
		errors[field] = "Nilai tidak valid.";
		return null;
	}
	const trimmed = value.trim();
	if (!trimmed) return null;
	if (trimmed.length > maxLength) {
		errors[field] = `Maksimal ${maxLength} karakter.`;
		return null;
	}
	return trimmed;
}

export function normalizeInquiryPhone(value: string | null | undefined): string | null {
	const trimmed = value?.trim();
	if (!trimmed || !PHONE_ALLOWED.test(trimmed)) return null;
	const compact = trimmed.replace(/[^\d+]/g, "");
	const digits = compact.replace(/\D/g, "");
	if (digits.length < 8 || digits.length > 15) return null;
	return compact;
}

export function validateInquirySubmission(
	input: unknown,
	now: Date = new Date(),
): InquiryValidationResult {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}

	const honeypot = input[INQUIRY_HONEYPOT_FIELD];
	if (
		(typeof honeypot === "string" && honeypot.trim().length > 0) ||
		(typeof honeypot !== "string" && honeypot != null && honeypot !== "")
	) {
		return { ok: true, kind: "spam" };
	}

	const errors: Record<string, string> = {};

	const rawName = typeof input.name === "string" ? input.name.trim() : "";
	if (rawName.length < INQUIRY_MIN_NAME_LENGTH) {
		errors.name = `Minimal ${INQUIRY_MIN_NAME_LENGTH} karakter.`;
	} else if (rawName.length > INQUIRY_MAX_NAME_LENGTH) {
		errors.name = `Maksimal ${INQUIRY_MAX_NAME_LENGTH} karakter.`;
	} else if (CONTROL_CHARS.test(rawName)) {
		errors.name = "Nama mengandung karakter yang tidak diizinkan.";
	}

	// Normalize CRLF/CR line endings first; PostgreSQL rejects NUL bytes and
	// other control characters are never useful in an inquiry message.
	const rawMessage =
		typeof input.message === "string"
			? input.message.replace(/\r\n?/g, "\n").trim()
			: "";
	if (rawMessage.length < INQUIRY_MIN_MESSAGE_LENGTH) {
		errors.message = `Minimal ${INQUIRY_MIN_MESSAGE_LENGTH} karakter.`;
	} else if (rawMessage.length > INQUIRY_MAX_MESSAGE_LENGTH) {
		errors.message = `Maksimal ${INQUIRY_MAX_MESSAGE_LENGTH} karakter.`;
	} else if (CONTROL_CHARS_MESSAGE.test(rawMessage)) {
		errors.message = "Pesan mengandung karakter yang tidak diizinkan.";
	}

	const rawEmail = optionalString(input.email, "email", errors, 254);
	let email: string | null = null;
	if (rawEmail) {
		email = normalizeEmail(rawEmail);
		if (!email) errors.email = "Alamat email tidak valid.";
	}

	const rawPhone = optionalString(input.phone, "phone", errors, 30);
	let phone: string | null = null;
	if (rawPhone) {
		phone = normalizeInquiryPhone(rawPhone);
		if (!phone) errors.phone = "Nomor telepon tidak valid.";
	}

	if (!rawEmail && !rawPhone) {
		errors.contact = "Email atau nomor telepon wajib diisi.";
	}

	const productId = optionalString(input.productId, "productId", errors, 100);
	if (productId && !PRODUCT_ID_PATTERN.test(productId)) {
		errors.productId = "ID produk tidak valid.";
	}

	const sourceUrl = optionalString(
		input.sourceUrl,
		"sourceUrl",
		errors,
		INQUIRY_MAX_SOURCE_URL_LENGTH,
	);
	if (
		sourceUrl &&
		(!sourceUrl.startsWith("/") ||
			sourceUrl.startsWith("//") ||
			sourceUrl.includes("\\") ||
			CONTROL_OR_WHITESPACE.test(sourceUrl))
	) {
		errors.sourceUrl = "Sumber halaman tidak valid.";
	}

	let consentAt: Date | null = null;
	if (input.consent !== undefined && input.consent !== null) {
		if (typeof input.consent !== "boolean") {
			errors.consent = "Nilai persetujuan tidak valid.";
		} else if (input.consent) {
			consentAt = now;
		}
	}

	if (Object.keys(errors).length > 0) {
		return { ok: false, errors };
	}

	return {
		ok: true,
		kind: "accept",
		data: {
			name: rawName,
			email,
			phone,
			message: rawMessage,
			productId: productId && PRODUCT_ID_PATTERN.test(productId) ? productId : null,
			sourceUrl,
			consentAt,
		},
	};
}
