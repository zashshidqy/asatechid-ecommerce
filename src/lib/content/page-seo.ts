import { absoluteSiteUrl } from "../../utils/site-url.ts";

export interface CustomPageSeoFields {
	title: string;
	seoTitle: string | null;
	seoDescription: string | null;
	canonicalUrl: string | null;
	noindex: boolean;
}

export interface PublicPageSeo {
	/** Full `<title>` value, including the site-name suffix. */
	title: string;
	/** Title without the site-name suffix (`og:title`). */
	pageTitle: string;
	description: string | null;
	canonical: string | null;
	robots: string | null;
}

export interface PublicPageSeoOptions {
	siteTitle: string;
	siteUrl: string;
	titleSeparator: string;
	/** Current public pathname (without query string). */
	path: string;
}

function trimmedOrNull(value: string | null | undefined): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	return trimmed ? trimmed : null;
}

function safeCanonicalUrl(value: string | null | undefined): string | null {
	const raw = trimmedOrNull(value);
	if (!raw) return null;
	try {
		const parsed = new URL(raw);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
		if (parsed.username || parsed.password || parsed.hash) return null;
		return parsed.href;
	} catch {
		return null;
	}
}

/**
 * Builds SEO metadata for a statically managed page from the custom backend.
 * Explicit SEO fields win over page defaults; canonical falls back to the
 * configured origin + pathname and is omitted when the page is noindex.
 */
export function buildPublicPageSeo(
	page: CustomPageSeoFields,
	options: PublicPageSeoOptions,
): PublicPageSeo {
	const pageTitle = trimmedOrNull(page.seoTitle) ?? trimmedOrNull(page.title) ?? "";
	const separator = options.titleSeparator;
	const fullTitle =
		pageTitle && options.siteTitle
			? pageTitle.includes(options.siteTitle)
				? pageTitle
				: `${pageTitle}${separator}${options.siteTitle}`
			: pageTitle || options.siteTitle;

	const robots = page.noindex ? "noindex, nofollow" : null;
	const canonical =
		robots !== null
			? null
			: (safeCanonicalUrl(page.canonicalUrl) ??
				absoluteSiteUrl(options.siteUrl, options.path));

	return {
		title: fullTitle,
		pageTitle: pageTitle || fullTitle,
		description: trimmedOrNull(page.seoDescription),
		canonical,
		robots,
	};
}
