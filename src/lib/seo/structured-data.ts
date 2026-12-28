/**
 * Safe JSON-LD builders for the public head. Only valid, fully-qualified data
 * is included; null/undefined/invalid values are omitted rather than emitted
 * as broken structured data.
 */

export function cleanJsonLd(value: Record<string, unknown>): Record<string, unknown> {
	const cleaned: Record<string, unknown> = {};
	for (const [key, item] of Object.entries(value)) {
		if (item === undefined || item === null) continue;
		if (typeof item === "object" && !Array.isArray(item)) {
			const nested = cleanJsonLd(item as Record<string, unknown>);
			if (Object.keys(nested).length > 0) cleaned[key] = nested;
		} else if (Array.isArray(item)) {
			const entries = item
				.map((entry) =>
					entry && typeof entry === "object" && !Array.isArray(entry)
						? cleanJsonLd(entry as Record<string, unknown>)
						: entry,
				)
				.filter((entry) => entry !== undefined && entry !== null);
			if (entries.length > 0) cleaned[key] = entries;
		} else if (typeof item === "string") {
			if (item.trim()) cleaned[key] = item;
		} else {
			cleaned[key] = item;
		}
	}
	return cleaned;
}

/**
 * Serializes JSON-LD so it cannot break out of the `<script>` element or be
 * interpreted as HTML comment/line terminators.
 */
export function safeJsonLdSerialize(value: unknown): string {
	return JSON.stringify(value)
		.replace(/</g, "\\u003c")
		.replace(/>/g, "\\u003e")
		.replace(/\u2028/g, "\\u2028")
		.replace(/\u2029/g, "\\u2029");
}

function safeHttpUrl(value: string | null | undefined): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!trimmed) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
		if (parsed.username || parsed.password) return null;
		return parsed.href;
	} catch {
		return null;
	}
}

function safeIsoDate(value: string | null | undefined): string | null {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!trimmed) return null;
	const time = Date.parse(trimmed);
	if (!Number.isFinite(time)) return null;
	return new Date(time).toISOString();
}

export function buildWebSiteJsonLd(input: {
	siteName: string | null | undefined;
	siteUrl: string | null | undefined;
}): Record<string, unknown> | null {
	const name = typeof input.siteName === "string" ? input.siteName.trim() : "";
	const siteUrl = safeHttpUrl(input.siteUrl);
	if (!name || !siteUrl) return null;
	let origin: string;
	try {
		origin = new URL(siteUrl).origin;
	} catch {
		return null;
	}
	return cleanJsonLd({
		"@context": "https://schema.org",
		"@type": "WebSite",
		name,
		url: origin,
	});
}

export interface BlogPostingJsonLdInput {
	headline: string | null | undefined;
	description?: string | null;
	image?: string | null;
	url: string | null | undefined;
	datePublished?: string | null;
	dateModified?: string | null;
	author?: string | null;
	publisher?: string | null;
}

export function buildBlogPostingJsonLd(
	input: BlogPostingJsonLdInput,
): Record<string, unknown> | null {
	const headline = typeof input.headline === "string" ? input.headline.trim() : "";
	const url = safeHttpUrl(input.url);
	if (!headline || !url) return null;

	const description =
		typeof input.description === "string" && input.description.trim()
			? input.description.trim()
			: null;
	const image = safeHttpUrl(input.image);
	const datePublished = safeIsoDate(input.datePublished);
	const dateModified = safeIsoDate(input.dateModified) ?? datePublished;
	const author =
		typeof input.author === "string" && input.author.trim() ? input.author.trim() : null;
	const publisher =
		typeof input.publisher === "string" && input.publisher.trim()
			? input.publisher.trim()
			: null;

	return cleanJsonLd({
		"@context": "https://schema.org",
		"@type": "BlogPosting",
		headline,
		description,
		image,
		url,
		datePublished,
		dateModified,
		author: author ? { "@type": "Person", name: author } : undefined,
		publisher: publisher ? { "@type": "Organization", name: publisher } : undefined,
		mainEntityOfPage: {
			"@type": "WebPage",
			"@id": url,
		},
	});
}
