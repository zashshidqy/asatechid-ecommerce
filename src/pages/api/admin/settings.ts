import type { APIRoute } from "astro";
import {
	SETTINGS_BODY_LIMIT_BYTES,
	parseSiteSettingsInput,
	serializeSiteSettings,
} from "../../../lib/api/admin-settings.ts";
import { canPerformAdminActions } from "../../../lib/auth/guard.ts";
import { isDatabaseConfigured } from "../../../lib/db/client.ts";
import { saveSiteSettings } from "../../../lib/db/repositories/admin/site-settings.ts";
import { getSiteSettings } from "../../../lib/db/repositories/site-settings.ts";
import { jsonResponse, methodNotAllowed } from "../../../lib/http/json.ts";
import { readLimitedJson } from "../../../lib/http/request.ts";

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin settings API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const row = await getSiteSettings();
		return jsonResponse({
			ok: true,
			item: row ? serializeSiteSettings(row) : null,
		});
	} catch {
		console.error("Admin settings API: gagal memuat pengaturan situs.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const PUT: APIRoute = async ({ locals, request }) => {
	if (!canPerformAdminActions(locals.authUser)) {
		return jsonResponse(
			{ ok: false, error: "Akses ditolak." },
			{ status: 403 },
		);
	}

	const parsedBody = await readLimitedJson(
		request,
		SETTINGS_BODY_LIMIT_BYTES,
	);
	if (!parsedBody.ok) {
		return jsonResponse(
			{ ok: false, error: parsedBody.message },
			{ status: parsedBody.status },
		);
	}

	const validated = parseSiteSettingsInput(parsedBody.value);
	if (!validated.ok) {
		return jsonResponse(
			{
				ok: false,
				error: "Data pengaturan belum valid.",
				fields: validated.errors,
			},
			{ status: 400 },
		);
	}

	if (!isDatabaseConfigured()) {
		console.error("Admin settings API: database belum dikonfigurasi.");
		return jsonResponse(
			{ ok: false, error: "Layanan admin belum tersedia." },
			{ status: 503 },
		);
	}

	try {
		const row = await saveSiteSettings(validated.data);
		return jsonResponse({ ok: true, item: serializeSiteSettings(row) });
	} catch {
		console.error("Admin settings API: gagal menyimpan pengaturan situs.");
		return jsonResponse(
			{ ok: false, error: "Permintaan gagal diproses." },
			{ status: 500 },
		);
	}
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET, PUT");
};
