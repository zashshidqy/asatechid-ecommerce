export interface SitemapEntry {
	/** Absolute http(s) URL. Invalid values are dropped. */
	loc: string;
	lastmod?: Date | string | null;
}

export interface RobotsPolicy {
	origin: string;
	sitemapUrl: string;
}

const RESERVED_PAGE_SLUGS = new Set([
	"products",
	"posts",
	"contact",
	"search",
	"admin",
	"api",
	"media",
	"category",
	"tag",
]);

export function escapeXml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");
}

function normalizeLoc(loc: string): string | null {
	try {
		const parsed = new URL(loc);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
		if (parsed.username || parsed.password) return null;
		parsed.hash = "";
		return parsed.href;
	} catch {
		return null;
	}
}

function normalizeLastmod(value: Date | string | null | undefined): string | null {
	if (!value) return null;
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Builds a deterministic urlset with duplicates and invalid URLs removed. */
export function buildSitemapXml(entries: readonly SitemapEntry[]): string {
	const seen = new Set<string>();
	const lines: string[] = [];
	for (const entry of entries) {
		const loc = normalizeLoc(entry.loc);
		if (!loc || seen.has(loc)) continue;
		seen.add(loc);
		const lastmod = normalizeLastmod(entry.lastmod);
		lines.push(
			`  <url>\n    <loc>${escapeXml(loc)}</loc>${
				lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ""
			}\n  </url>`,
		);
	}
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join("\n")}${
		lines.length > 0 ? "\n" : ""
	}</urlset>\n`;
}

export function buildRobotsTxt(policy: RobotsPolicy): string {
	let sitemapUrl = policy.sitemapUrl;
	try {
		const parsed = new URL(policy.sitemapUrl);
		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			sitemapUrl = `${policy.origin.replace(/\/+$/, "")}/sitemap.xml`;
		}
	} catch {
		sitemapUrl = `${policy.origin.replace(/\/+$/, "")}/sitemap.xml`;
	}
	return [
		"User-agent: *",
		"Allow: /",
		"Disallow: /admin",
		"Disallow: /api/",
		"Disallow: /_emdash/",
		"Disallow: /search",
		"",
		`Sitemap: ${sitemapUrl}`,
		"",
	].join("\n");
}

export function isReservedPageSlug(slug: string): boolean {
	return RESERVED_PAGE_SLUGS.has(slug.toLowerCase());
}
