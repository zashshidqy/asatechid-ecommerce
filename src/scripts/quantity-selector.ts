function updateSelector(selector: HTMLElement, nextValue: number): void {
	const input = selector.querySelector<HTMLInputElement>("[data-inquiry-quantity]");
	const output = selector.querySelector<HTMLOutputElement>("[data-quantity-value]");
	const decrease = selector.querySelector<HTMLButtonElement>("[data-quantity-decrease]");
	const increase = selector.querySelector<HTMLButtonElement>("[data-quantity-increase]");
	if (!input || !output || !decrease || !increase) return;

	const maximum = input.max ? Number(input.max) : Number.MAX_SAFE_INTEGER;
	const value = Math.min(Math.max(nextValue, 1), maximum);
	input.value = String(value);
	output.value = String(value);
	output.textContent = String(value);
	decrease.disabled = value <= 1;
	increase.disabled = value >= maximum;
	input.dispatchEvent(new Event("change", { bubbles: true }));
}

export function initQuantitySelectors(): void {
	for (const selector of document.querySelectorAll<HTMLElement>(
		"[data-quantity-selector]",
	)) {
		const input = selector.querySelector<HTMLInputElement>("[data-inquiry-quantity]");
		if (!input || selector.dataset.quantityReady) continue;
		selector.dataset.quantityReady = "true";
		updateSelector(selector, Number(input.value));
		selector
			.querySelector("[data-quantity-decrease]")
			?.addEventListener("click", () => updateSelector(selector, Number(input.value) - 1));
		selector
			.querySelector("[data-quantity-increase]")
			?.addEventListener("click", () => updateSelector(selector, Number(input.value) + 1));
	}
}
