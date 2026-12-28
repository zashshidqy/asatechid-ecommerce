import { eq } from "drizzle-orm";
import { getDb, type Database } from "../client.ts";
import { siteSettings } from "../schema/index.ts";

export const DEFAULT_SITE_SETTINGS_ID = "default";
export type SiteSettingsRow = typeof siteSettings.$inferSelect;

export async function getSiteSettings(
	db: Database = getDb(),
	id: string = DEFAULT_SITE_SETTINGS_ID,
): Promise<SiteSettingsRow | null> {
	const [settings] = await db
		.select()
		.from(siteSettings)
		.where(eq(siteSettings.id, id))
		.limit(1);
	return settings ?? null;
}
