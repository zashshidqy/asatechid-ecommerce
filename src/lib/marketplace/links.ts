export type Marketplace = "shopee" | "tokopedia";

const DOMAINS: Record<Marketplace, string> = {
	shopee: "shopee.co.id",
	tokopedia: "tokopedia.com",
};

export function normalizeMarketplaceUrl(
	value: unknown,
	marketplace: Marketplace,
): string | null {
	if (typeof value !== "string" || !value.trim()) return null;

	try {
		const url = new URL(value.trim());
		const domain = DOMAINS[marketplace];
		if (url.protocol !== "https:") return null;
		if (url.username || url.password || url.port) return null;
		if (url.hostname !== domain && !url.hostname.endsWith(`.${domain}`)) return null;
		return url.href;
	} catch {
		return null;
	}
}
