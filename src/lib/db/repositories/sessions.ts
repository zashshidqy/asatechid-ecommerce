import { randomUUID } from "node:crypto";
import { and, eq, gt, lte } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { sessions, users, userRole } from "../schema/index.ts";

export type SessionRow = typeof sessions.$inferSelect;
export type UserRole = (typeof userRole.enumValues)[number];

export interface CreateSessionInput {
	id?: string;
	userId: string;
	tokenHash: string;
	expiresAt: Date;
}

export async function createSession(
	input: CreateSessionInput,
	db: Database = getDb(),
): Promise<SessionRow> {
	if (!input.userId) throw new Error("Sesi membutuhkan pengguna.");
	if (!input.tokenHash) throw new Error("Hash token sesi wajib diisi.");

	const [session] = await db
		.insert(sessions)
		.values({
			id: input.id ?? randomUUID(),
			userId: input.userId,
			tokenHash: input.tokenHash,
			expiresAt: input.expiresAt,
		})
		.returning();
	return session;
}

export interface ActiveSession {
	id: string;
	userId: string;
	expiresAt: Date;
	lastSeenAt: Date;
	user: {
		id: string;
		email: string;
		role: UserRole;
		isActive: boolean;
	};
}

/**
 * Validates a session token hash server-side. Password hashes are never
 * selected here; callers only get the safe user fields needed for guards.
 */
export async function findActiveSessionByTokenHash(
	tokenHash: string,
	now: Date = new Date(),
	db: Database = getDb(),
): Promise<ActiveSession | null> {
	if (!tokenHash) return null;
	const [row] = await db
		.select({
			id: sessions.id,
			userId: sessions.userId,
			expiresAt: sessions.expiresAt,
			lastSeenAt: sessions.lastSeenAt,
			user: {
				id: users.id,
				email: users.email,
				role: users.role,
				isActive: users.isActive,
			},
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.where(
			and(
				eq(sessions.tokenHash, tokenHash),
				gt(sessions.expiresAt, now),
				eq(users.isActive, true),
			),
		)
		.limit(1);

	return row ?? null;
}

export async function touchSession(
	sessionId: string,
	at: Date = new Date(),
	db: Database = getDb(),
): Promise<void> {
	await db
		.update(sessions)
		.set({ lastSeenAt: at })
		.where(eq(sessions.id, sessionId));
}

export async function deleteSessionByTokenHash(
	tokenHash: string,
	db: Database = getDb(),
): Promise<void> {
	if (!tokenHash) return;
	await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

export async function revokeUserSessions(
	userId: string,
	db: Database = getDb(),
): Promise<void> {
	if (!userId) return;
	await db.delete(sessions).where(eq(sessions.userId, userId));
}

export async function deleteExpiredSessions(
	now: Date = new Date(),
	db: Database = getDb(),
): Promise<void> {
	await db.delete(sessions).where(lte(sessions.expiresAt, now));
}
