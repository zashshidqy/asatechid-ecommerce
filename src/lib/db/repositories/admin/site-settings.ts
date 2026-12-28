import { getDb, type Database } from "../../client.ts";
import { siteSettings } from "../../schema/index.ts";
import {
	DEFAULT_SITE_SETTINGS_ID,
	type SiteSettingsRow,
} from "../site-settings.ts";

export interface SiteSettingsWriteInput {
	title: string;
	tagline: string | null;
	url: string | null;
	defaultOgImageUrl: string | null;
	titleSeparator: string;
}

/**
 * Admin-only write for the single site settings row. Callers must pass the
 * server-side admin guard before using this repository.
 */
export async function saveSiteSettings(
	input: SiteSettingsWriteInput,
	db: Database = getDb(),
): Promise<SiteSettingsRow> {
	const now = new Date();
	const [row] = await db
		.insert(siteSettings)
		.values({
			id: DEFAULT_SITE_SETTINGS_ID,
			...input,
			updatedAt: now,
		})
		.onConflictDoUpdate({
			target: siteSettings.id,
			set: {
				...input,
				updatedAt: now,
			},
		})
		.returning();
	return row;
}
