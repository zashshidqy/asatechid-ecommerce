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

const AVAILABILITY_VALUES = ["Tersedia", "Tidak tersedia", "Pre-order"];

export function availabilityLabel(value?: string | null): string | null {
	if (!value) return null;
	return AVAILABILITY_VALUES.includes(value) ? value : null;
}
