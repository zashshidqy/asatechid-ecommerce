/**
 * Normalizes CCTV package line items.
 *
 * EmDash stored repeater fields as `[{ item: "..." }]`, while the custom
 * schema keeps a plain `string[]`. Older imported rows may still contain the
 * object shape, so reads and imports both pass through this helper.
 */
export function normalizeCctvItems(value: unknown): string[] {
	const list = Array.isArray(value) ? value : [];
	const result: string[] = [];
	for (const entry of list) {
		if (typeof entry === "string") {
			const trimmed = entry.trim();
			if (trimmed) result.push(trimmed);
			continue;
		}
		if (!entry || typeof entry !== "object") continue;
		const record = entry as Record<string, unknown>;
		for (const key of ["item", "label", "text", "value"]) {
			const candidate = record[key];
			if (typeof candidate === "string" && candidate.trim()) {
				result.push(candidate.trim());
				break;
			}
		}
	}
	return result;
}
