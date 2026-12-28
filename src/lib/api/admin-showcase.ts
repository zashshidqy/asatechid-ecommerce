import {
	type ValidationErrors,
	CONTROL_CHARS,
	isPlainObject,
	parseBoolean,
	parseHttpUrl,
	parseImageUrl,
	parseLimitOffsetQuery,
	parseOptionalDateTime,
	parseOptionalText,
	parseRequiredText,
} from "./admin-validation.ts";

export const SHOWCASE_BODY_LIMIT_BYTES = 24 * 1024;
export const HERO_HEADLINE_MAX_LENGTH = 160;
export const HERO_BADGE_MAX_LENGTH = 60;
export const HERO_SUBHEADLINE_MAX_LENGTH = 300;
export const HERO_CTA_TEXT_MAX_LENGTH = 80;
export const HERO_URL_MAX_LENGTH = 600;
export const HERO_ALT_MAX_LENGTH = 200;
export const SHOWCASE_ORDER_MAX = 100_000;

export const CCTV_NAME_MAX_LENGTH = 160;
export const CCTV_DESCRIPTION_MAX_LENGTH = 2_000;
export const CCTV_MAX_ITEMS = 30;
export const CCTV_ITEM_MAX_LENGTH = 200;
export const CCTV_PRICE_MAX = 999_999_999_999.99;

export interface AdminHeroSlideInput {
	headline: string;
	badge: string | null;
	subheadline: string | null;
	backgroundImageUrl: string | null;
	backgroundImageAlt: string | null;
	ctaText: string | null;
	ctaLink: string | null;
	displayOrder: number;
	isActive: boolean;
	isPublished: boolean;
	publishedAt: Date | null | undefined;
}

export interface AdminCctvPackageInput {
	name: string;
	description: string;
	imageUrl: string | null;
	imageAlt: string | null;
	price: number | null;
	items: string[];
	installationIncluded: boolean;
	displayOrder: number;
	isPublished: boolean;
	publishedAt: Date | null | undefined;
}

export interface AdminShowcaseListQuery {
	published?: boolean;
	limit: number;
	offset: number;
}

export interface HeroSlideRowLike {
	id: string;
	headline: string;
	badge: string | null;
	subheadline: string | null;
	backgroundImageUrl: string | null;
	backgroundImageAlt: string | null;
	ctaText: string | null;
	ctaLink: string | null;
	displayOrder: number;
	isActive: boolean;
	isPublished: boolean;
	publishedAt: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface CctvPackageRowLike {
	id: string;
	name: string;
	description: string;
	imageUrl: string | null;
	imageAlt: string | null;
	price: number | null;
	items: string[];
	installationIncluded: boolean;
	displayOrder: number;
	isPublished: boolean;
	publishedAt: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface AdminHeroSlideItem {
	id: string;
	headline: string;
	badge: string | null;
	subheadline: string | null;
	backgroundImageUrl: string | null;
	backgroundImageAlt: string | null;
	ctaText: string | null;
	ctaLink: string | null;
	displayOrder: number;
	isActive: boolean;
	isPublished: boolean;
	publishedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface AdminCctvPackageItem {
	id: string;
	name: string;
	description: string;
	imageUrl: string | null;
	imageAlt: string | null;
	price: number | null;
	items: string[];
	installationIncluded: boolean;
	displayOrder: number;
	isPublished: boolean;
	publishedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

const WHITESPACE = /\s/;

function parseOrder(value: unknown, errors: ValidationErrors): number {
	if (value === undefined || value === null || value === "") return 0;
	let parsed: number;
	if (typeof value === "number") parsed = value;
	else if (typeof value === "string" && value.trim() !== "") {
		parsed = Number(value.trim());
	} else {
		errors.displayOrder = "Urutan tampil tidak valid.";
		return 0;
	}
	if (
		!Number.isInteger(parsed) ||
		parsed < 0 ||
		parsed > SHOWCASE_ORDER_MAX
	) {
		errors.displayOrder = `Urutan tampil harus bilangan bulat 0 sampai ${SHOWCASE_ORDER_MAX}.`;
		return 0;
	}
	return parsed;
}

function parsePrice(
	value: unknown,
	errors: ValidationErrors,
): number | null {
	if (value === undefined || value === null || value === "") return null;
	let parsed: number;
	if (typeof value === "number") parsed = value;
	else if (typeof value === "string" && value.trim() !== "") {
		parsed = Number(value.trim());
	} else {
		errors.price = "Harga tidak valid.";
		return null;
	}
	if (!Number.isFinite(parsed)) {
		errors.price = "Harga tidak valid.";
		return null;
	}
	if (parsed < 0) {
		errors.price = "Harga tidak boleh negatif.";
		return null;
	}
	if (parsed > CCTV_PRICE_MAX) {
		errors.price = "Harga terlalu besar.";
		return null;
	}
	return Math.round(parsed * 100) / 100;
}

/**
 * CTA links accept safe internal absolute paths or http(s) URLs. Protocol
 * relative `//host`, traversal segments, whitespace, and control chars are
 * rejected.
 */
export function parseCtaLink(
	raw: string | null,
	field: string,
	errors: ValidationErrors,
	maxLength = HERO_URL_MAX_LENGTH,
): string | null {
	if (!raw) return null;
	if (raw.length > maxLength) {
		errors[field] = `Maksimal ${maxLength} karakter.`;
		return null;
	}
	if (CONTROL_CHARS.test(raw) || WHITESPACE.test(raw) || raw.includes("\\")) {
		errors[field] = "Tautan tidak boleh mengandung spasi atau karakter kontrol.";
		return null;
	}
	if (raw.startsWith("/")) {
		if (raw.startsWith("//") || raw.includes("..") || raw.includes("//")) {
			errors[field] = "Tautan internal tidak valid.";
			return null;
		}
		return raw;
	}
	return parseHttpUrl(raw, field, errors, maxLength);
}

function parseItems(value: unknown, errors: ValidationErrors): string[] {
	if (value === undefined || value === null) return [];
	if (!Array.isArray(value)) {
		errors.items = "Isi paket harus berupa daftar.";
		return [];
	}
	const result: string[] = [];
	for (const entry of value) {
		if (typeof entry !== "string") {
			errors.items = "Isi paket harus berupa teks.";
			return [];
		}
		const trimmed = entry.trim();
		if (!trimmed) continue;
		if (trimmed.length > CCTV_ITEM_MAX_LENGTH) {
			errors.items = `Setiap isi paket maksimal ${CCTV_ITEM_MAX_LENGTH} karakter.`;
			return [];
		}
		if (CONTROL_CHARS.test(trimmed)) {
			errors.items = "Isi paket mengandung karakter yang tidak diizinkan.";
			return [];
		}
		result.push(trimmed);
	}
	if (result.length > CCTV_MAX_ITEMS) {
		errors.items = `Maksimal ${CCTV_MAX_ITEMS} isi paket.`;
		return [];
	}
	return result;
}

export function parseHeroSlideInput(
	input: unknown,
):
	| { ok: true; data: AdminHeroSlideInput }
	| { ok: false; errors: ValidationErrors } {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const errors: ValidationErrors = {};

	const headline = parseRequiredText(
		input.headline,
		"headline",
		"Headline",
		HERO_HEADLINE_MAX_LENGTH,
		errors,
	);
	const badge = parseOptionalText(
		input.badge,
		"badge",
		HERO_BADGE_MAX_LENGTH,
		errors,
	);
	const subheadline = parseOptionalText(
		input.subheadline,
		"subheadline",
		HERO_SUBHEADLINE_MAX_LENGTH,
		errors,
	);
	const bgRaw = parseOptionalText(
		input.backgroundImageUrl,
		"backgroundImageUrl",
		HERO_URL_MAX_LENGTH,
		errors,
	);
	const backgroundImageUrl = parseImageUrl(
		bgRaw,
		"backgroundImageUrl",
		errors,
		HERO_URL_MAX_LENGTH,
	);
	const backgroundImageAlt = parseOptionalText(
		input.backgroundImageAlt,
		"backgroundImageAlt",
		HERO_ALT_MAX_LENGTH,
		errors,
	);
	const ctaText = parseOptionalText(
		input.ctaText,
		"ctaText",
		HERO_CTA_TEXT_MAX_LENGTH,
		errors,
	);
	const ctaRaw = parseOptionalText(
		input.ctaLink,
		"ctaLink",
		HERO_URL_MAX_LENGTH,
		errors,
	);
	const ctaLink = parseCtaLink(ctaRaw, "ctaLink", errors, HERO_URL_MAX_LENGTH);
	const displayOrder = parseOrder(input.displayOrder, errors);
	const isActive = parseBoolean(input.isActive, "isActive", errors);
	const isPublished = parseBoolean(input.isPublished, "isPublished", errors);
	const publishedAt = parseOptionalDateTime(
		input.publishedAt,
		"publishedAt",
		errors,
	);

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return {
		ok: true,
		data: {
			headline,
			badge,
			subheadline,
			backgroundImageUrl,
			backgroundImageAlt,
			ctaText,
			ctaLink,
			displayOrder,
			isActive,
			isPublished,
			publishedAt,
		},
	};
}

export function parseCctvPackageInput(
	input: unknown,
):
	| { ok: true; data: AdminCctvPackageInput }
	| { ok: false; errors: ValidationErrors } {
	if (!isPlainObject(input)) {
		return { ok: false, errors: { body: "Body JSON harus berupa objek." } };
	}
	const errors: ValidationErrors = {};

	const name = parseRequiredText(
		input.name,
		"name",
		"Nama paket",
		CCTV_NAME_MAX_LENGTH,
		errors,
	);
	const description = parseRequiredText(
		input.description,
		"description",
		"Deskripsi paket",
		CCTV_DESCRIPTION_MAX_LENGTH,
		errors,
	);
	const imageRaw = parseOptionalText(
		input.imageUrl,
		"imageUrl",
		HERO_URL_MAX_LENGTH,
		errors,
	);
	const imageUrl = parseImageUrl(imageRaw, "imageUrl", errors, HERO_URL_MAX_LENGTH);
	const imageAlt = parseOptionalText(
		input.imageAlt,
		"imageAlt",
		HERO_ALT_MAX_LENGTH,
		errors,
	);
	const price = parsePrice(input.price, errors);
	const items = parseItems(input.items, errors);
	const installationIncluded = parseBoolean(
		input.installationIncluded,
		"installationIncluded",
		errors,
	);
	const displayOrder = parseOrder(input.displayOrder, errors);
	const isPublished = parseBoolean(input.isPublished, "isPublished", errors);
	const publishedAt = parseOptionalDateTime(
		input.publishedAt,
		"publishedAt",
		errors,
	);

	if (Object.keys(errors).length > 0) return { ok: false, errors };
	return {
		ok: true,
		data: {
			name,
			description,
			imageUrl,
			imageAlt,
			price,
			items,
			installationIncluded,
			displayOrder,
			isPublished,
			publishedAt,
		},
	};
}

export function parseShowcaseListQuery(
	searchParams: URLSearchParams,
): { ok: true; query: AdminShowcaseListQuery } | { ok: false; message: string } {
	const base = parseLimitOffsetQuery(searchParams, {
		defaultLimit: 20,
		maxLimit: 50,
	});
	if (!base.ok) return base;
	const statusRaw = searchParams.get("status")?.trim();
	let published: boolean | undefined;
	if (statusRaw) {
		if (statusRaw === "published") published = true;
		else if (statusRaw === "draft") published = false;
		else return { ok: false, message: "Filter status tidak valid." };
	}
	const query: AdminShowcaseListQuery = { ...base.query };
	if (published !== undefined) query.published = published;
	return { ok: true, query };
}

export function serializeHeroSlide(row: HeroSlideRowLike): AdminHeroSlideItem {
	return {
		id: row.id,
		headline: row.headline,
		badge: row.badge,
		subheadline: row.subheadline,
		backgroundImageUrl: row.backgroundImageUrl,
		backgroundImageAlt: row.backgroundImageAlt,
		ctaText: row.ctaText,
		ctaLink: row.ctaLink,
		displayOrder: row.displayOrder,
		isActive: row.isActive,
		isPublished: row.isPublished,
		publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

export function serializeCctvPackage(
	row: CctvPackageRowLike,
): AdminCctvPackageItem {
	return {
		id: row.id,
		name: row.name,
		description: row.description,
		imageUrl: row.imageUrl,
		imageAlt: row.imageAlt,
		price: row.price ?? null,
		items: Array.isArray(row.items) ? row.items : [],
		installationIncluded: row.installationIncluded,
		displayOrder: row.displayOrder,
		isPublished: row.isPublished,
		publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}
