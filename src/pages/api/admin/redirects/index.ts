import type { APIRoute } from "astro";
import {
	REDIRECT_BODY_LIMIT_BYTES,
	isSelfRedirect,
	parseRedirectInput,
	parseRedirectListQuery,
	serializeRedirect,
} from "../../../../lib/api/admin-redirects.ts";
import { canPerformAdminActions } from "../../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../../lib/db/client.ts";
import { isUniqueViolation } from "../../../../lib/db/errors.ts";
import {
	createRedirect,
	findRedirectByFromPath,
	listRedirects,
} from "../../../../lib/db/repositories/admin/redirects.ts";
import { jsonResponse, methodNotAllowed } from "../../../../lib/http/json.ts";
import { readLimitedJson } from "../../../../lib/http/request.ts";

export const prerender = false;

const DUPLICATE_FROM_PATH = {
	ok: false,
	error: "Path asal sudah dipakai.",
	fields: { fromPath: "Path asal sudah dipakai." },
};

export const GET: APIRoute = async ({ locals, url }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const parsedQuery = parseRedirectListQuery(url.searchParams);
	if (!parsedQuery.ok) {
		return jsonResponse(
			{ ok: false, error: parsedQuery.message },
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin redirects API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const page = await listRedirects({
			active: parsedQuery.query.active,
			limit: parsedQuery.query.limit,
			offset: parsedQuery.query.offset,
		});
		return jsonResponse({
			ok: true,
			items: page.items.map(serializeRedirect),
			nextOffset: page.nextOffset,
		});
	} catch {
		console.error("Admin redirects API: gagal memuat daftar redirect.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const POST: APIRoute = async ({ locals, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const parsedBody = await readLimitedJson(request, REDIRECT_BODY_LIMIT_BYTES);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const validated = parseRedirectInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{
				ok: false,
				error: "Data redirect belum valid.",
				fields: validated.errors,
			},
			{ status: 400 },
		);
	}

	if (isSelfRedirect(validated.data)) {
		return jsonResponse(
			{
				ok: false,
				error: "Data redirect belum valid.",
				fields: { toPath: "Tujuan redirect tidak boleh sama dengan path asal." },
			},
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin redirects API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const existing = await findRedirectByFromPath(validated.data.fromPath);
		if (existing) {
			return jsonResponse(DUPLICATE_FROM_PATH, { status: 409 });
		}
		const row = await createRedirect(validated.data);
		return jsonResponse(
			{ ok: true, item: serializeRedirect(row) },
			{ status: 201 },
		);
	} catch (error) {
		if (isUniqueViolation(error)) {
			return jsonResponse(DUPLICATE_FROM_PATH, { status: 409 });
		}
		console.error("Admin redirects API: gagal membuat redirect.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET, POST");
};
