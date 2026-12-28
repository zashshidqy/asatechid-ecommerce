import type { APIRoute } from "astro";
import { isDatabaseConfigured, getPool } from "../../lib/db/client.ts";
import { jsonResponse, methodNotAllowed } from "../../lib/http/json.ts";

export const prerender = false;

const DATABASE_CHECK_TIMEOUT_MS = 3000;

async function checkDatabase(): Promise<"connected" | "not_configured" | "unreachable"> {
	if (!isDatabaseConfigured()) return "not_configured";

	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		await Promise.race([
			getPool().query("select 1"),
			new Promise<never>((_, reject) => {
				timer = setTimeout(
					() => reject(new Error("timeout")),
					DATABASE_CHECK_TIMEOUT_MS,
				);
			}),
		]);
		return "connected";
	} catch {
		console.error("Health check: database unreachable.");
		return "unreachable";
	} finally {
		if (timer) clearTimeout(timer);
	}
}

export const GET: APIRoute = async () => {
	const database = await checkDatabase();
	const ok = database === "connected";
	return jsonResponse(
		{
			ok,
			service: "asatechid",
			database,
		},
		{ status: ok ? 200 : 503 },
	);
};

export const ALL: APIRoute = async () => {
	return methodNotAllowed("GET");
};
