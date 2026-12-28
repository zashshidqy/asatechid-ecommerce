export const DEFAULT_JSON_BODY_LIMIT_BYTES = 16 * 1024;

export type ReadJsonResult =
	| { ok: true; value: unknown }
	| { ok: false; status: 400 | 413 | 415; message: string };

export function isJsonContentType(request: Request): boolean {
	const header = request.headers.get("content-type");
	if (!header) return false;
	return header.split(";")[0]?.trim().toLowerCase() === "application/json";
}

/**
 * Reads and parses a JSON request body with a hard byte limit. The limit is
 * enforced while streaming, so a missing/false Content-Length cannot bypass it.
 */
export async function readLimitedJson(
	request: Request,
	maxBytes: number = DEFAULT_JSON_BODY_LIMIT_BYTES,
): Promise<ReadJsonResult> {
	if (!isJsonContentType(request)) {
		return {
			ok: false,
			status: 415,
			message: "Content-Type harus application/json.",
		};
	}

	const contentLength = Number(request.headers.get("content-length"));
	if (Number.isFinite(contentLength) && contentLength > maxBytes) {
		return { ok: false, status: 413, message: "Ukuran body terlalu besar." };
	}

	if (!request.body) {
		return { ok: false, status: 400, message: "Body JSON wajib diisi." };
	}

	const reader = request.body.getReader();
	const chunks: Uint8Array[] = [];
	let totalBytes = 0;

	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			totalBytes += value.byteLength;
			if (totalBytes > maxBytes) {
				await reader.cancel().catch(() => undefined);
				return { ok: false, status: 413, message: "Ukuran body terlalu besar." };
			}
			chunks.push(value);
		}
	} catch {
		return { ok: false, status: 400, message: "Body permintaan tidak dapat dibaca." };
	}

	const combined = new Uint8Array(totalBytes);
	let offset = 0;
	for (const chunk of chunks) {
		combined.set(chunk, offset);
		offset += chunk.byteLength;
	}

	const text = new TextDecoder().decode(combined).trim();
	if (!text) {
		return { ok: false, status: 400, message: "Body JSON wajib diisi." };
	}

	try {
		return { ok: true, value: JSON.parse(text) };
	} catch {
		return { ok: false, status: 400, message: "Body JSON tidak valid." };
	}
}
