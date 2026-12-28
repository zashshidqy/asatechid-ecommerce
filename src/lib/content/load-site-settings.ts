import { getSiteSettings as getEmDashSiteSettings } from "emdash";
import { isDatabaseConfigured } from "../db/client.ts";
import { getSiteSettings as getCustomSiteSettings } from "../db/repositories/site-settings.ts";
import {
	resolvePublicSiteSettings,
	type PublicSiteSettings,
} from "./site-settings.ts";

/**
 * Loads public site settings, preferring the custom PostgreSQL row and falling
 * back to legacy EmDash settings when the row does not exist yet or the
 * database is not available. Public pages must never fail because the settings
 * lookup failed.
 */
export async function loadPublicSiteSettings(): Promise<PublicSiteSettings> {
	let custom: Awaited<ReturnType<typeof getCustomSiteSettings>> = null;
	if (isDatabaseConfigured()) {
		try {
			custom = await getCustomSiteSettings();
		} catch {
			console.error("Site settings: custom database lookup failed.");
		}
	}
	if (custom) {
		return resolvePublicSiteSettings({ custom });
	}

	try {
		const legacy = await getEmDashSiteSettings();
		return resolvePublicSiteSettings({ legacy });
	} catch {
		console.error("Site settings: legacy settings lookup failed.");
		return resolvePublicSiteSettings({});
	}
}
