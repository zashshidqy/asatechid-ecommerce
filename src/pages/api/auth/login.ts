import type { APIRoute } from "astro";
import { isDatabaseConfigured } from "../../../lib/db/client.ts";
import {
	findUserByEmail,
	markUserLogin,
	normalizeUserEmail,
} from "../../../lib/db/repositories/users.ts";
import {
	createSessionForUser,
	getSessionSecret,
	sessionCookieOptions,
	SESSION_COOKIE_NAME,
	shouldUseSecureCookies,
} from "../../../lib/auth/session.ts";
import { deleteExpiredSessions } from "../../../lib/db/repositories/sessions.ts";
import { verifyPassword } from "../../../lib/auth/password.ts";
import { jsonResponse, methodNotAllowed } from "../../../lib/http/json.ts";
import { readLimitedJson } from "../../../lib/http/request.ts";
import { resolveClientIp } from "../../../lib/security/client-ip.ts";
import { createRateLimiter } from "../../../lib/security/rate-limit.ts";
import { createHash } from "node:crypto";

export const prerender = false;

const LOGIN_BODY_LIMIT_BYTES = 4 * 1024;
const loginLimiter = createRateLimiter({
	limit: 10,
	windowMs: 15 * 60 * 1000,
	maxKeys: 2000,
});

// A valid Argon2id hash of a random throwaway string. It is only used to keep
// credential verification timing similar when an email does not exist.
const DUMMY_PASSWORD_HASH =
	"$argon2id$v=19$m=19456,t=2,p=1$V4qgfDWVllaaP8vlmWTH6Q$UPhFPaYRleL17EjMVELplEH4os/L58Oid7oeffodtgA";

function clientKey(
	clientAddress: string | undefined,
	headers: Headers,
): string {
	const ip = resolveClientIp({ clientAddress, headers });
	return createHash("sha256").update(ip).digest("hex");
}

function readCredentials(
	input: unknown,
): { email: string; password: string } | null {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		return null;
	}
	const record = input as Record<string, unknown>;
	if (typeof record.email !== "string" || typeof record.password !== "string") {
		return null;
	}
	const email = normalizeUserEmail(record.email);
	const password = record.password;
	if (!email || email.length > 254) return null;
	if (password.length === 0 || password.length > 256) return null;
	return { email, password };
}

export const POST: APIRoute = async ({
	request,
	clientAddress,
	cookies,
	url,
}) => {
	const limit = loginLimiter.check(
		clientKey(
			typeof clientAddress === "string" ? clientAddress : undefined,
			request.headers,
		),
	);
	if (!limit.allowed) {
		return jsonResponse(
			{ ok: false, error: "Terlalu banyak percobaan. Coba lagi nanti." },
			{
				status: 429,
				headers: { "Retry-After": String(limit.retryAfterSeconds) },
			},
		);
	}

	if (!isDatabaseConfigured() || !getSessionSecret()) {
		console.error("Auth login: database atau SESSION_SECRET belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	const parsedBody = await readLimitedJson(request, LOGIN_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: "Permintaan login tidak valid." },
			{ status: parsedBody.status === 413 ? 413 : 400 },
		);
	}

	const credentials = readCredentials(parsedBody.value);
	if (!credentials) {
		return jsonResponse(
			{ ok: false, error: "Permintaan login tidak valid." },
			{ status: 400 },
		);
	}

	const invalidCredentials = () =>
		jsonResponse(
			{ ok: false, error: "Email atau kata sandi tidak valid." },
			{ status: 401 },
		);

	try {
		const user = await findUserByEmail(credentials.email);
		const hashToVerify = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
		const passwordValid = await verifyPassword(
			hashToVerify,
			credentials.password,
		);
		if (!user || !user.isActive || !passwordValid) {
			return invalidCredentials();
		}

		const session = await createSessionForUser(user.id);
		await markUserLogin(user.id);
		try {
			await deleteExpiredSessions();
		} catch {
			console.error("Auth login: gagal membersihkan sesi kedaluwarsa.");
		}
		const secure = shouldUseSecureCookies(url, request.headers);
		cookies.set(
			SESSION_COOKIE_NAME,
			session.token,
			sessionCookieOptions(secure),
		);
		return jsonResponse(
			{
				ok: true,
				user: { id: user.id, email: user.email, role: user.role },
			},
			{ status: 200 },
		);
	} catch {
		console.error("Auth login: gagal memproses login.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 503 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("POST");
};
