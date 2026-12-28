import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.ts";

export type Database = NodePgDatabase<typeof schema>;

interface DbState {
	pool?: Pool;
	db?: Database;
}

const globalForDb = globalThis as typeof globalThis & {
	__asatechDb?: DbState;
};
const state = globalForDb.__asatechDb ?? {};
globalForDb.__asatechDb = state;

function configuredDatabaseUrl(): string | null {
	const value = process.env.DATABASE_URL?.trim();
	return value ? value : null;
}

const DEFAULT_POOL_MAX = 3;
const DEFAULT_CONNECTION_TIMEOUT_MS = 5000;

function poolMax(): number {
	const parsed = Number(process.env.DATABASE_POOL_MAX ?? DEFAULT_POOL_MAX);
	if (!Number.isFinite(parsed)) return DEFAULT_POOL_MAX;
	return Math.min(5, Math.max(1, Math.trunc(parsed)));
}

export function isDatabaseConfigured(): boolean {
	return configuredDatabaseUrl() !== null;
}

export function getPool(): Pool {
	if (state.pool) return state.pool;

	const databaseUrl = configuredDatabaseUrl();
	if (!databaseUrl) {
		throw new Error("DATABASE_URL is not configured.");
	}

	const pool = new Pool({
		connectionString: databaseUrl,
		max: poolMax(),
		connectionTimeoutMillis: DEFAULT_CONNECTION_TIMEOUT_MS,
	});
	// Pool errors on idle clients are emitted asynchronously; without a
	// listener Node treats them as uncaught and can terminate the process.
	pool.on("error", (error) => {
		console.error(`Database pool error: ${error.message}`);
	});
	state.pool = pool;
	return pool;
}

export function getDb(): Database {
	if (state.db) return state.db;
	state.db = drizzle(getPool(), { schema });
	return state.db;
}

export async function closeDb(): Promise<void> {
	const current = state.pool;
	state.pool = undefined;
	state.db = undefined;
	if (current) {
		await current.end();
	}
}
