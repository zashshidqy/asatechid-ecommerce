import { and, eq } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { redirects } from "../schema/index.ts";

export type RedirectRow = typeof redirects.$inferSelect;

export async function findActiveRedirect(
	fromPath: string,
	db: Database = getDb(),
): Promise<RedirectRow | null> {
	if (!fromPath.startsWith("/")) return null;
	const [redirect] = await db
		.select()
		.from(redirects)
		.where(and(eq(redirects.fromPath, fromPath), eq(redirects.isActive, true)))
		.limit(1);
	return redirect ?? null;
}
