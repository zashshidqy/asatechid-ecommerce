import { createHmac, randomBytes } from "node:crypto";
import { getDb, type Database } from "../db/client.ts";
import {
	createSession,
	deleteSessionByTokenHash,
	findActiveSessionByTokenHash,
	type ActiveSession,
} from "../db/repositories/sessions.ts";

export const SESSION_COOKIE_NAME = "asatech_session";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
export const SESSION_SECRET_MIN_LENGTH = 32;

export function getSessionSecret(): string | null {
	const value = process.env.SESSION_SECRET?.trim();
	if (!value || value.length < SESSION_SECRET_MIN_LENGTH) return null;
	return value;
}

export function requireSessionSecret(): string {
	const secret = getSessionSecret();
	if (!secret) {
		throw new Error(
			`SESSION_SECRET wajib diisi minimal ${SESSION_SECRET_MIN_LENGTH} karakter.`,
		);
	}
	return secret;
}

export function generateSessionToken(): string {
	return randomBytes(32).toString("base64url");
}

/** Session tokens are stored as keyed hashes, never in plaintext. */
export function hashSessionToken(
	token: string,
	secret: string = requireSessionSecret(),
): string {
	if (!token) throw new Error("Token sesi kosong.");
	if (!secret || secret.length < SESSION_SECRET_MIN_LENGTH) {
		throw new Error("Secret sesi tidak valid.");
	}
	return createHmac("sha256", secret).update(token).digest("hex");
}

export interface SessionCookieOptions {
	path: "/";
	httpOnly: true;
	secure: boolean;
	sameSite: "strict";
	maxAge: number;
}

export function sessionCookieOptions(
	secure: boolean,
	maxAgeSeconds: number = SESSION_TTL_SECONDS,
): SessionCookieOptions {
	return {
		path: "/",
		httpOnly: true,
		secure,
		sameSite: "strict",
		maxAge: maxAgeSeconds,
	};
}

export function shouldUseSecureCookies(
	url: URL,
	headers: Headers,
	nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
	if (url.protocol === "https:") return true;
	const forwarded = headers.get("x-forwarded-proto");
	if (forwarded?.split(",")[0]?.trim().toLowerCase() === "https") return true;
	return nodeEnv === "production";
}

export interface CookieReader {
	get(name: string): { value: string } | undefined | null;
}

export async function createSessionForUser(
	userId: string,
	now: Date = new Date(),
	db?: Database,
): Promise<{ token: string; expiresAt: Date }> {
	const token = generateSessionToken();
	const tokenHash = hashSessionToken(token);
	const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
	await createSession({ userId, tokenHash, expiresAt }, db ?? getDb());
	return { token, expiresAt };
}

export async function resolveSessionFromToken(
	token: string,
	now: Date = new Date(),
	db?: Database,
): Promise<ActiveSession | null> {
	const secret = getSessionSecret();
	if (!secret || !token) return null;
	const tokenHash = hashSessionToken(token, secret);
	return findActiveSessionByTokenHash(tokenHash, now, db ?? getDb());
}

export async function readSessionFromCookies(
	cookies: CookieReader,
	now: Date = new Date(),
	db?: Database,
): Promise<ActiveSession | null> {
	const token = cookies.get(SESSION_COOKIE_NAME)?.value;
	if (!token) return null;
	return resolveSessionFromToken(token, now, db);
}

export async function revokeSessionToken(
	token: string,
	db?: Database,
): Promise<void> {
	const secret = getSessionSecret();
	if (!secret || !token) return;
	const tokenHash = hashSessionToken(token, secret);
	await deleteSessionByTokenHash(tokenHash, db ?? getDb());
}
