import { hash, verify } from "@node-rs/argon2";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * OWASP-recommended baseline for Argon2id (19 MiB, 2 passes, 1 thread).
 * The algorithm option is intentionally left to the library default, and the
 * resulting PHC string is checked to guarantee it is actually Argon2id.
 */
export const ARGON2_OPTIONS = {
	memoryCost: 19456,
	timeCost: 2,
	parallelism: 1,
	outputLen: 32,
};

export type PasswordValidationResult =
	| { ok: true }
	| { ok: false; message: string };

export function validatePasswordStrength(password: string): PasswordValidationResult {
	if (typeof password !== "string") {
		return { ok: false, message: "Kata sandi tidak valid." };
	}
	const length = Array.from(password).length;
	if (length < PASSWORD_MIN_LENGTH) {
		return {
			ok: false,
			message: `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`,
		};
	}
	if (length > PASSWORD_MAX_LENGTH) {
		return {
			ok: false,
			message: `Kata sandi maksimal ${PASSWORD_MAX_LENGTH} karakter.`,
		};
	}
	return { ok: true };
}

export async function hashPassword(password: string): Promise<string> {
	const validation = validatePasswordStrength(password);
	if (!validation.ok) throw new Error(validation.message);

	const encoded = await hash(password, ARGON2_OPTIONS);
	if (!encoded.startsWith("$argon2id$")) {
		throw new Error("Algoritma hashing tidak didukung.");
	}
	return encoded;
}

export async function verifyPassword(
	encodedHash: string,
	password: string,
): Promise<boolean> {
	if (
		typeof encodedHash !== "string" ||
		!encodedHash.startsWith("$argon2id$") ||
		typeof password !== "string" ||
		password.length === 0 ||
		password.length > 256
	) {
		return false;
	}

	try {
		return await verify(encodedHash, password);
	} catch {
		return false;
	}
}
