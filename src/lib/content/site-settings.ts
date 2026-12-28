/**
 * Pure normalization of public site settings from either the custom
 * PostgreSQL `site_settings` row or the legacy EmDash settings object.
 */

export const DEFAULT_SITE_TITLE = "ASATECHID Commerce";
export const DEFAULT_SITE_TAGLINE = "Katalog produk dan pusat edukasi";
export const DEFAULT_TITLE_SEPARATOR = " — ";

export type PublicSiteSettingsSource = "custom" | "legacy" | "default";

export interface PublicSiteSettings {
	title: string;
	tagline: string;
	url: string | null;
	defaultOgImageUrl: string | null;
	titleSeparator: string;
	faviconUrl: string | null;
	source: PublicSiteSettingsSource;
}

export interface CustomSiteSettingsLike {
	title: string;
	tagline: string | null;
	url: string | null;
	defaultOgImageUrl: string | null;
	titleSeparator: string | null;
}

export interface LegacySiteSettingsLike {
	title?: string | null;
	tagline?: string | null;
	url?: string | null;
	favicon?: { url?: string | null } | null;
	seo?: {
		titleSeparator?: string | null;
		defaultOgImage?: { url?: string | null } | null;
	} | null;
}

function nonEmpty(value: string | null | undefined): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return trimmed ? trimmed : null;
}

export function resolvePublicSiteSettings(input: {
	custom?: CustomSiteSettingsLike | null;
	legacy?: LegacySiteSettingsLike | null;
}): PublicSiteSettings {
	if (input.custom) {
		return {
			title: nonEmpty(input.custom.title) ?? DEFAULT_SITE_TITLE,
			tagline: nonEmpty(input.custom.tagline) ?? DEFAULT_SITE_TAGLINE,
			url: nonEmpty(input.custom.url),
			defaultOgImageUrl: nonEmpty(input.custom.defaultOgImageUrl),
			titleSeparator: input.custom.titleSeparator?.trim()
				? input.custom.titleSeparator
				: DEFAULT_TITLE_SEPARATOR,
			faviconUrl: null,
			source: "custom",
		};
	}

	if (input.legacy) {
		return {
			title: nonEmpty(input.legacy.title) ?? DEFAULT_SITE_TITLE,
			tagline: nonEmpty(input.legacy.tagline) ?? DEFAULT_SITE_TAGLINE,
			url: nonEmpty(input.legacy.url),
			defaultOgImageUrl: nonEmpty(input.legacy.seo?.defaultOgImage?.url),
			titleSeparator: nonEmpty(input.legacy.seo?.titleSeparator)
				? input.legacy.seo!.titleSeparator!
				: DEFAULT_TITLE_SEPARATOR,
			faviconUrl: nonEmpty(input.legacy.favicon?.url),
			source: "legacy",
		};
	}

	return {
		title: DEFAULT_SITE_TITLE,
		tagline: DEFAULT_SITE_TAGLINE,
		url: null,
		defaultOgImageUrl: null,
		titleSeparator: DEFAULT_TITLE_SEPARATOR,
		faviconUrl: null,
		source: "default",
	};
}

/**
 * Resolves the absolute social image emitted in OG/Twitter tags. Relative
 * paths are absolutized against the public origin, invalid values fall back
 * to the repository's DEMO placeholder.
 */
export function resolveSocialImageUrl(
	image: string | null | undefined,
	origin: string,
): string {
	const fallback = `${origin.replace(/\/+$/, "")}/og-default-demo.png`;
	const value = nonEmpty(image);
	if (!value) return fallback;

	if (value.startsWith("/")) {
		if (value.startsWith("//") || value.includes("\\")) return fallback;
		try {
			return new URL(value, `${origin.replace(/\/+$/, "")}/`).href;
		} catch {
			return fallback;
		}
	}

	try {
		const parsed = new URL(value);
		if (
			(parsed.protocol === "http:" || parsed.protocol === "https:") &&
			!parsed.username &&
			!parsed.password
		) {
			return parsed.href;
		}
	} catch {
		// Fall through to the placeholder.
	}
	return fallback;
}
