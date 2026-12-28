import { randomUUID } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { userRole, users } from "../schema/index.ts";

export type UserRow = typeof users.$inferSelect;
export type UserRole = (typeof userRole.enumValues)[number];

export function normalizeUserEmail(email: string): string {
	return email.trim().toLowerCase();
}

export async function findUserByEmail(
	email: string,
	db: Database = getDb(),
): Promise<UserRow | null> {
	const normalized = normalizeUserEmail(email);
	if (!normalized) return null;
	const [user] = await db
		.select()
		.from(users)
		.where(eq(users.email, normalized))
		.limit(1);
	return user ?? null;
}

export async function findUserById(
	id: string,
	db: Database = getDb(),
): Promise<UserRow | null> {
	if (!id) return null;
	const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
	return user ?? null;
}

export interface CreateUserInput {
	id?: string;
	email: string;
	passwordHash: string;
	role?: UserRole;
}

export async function createUser(
	input: CreateUserInput,
	db: Database = getDb(),
): Promise<UserRow> {
	const email = normalizeUserEmail(input.email);
	if (!email) throw new Error("Email pengguna tidak valid.");
	if (!input.passwordHash) throw new Error("Hash password wajib diisi.");

	const [user] = await db
		.insert(users)
		.values({
			id: input.id ?? randomUUID(),
			email,
			passwordHash: input.passwordHash,
			role: input.role ?? "editor",
		})
		.returning();
	return user;
}

export async function markUserLogin(
	userId: string,
	at: Date = new Date(),
	db: Database = getDb(),
): Promise<void> {
	await db
		.update(users)
		.set({ lastLoginAt: at, updatedAt: at })
		.where(eq(users.id, userId));
}

export async function countUsers(db: Database = getDb()): Promise<number> {
	const [row] = await db.select({ value: count() }).from(users);
	return Number(row?.value ?? 0);
}
