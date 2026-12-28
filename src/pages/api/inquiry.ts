import { createHash } from "node:crypto";
import type { APIRoute } from "astro";
import {
	INQUIRY_BODY_LIMIT_BYTES,
	validateInquirySubmission,
} from "../../lib/api/inquiry.ts";
import { isDatabaseConfigured } from "../../lib/db/client.ts";
import { createInquiry } from "../../lib/db/repositories/inquiries.ts";
import { findPublishedProductId } from "../../lib/db/repositories/products.ts";
import { jsonResponse, methodNotAllowed } from "../../lib/http/json.ts";
import { readLimitedJson } from "../../lib/http/request.ts";
import { createRateLimiter } from "../../lib/security/rate-limit.ts";

export const prerender = false;

const inquiryLimiter = createRateLimiter({
	limit: 5,
	windowMs: 10 * 60 * 1000,
	maxKeys: 5000,
});

function clientRateLimitKey(
	clientAddress: string | undefined,
	forwardedFor: string | null,
): string {
	const ip =
		clientAddress?.trim() ||
		forwardedFor?.split(",")[0]?.trim() ||
		"unknown";
	return createHash("sha256").update(ip).digest("hex");
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
	const rateLimitKey = clientRateLimitKey(
		typeof clientAddress === "string" ? clientAddress : undefined,
		request.headers.get("x-forwarded-for"),
	);
	const limit = inquiryLimiter.check(rateLimitKey);
	if (!limit.allowed) {
		return jsonResponse(
			{ ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." },
			{
				status: 429,
				headers: { "Retry-After": String(limit.retryAfterSeconds) },
			},
		);
	}

	const parsedBody = await readLimitedJson(request, INQUIRY_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const validated = validateInquirySubmission(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{
				ok: false,
				error: "Data formulir belum valid.",
				fields: validated.errors,
			},
			{ status: 400 },
		);
	}

	// Honeypot trips receive a normal success response so bots learn nothing.
	if (validated.kind === "spam") {
		return jsonResponse({ ok: true }, { status: 200 });
	}

	if (!isDatabaseConfigured()) {
		console.error("Inquiry API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan inquiry belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		// `inquiries.product_id` has a foreign key. Reject unknown ids here so a
		// crafted or stale productId cannot turn a normal submission into a 500.
		if (validated.data.productId) {
			const publishedProductId = await findPublishedProductId(
				validated.data.productId,
			);
			if (!publishedProductId) {
				return jsonResponse(
					{
						ok: false,
						error: "Data formulir belum valid.",
						fields: { productId: "Produk tidak ditemukan." },
					},
					{ status: 400 },
				);
			}
		}
		await createInquiry(validated.data);
		return jsonResponse({ ok: true }, { status: 201 });
	} catch {
		console.error("Inquiry API: gagal menyimpan permintaan.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("POST");
};
