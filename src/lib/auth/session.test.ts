import assert from "node:assert/strict";
import test from "node:test";

import {
	createSessionForUser,
	generateSessionToken,
	getSessionSecret,
	hashSessionToken,
	readSessionFromCookies,
	requireSessionSecret,
	resolveSessionFromToken,
	SESSION_COOKIE_NAME,
	SESSION_SECRET_MIN_LENGTH,
	sessionCookieOptions,
	shouldUseSecureCookies,
	type CookieReader,
} from "./session.ts";

async function withEnv<T>(
	name: string,
	value: string | undefined,
	run: () => T | Promise<T>,
): Promise<T> {
	const previous = process.env[name];
	if (value === undefined) delete process.env[name];
	else process.env[name] = value;
	try {
		return await run();
	} finally {
		if (previous === undefined) delete process.env[name];
		else process.env[name] = previous;
	}
}

test("session tokens are random base64url values with sufficient entropy", () => {
	const first = generateSessionToken();
	const second = generateSessionToken();
	assert.match(first, /^[A-Za-z0-9_-]{43}$/);
	assert.notEqual(first, second);
});

test("hashSessionToken is keyed, deterministic, and never returns the plaintext", () => {
	const token = "contoh-token-sesi-uji";
	const secret = "s".repeat(SESSION_SECRET_MIN_LENGTH);
	const hash = hashSessionToken(token, secret);

	assert.match(hash, /^[0-9a-f]{64}$/);
	assert.notEqual(hash, token);
	assert.equal(hashSessionToken(token, secret), hash);
	assert.notEqual(hashSessionToken(token, `${secret}-berbeda`), hash);
	assert.notEqual(hashSessionToken(`${token}-berbeda`, secret), hash);
});

test("SESSION_SECRET must be present and meet the minimum length", async () => {
	await withEnv("SESSION_SECRET", undefined, () => {
		assert.equal(getSessionSecret(), null);
		assert.throws(() => requireSessionSecret(), /SESSION_SECRET/);
	});
	await withEnv("SESSION_SECRET", "terlalu-pendek", () => {
		assert.equal(getSessionSecret(), null);
		assert.throws(() => requireSessionSecret(), /SESSION_SECRET/);
	});
	await withEnv("SESSION_SECRET", ` ${"x".repeat(SESSION_SECRET_MIN_LENGTH)} `, () => {
		assert.equal(getSessionSecret(), "x".repeat(SESSION_SECRET_MIN_LENGTH));
		assert.equal(requireSessionSecret(), "x".repeat(SESSION_SECRET_MIN_LENGTH));
	});
});

test("session cookie options are HttpOnly, Strict, and Secure when required", () => {
	assert.deepEqual(sessionCookieOptions(true), {
		path: "/",
		httpOnly: true,
		secure: true,
		sameSite: "strict",
		maxAge: 8 * 60 * 60,
	});
	assert.equal(sessionCookieOptions(false).secure, false);
	assert.equal(sessionCookieOptions(true, 60).maxAge, 60);
});

test("secure cookies are used for HTTPS or production, not plain HTTP development", () => {
	const headers = new Headers();
	assert.equal(
		shouldUseSecureCookies(new URL("https://example.test/admin"), headers, "development"),
		true,
	);
	assert.equal(
		shouldUseSecureCookies(new URL("http://example.test/admin"), headers, "development"),
		false,
	);
	assert.equal(
		shouldUseSecureCookies(new URL("http://example.test/admin"), headers, "production"),
		true,
	);
	assert.equal(
		shouldUseSecureCookies(
			new URL("http://example.test/admin"),
			new Headers({ "x-forwarded-proto": "https, http" }),
			"development",
		),
		true,
	);
});

test("missing cookies or secret return null without touching the database", async () => {
	const cookies: CookieReader = { get: () => undefined };
	await withEnv("SESSION_SECRET", `k${"a".repeat(31)}`, async () => {
		await withEnv("DATABASE_URL", undefined, async () => {
			assert.equal(await readSessionFromCookies(cookies), null);
		});
	});

	await withEnv("SESSION_SECRET", undefined, async () => {
		await withEnv("DATABASE_URL", undefined, async () => {
			assert.equal(await resolveSessionFromToken("token-apa-saja"), null);
		});
	});
});

test("createSessionForUser requires a session secret before generating a cookie token", async () => {
	await withEnv("SESSION_SECRET", undefined, async () => {
		await assert.rejects(() => createSessionForUser("user-uji"), /SESSION_SECRET/);
	});
});

test("session cookie name is stable and namespaced", () => {
	assert.equal(SESSION_COOKIE_NAME, "asatech_session");
});
