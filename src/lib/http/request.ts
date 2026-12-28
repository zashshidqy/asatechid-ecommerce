export const DEFAULT_JSON_BODY_LIMIT_BYTES = 16 * 1024;

export type ReadJsonResult =
	| { ok: true; value: unknown }
	| { ok: false; status: 400 | 413 | 415; message: string };

export type ReadFormDataResult =
	| { ok: true; formData: FormData }
	| { ok: false; status: 400 | 413 | 415; message: string };

type ReadBytesResult =
	| { ok: true; bytes: Uint8Array<ArrayBuffer> }
	| { ok: false; status: 400 | 413; message: string };

export function isJsonContentType(request: Request): boolean {
	const header = request.headers.get("content-type");
	if (!header) return false;
	return header.split(";")[0]?.trim().toLowerCase() === "application/json";
}

export function isMultipartFormData(request: Request): boolean {
	const header = request.headers.get("content-type");
	if (!header) return false;
	return header.split(";")[0]?.trim().toLowerCase() === "multipart/form-data";
}

/**
 * Reads a request body with a hard byte limit enforced while streaming, so a
 * missing/false Content-Length cannot bypass it.
 */
async function readLimitedBytes(
	request: Request,
	maxBytes: number,
): Promise<ReadBytesResult> {
	const contentLength = Number(request.headers.get("content-length"));
	if (Number.isFinite(contentLength) && contentLength > maxBytes) {
		return { ok: false, status: 413, message: "Ukuran body terlalu besar." };
	}

	if (!request.body) {
		return { ok: false, status: 400, message: "Body permintaan wajib diisi." };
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

	const combined = new Uint8Array(new ArrayBuffer(totalBytes));
	let offset = 0;
	for (const chunk of chunks) {
		combined.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return { ok: true, bytes: combined };
}

/**
 * Reads and parses a JSON request body with a hard byte limit.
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

	if (!request.body) {
		return { ok: false, status: 400, message: "Body JSON wajib diisi." };
	}

	const result = await readLimitedBytes(request, maxBytes);
	if (!result.ok) return result;

	const text = new TextDecoder().decode(result.bytes).trim();
	if (!text) {
		return { ok: false, status: 400, message: "Body JSON wajib diisi." };
	}

	try {
		return { ok: true, value: JSON.parse(text) };
	} catch {
		return { ok: false, status: 400, message: "Body JSON tidak valid." };
	}
}

/**
 * Reads a multipart/form-data body with a hard byte limit, then parses it.
 */
export async function readLimitedFormData(
	request: Request,
	maxBytes: number,
): Promise<ReadFormDataResult> {
	if (!isMultipartFormData(request)) {
		return {
			ok: false,
			status: 415,
			message: "Content-Type harus multipart/form-data.",
		};
	}
	const contentType = request.headers.get("content-type") ?? "";
	if (!request.body) {
		return { ok: false, status: 400, message: "Form wajib diisi." };
	}
	const result = await readLimitedBytes(request, maxBytes);
	if (!result.ok) return result;
	try {
		const formData = await new Response(result.bytes, {
			headers: { "content-type": contentType },
		}).formData();
		return { ok: true, formData };
	} catch {
		return { ok: false, status: 400, message: "Form tidak valid." };
	}
}
