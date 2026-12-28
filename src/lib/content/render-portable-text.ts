/**
 * Minimal, dependency-free Portable Text renderer for public pages stored in
 * the custom PostgreSQL backend.
 *
 * Only a conservative allowlist of blocks and marks is rendered. Text is
 * always HTML-escaped and links must pass `isSafeHref`, so stored content can
 * never inject markup or `javascript:` URLs. Unknown blocks/marks are skipped
 * safely so imported or future content cannot break the public page.
 */

const SAFE_ABSOLUTE_HREF = /^(https?:|mailto:|tel:)/i;
const SAFE_RELATIVE_BASE = "https://asatech.invalid/";

const HEADING_TAGS: Readonly<Record<string, string>> = {
	h2: "h2",
	h3: "h3",
	h4: "h4",
	h5: "h5",
	h6: "h6",
};

const ALIGN_CLASSES: Readonly<Record<string, string>> = {
	center: "has-text-align-center",
	right: "has-text-align-right",
	justify: "has-text-align-justify",
};

type PlainObject = Record<string, unknown>;

function isPlainObject(value: unknown): value is PlainObject {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasControlCharacter(value: string): boolean {
	for (const character of value) {
		const code = character.codePointAt(0);
		if (code !== undefined && (code <= 0x1f || code === 0x7f)) return true;
	}
	return false;
}

export function escapeHtml(value: string): string {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function isSafeHref(value: string | null | undefined): value is string {
	if (!value || hasControlCharacter(value) || value.includes("\\")) return false;

	if (SAFE_ABSOLUTE_HREF.test(value)) {
		try {
			const parsed = new URL(value);
			return (
				(parsed.protocol === "http:" ||
					parsed.protocol === "https:" ||
					parsed.protocol === "mailto:" ||
					parsed.protocol === "tel:") &&
				!parsed.username &&
				!parsed.password
			);
		} catch {
			return false;
		}
	}

	if (value.startsWith("//")) return false;
	if (!value.startsWith("/") && !value.startsWith("#")) return false;
	try {
		return new URL(value, SAFE_RELATIVE_BASE).origin === new URL(SAFE_RELATIVE_BASE).origin;
	} catch {
		return false;
	}
}

function renderInline(children: unknown, markDefs: Map<string, PlainObject>): string {
	if (!Array.isArray(children)) return "";
	let html = "";

	for (const child of children) {
		if (!isPlainObject(child) || child._type !== "span") continue;
		if (typeof child.text !== "string" || child.text.length === 0) continue;

		let span = escapeHtml(child.text);
		const marks = Array.isArray(child.marks)
			? child.marks.filter((mark): mark is string => typeof mark === "string")
			: [];

		for (const mark of marks) {
			if (mark === "strong") {
				span = `<strong>${span}</strong>`;
			} else if (mark === "em") {
				span = `<em>${span}</em>`;
			} else if (mark === "code") {
				span = `<code>${span}</code>`;
			} else if (mark === "underline") {
				span = `<u>${span}</u>`;
			} else if (mark === "strike-through") {
				span = `<s>${span}</s>`;
			} else if (mark === "superscript") {
				span = `<sup>${span}</sup>`;
			} else if (mark === "subscript") {
				span = `<sub>${span}</sub>`;
			} else {
				const definition = markDefs.get(mark);
				if (
					definition &&
					definition._type === "link" &&
					typeof definition.href === "string" &&
					isSafeHref(definition.href)
				) {
					const blank = definition.blank === true && !definition.href.startsWith("#");
					const attrs = [
						`href="${escapeHtml(definition.href)}"`,
						blank ? 'target="_blank"' : null,
						blank ? 'rel="noopener noreferrer"' : null,
					]
						.filter(Boolean)
						.join(" ");
					span = `<a ${attrs}>${span}</a>`;
				}
			}
		}

		html += span;
	}

	return html;
}

function collectMarkDefs(block: PlainObject): Map<string, PlainObject> {
	const definitions = new Map<string, PlainObject>();
	if (!Array.isArray(block.markDefs)) return definitions;
	for (const item of block.markDefs) {
		if (!isPlainObject(item) || typeof item._key !== "string" || !item._key) continue;
		definitions.set(item._key, item);
	}
	return definitions;
}

function alignClassFor(block: PlainObject): string {
	if (typeof block.textAlign !== "string") return "";
	const className = ALIGN_CLASSES[block.textAlign];
	return className ? ` class="${className}"` : "";
}

function listTypeFor(block: PlainObject): "ul" | "ol" | null {
	if (block.listItem === "bullet") return "ul";
	if (block.listItem === "number") return "ol";
	return null;
}

function listLevelFor(block: PlainObject): number {
	return typeof block.level === "number" &&
		Number.isInteger(block.level) &&
		block.level >= 1 &&
		block.level <= 6
		? block.level
		: 1;
}

/**
 * Renders stored Portable Text blocks to a safe HTML string.
 */
export function renderPortableTextHtml(blocks: unknown): string {
	if (!Array.isArray(blocks)) return "";

	const parts: string[] = [];
	const openLists: Array<{ tag: "ul" | "ol"; level: number }> = [];

	const closeListsTo = (level: number) => {
		while (openLists.length > 0 && openLists[openLists.length - 1]!.level >= level) {
			const open = openLists.pop()!;
			parts.push(`</${open.tag}>`);
		}
	};

	const closeAllLists = () => closeListsTo(0);

	for (const block of blocks) {
		if (!isPlainObject(block)) {
			closeAllLists();
			continue;
		}

		if (block._type !== "block" || !Array.isArray(block.children)) {
			// Unknown block types (images, embeds, etc.) are skipped safely.
			closeAllLists();
			continue;
		}

		const markDefs = collectMarkDefs(block);
		const inline = renderInline(block.children, markDefs);
		if (!inline) {
			continue;
		}

		const listTag = listTypeFor(block);
		if (listTag) {
			const level = listLevelFor(block);
			while (openLists.length > 0 && openLists[openLists.length - 1]!.level > level) {
				const open = openLists.pop()!;
				parts.push(`</${open.tag}>`);
			}
			const current = openLists[openLists.length - 1];
			if (current && current.level === level && current.tag !== listTag) {
				parts.push(`</${current.tag}>`);
				openLists.pop();
			}
			const top = openLists[openLists.length - 1];
			if (!top || top.level !== level || top.tag !== listTag) {
				parts.push(`<${listTag}>`);
				openLists.push({ tag: listTag, level });
			}
			parts.push(`<li>${inline}</li>`);
			continue;
		}

		closeAllLists();

		const style = typeof block.style === "string" ? block.style : "normal";
		const alignAttr = alignClassFor(block);
		const heading = HEADING_TAGS[style];
		if (heading) {
			parts.push(`<${heading}${alignAttr}>${inline}</${heading}>`);
		} else if (style === "blockquote") {
			parts.push(`<blockquote${alignAttr}>${inline}</blockquote>`);
		} else {
			parts.push(`<p${alignAttr}>${inline}</p>`);
		}
	}

	closeAllLists();
	return parts.join("");
}
