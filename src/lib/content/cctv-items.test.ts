import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCctvItems } from "./cctv-items.ts";

test("normalizeCctvItems converts EmDash repeater objects to strings", () => {
	assert.deepEqual(
		normalizeCctvItems([
			{ item: "DVR 4 channel" },
			{ item: " 4 kamera Turbo HD 2 MP indoor/outdoor " },
			{ item: "" },
			{ label: "Fallback label" },
			"Plain string",
			null,
			42,
		]),
		[
			"DVR 4 channel",
			"4 kamera Turbo HD 2 MP indoor/outdoor",
			"Fallback label",
			"Plain string",
		],
	);
});

test("normalizeCctvItems tolerates non-array values", () => {
	assert.deepEqual(normalizeCctvItems(null), []);
	assert.deepEqual(normalizeCctvItems("not-an-array"), []);
});
