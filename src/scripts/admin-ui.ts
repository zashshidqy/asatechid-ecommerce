/** Small DOM helpers shared by the custom admin pages. No innerHTML. */

export interface ElOptions {
	class?: string;
	text?: string;
	attrs?: Record<string, string>;
	on?: Partial<{
		[K in keyof HTMLElementEventMap]: (event: HTMLElementEventMap[K]) => void;
	}>;
}

export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	options: ElOptions = {},
	children: Array<Node | string> = [],
): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (options.class) node.className = options.class;
	if (options.text !== undefined) node.textContent = options.text;
	if (options.attrs) {
		for (const [key, value] of Object.entries(options.attrs)) {
			node.setAttribute(key, value);
		}
	}
	if (options.on) {
		for (const [event, handler] of Object.entries(options.on)) {
			if (handler) node.addEventListener(event, handler as EventListener);
		}
	}
	for (const child of children) {
		node.append(child);
	}
	return node;
}

/** Resolves a required admin DOM element or throws a clear error. */
export function requireEl<T extends HTMLElement>(
	id: string,
	ctor: abstract new (...args: any[]) => T,
): T {
	const node = document.getElementById(id);
	if (!(node instanceof ctor)) {
		throw new Error(`Elemen admin tidak ditemukan: #${id}`);
	}
	return node;
}

export function showFeedback(
	element: HTMLElement | null,
	message: string,
	kind: "error" | "success" = "error",
): void {
	if (!element) return;
	element.textContent = message;
	element.hidden = message.length === 0;
	element.setAttribute("role", kind === "error" ? "alert" : "status");
	element.className =
		kind === "success"
			? "adm-notice adm-notice--success"
			: "adm-alert";
}

export interface ApiResult {
	ok: boolean;
	status: number;
	payload: {
		ok?: boolean;
		error?: string;
		fields?: Record<string, string>;
		[key: string]: unknown;
	} | null;
}

export async function apiJson(
	url: string,
	options: RequestInit = {},
): Promise<ApiResult> {
	const headers = new Headers(options.headers);
	if (options.body && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}
	headers.set("Accept", "application/json");
	try {
		const response = await fetch(url, {
			...options,
			headers,
			credentials: "same-origin",
		});
		const payload = (await response.json().catch(() => null)) as ApiResult["payload"];
		return { ok: response.ok && Boolean(payload?.ok), status: response.status, payload };
	} catch {
		return { ok: false, status: 0, payload: null };
	}
}

export function describeApiError(result: ApiResult, fallback: string): string {
	if (result.status === 0) return "Tidak dapat terhubung ke server.";
	const base = result.payload?.error || fallback;
	const fields = result.payload?.fields;
	if (fields && typeof fields === "object") {
		const details = Object.values(fields).filter(Boolean);
		if (details.length > 0) return `${base} ${details.join(" ")}`;
	}
	return base;
}

/** Fills a slug field from a source field only while the user has not edited it. */
export function bindMediaPicker(input: HTMLInputElement): void {
	input.readOnly = true;
	input.placeholder = "Pilih gambar dari media";
	input.setAttribute("aria-readonly", "true");
	const button = document.createElement("button");
	button.type = "button";
	button.className = "adm-btn adm-btn--secondary adm-btn--sm";
	button.dataset.mediaPicker = "true";
	button.textContent = "Pilih dari media";
	button.addEventListener("click", async () => {
		const result = await apiJson("/api/admin/media?limit=100&offset=0");
		if (!result.ok) {
			window.alert(describeApiError(result, "Gagal memuat media."));
			return;
		}
		const items = Array.isArray(result.payload?.items)
			? (result.payload.items as Array<{ name: string; url: string }>)
			: [];
		const dialog = document.createElement("dialog");
		dialog.className = "adm-media-picker";
		const title = el("h2", { class: "adm-panel__title", text: "Pilih media" });
		const grid = el("div", { class: "adm-media-picker__grid" });
		if (items.length === 0) grid.append(el("p", { text: "Belum ada media." }));
		for (const item of items) {
			const option = el("button", {
				class: "adm-media-picker__item",
				attrs: { type: "button", title: item.name },
			}, [
				el("img", { attrs: { src: item.url, alt: item.name, loading: "lazy" } }),
				el("span", { text: item.name }),
			]);
			option.addEventListener("click", () => {
				input.value = item.url;
				input.dispatchEvent(new Event("input", { bubbles: true }));
				dialog.close();
				dialog.remove();
			});
			grid.append(option);
		}
		const close = el("button", { class: "adm-btn adm-btn--secondary", text: "Tutup", attrs: { type: "button" } });
		close.addEventListener("click", () => { dialog.close(); dialog.remove(); });
		dialog.append(title, grid, close);
		document.body.append(dialog);
		dialog.addEventListener("close", () => dialog.remove(), { once: true });
		dialog.showModal();
	});
	input.insertAdjacentElement("afterend", button);
}

export function bindAutoSlug(
	source: HTMLInputElement | null,
	target: HTMLInputElement | null,
): void {
	if (!source || !target) return;
	let touched = target.value.trim().length > 0;
	target.addEventListener("input", () => {
		touched = target.value.trim().length > 0;
	});
	source.addEventListener("input", () => {
		if (touched) return;
		target.value = slugifyClient(source.value);
	});
}

function slugifyClient(value: string): string {
	return value
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 100);
}

export function formatDateTime(value: string | null): string {
	if (!value) return "—";
	const date = new Date(value);
	if (!Number.isFinite(date.getTime())) return "—";
	return new Intl.DateTimeFormat("id-ID", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(date);
}

export function toDateTimeLocalValue(value: string | null): string {
	if (!value) return "";
	const date = new Date(value);
	if (!Number.isFinite(date.getTime())) return "";
	const pad = (part: number) => String(part).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string | null {
	const trimmed = value.trim();
	if (!trimmed) return null;
	const date = new Date(trimmed);
	return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

export function statusBadge(
	label: string,
	kind: "published" | "draft" | "archived" | "muted",
): HTMLSpanElement {
	return el("span", { class: `adm-status adm-status--${kind}`, text: label });
}
