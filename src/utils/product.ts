/** Taxonomy name used by legacy callers during migration. */
export const PRODUCT_CATEGORY_TAXONOMY = "product_category";

export interface PublicImage {
	url: string;
	alt?: string | null;
}

export interface PublicTerm {
	label: string;
	slug: string;
	count?: number | null;
}

export interface ProductCardEntry {
	id: string;
	data: {
		title: string;
		slug?: string;
		excerpt?: string | null;
		featured_image?: PublicImage | null;
		price?: number | null;
		currency?: string | null;
		availability?: string | null;
		terms?: Record<string, PublicTerm[]>;
	};
}

export function getProductCategories(
	terms?: Record<string, PublicTerm[]> | null,
): PublicTerm[] {
	return terms?.[PRODUCT_CATEGORY_TAXONOMY] ?? [];
}

export function formatProductPrice(
	price?: number | null,
	currency?: string | null,
): string | null {
	if (price == null || !Number.isFinite(price)) return null;
	const code = currency?.trim().toUpperCase();
	if (!code) return null;
	try {
		return new Intl.NumberFormat("id-ID", {
			style: "currency",
			currency: code,
			maximumFractionDigits: 0,
		}).format(price);
	} catch {
		return `${price.toLocaleString("id-ID")} ${code}`;
	}
}

const AVAILABILITY_ALIASES: Record<string, string> = {
	"tersedia": "Tersedia",
	"ready": "Tersedia",
	"available": "Tersedia",
	"in stock": "Tersedia",
	"instock": "Tersedia",
	"ada": "Tersedia",
	"tidak tersedia": "Tidak tersedia",
	"tidak ada": "Tidak tersedia",
	"habis": "Tidak tersedia",
	"sold out": "Tidak tersedia",
	"out of stock": "Tidak tersedia",
	"out-of-stock": "Tidak tersedia",
	"unavailable": "Tidak tersedia",
	"kosong": "Tidak tersedia",
	"pre-order": "Pre-order",
	"pre order": "Pre-order",
	"preorder": "Pre-order",
};

export function availabilityLabel(value?: string | null): string | null {
	if (!value) return null;
	const normalized = value.trim().toLowerCase().replace(/\s+/g, " ");
	if (!normalized) return null;
	return AVAILABILITY_ALIASES[normalized] ?? null;
}
