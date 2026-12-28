import type { PageRow } from "../db/repositories/pages.ts";
import { isPublishedPage } from "../db/repositories/visibility.ts";

/**
 * Safely decodes the catch-all `[slug]` route parameter. Rejects malformed
 * percent-encoding and decoded path separators/control characters.
 */
export function decodePageSlug(raw: string | undefined): string | null {
	if (!raw) return null;
	let decoded: string;
	try {
		decoded = decodeURIComponent(raw);
	} catch {
		return null;
	}
	if (!decoded || decoded.includes("/") || decoded.includes("\\")) return null;
	for (const character of decoded) {
		const code = character.codePointAt(0);
		if (code !== undefined && (code <= 0x1f || code === 0x7f)) return null;
	}
	return decoded;
}

export type CustomPageResolution =
	| { state: "not_found" }
	| { state: "hidden" }
	| { state: "visible"; page: PageRow };

/**
 * Classifies a custom page row for public rendering. Draft, archived, and
 * scheduled rows are hidden (404); a missing row allows the temporary legacy
 * fallback while EmDash is still in service.
 */
export function resolveCustomPageRow(
	row: PageRow | null | undefined,
	now: Date = new Date(),
): CustomPageResolution {
	if (!row) return { state: "not_found" };
	if (!isPublishedPage(row, now)) return { state: "hidden" };
	return { state: "visible", page: row };
}

export function shouldFallbackToLegacyPage(
	resolution: CustomPageResolution,
): boolean {
	return resolution.state === "not_found";
}
