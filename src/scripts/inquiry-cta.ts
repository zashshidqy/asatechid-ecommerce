export function greetingInJakarta(date = new Date()): string {
	const hour = Number(
		new Intl.DateTimeFormat("en-GB", {
			timeZone: "Asia/Jakarta",
			hour: "2-digit",
			hourCycle: "h23",
		}).format(date),
	);
	if (hour < 11) return "Selamat pagi";
	if (hour < 15) return "Selamat siang";
	return "Selamat sore";
}

export function initInquiryCtas(): void {
	for (const link of document.querySelectorAll<HTMLAnchorElement>(
		"a.inquiry-whatsapp-link, a.checkout-whatsapp-link",
	)) {
		link.addEventListener("click", () => {
			const section = link.closest<HTMLElement>(".inquiry-cta");
			const input = section?.querySelector<HTMLInputElement>(
				"[data-inquiry-quantity]",
			);
			const enteredQuantity = Number(input?.value);
			const maximum = input?.max ? Number(input.max) : Number.MAX_SAFE_INTEGER;
			const quantity =
				Number.isSafeInteger(enteredQuantity) && enteredQuantity >= 1
					? Math.min(enteredQuantity, maximum)
					: 1;
			if (input) input.value = String(quantity);

			const url = new URL(link.href);
			const message = url.searchParams.get("text");
			if (!message) return;

			const priceMatch = message.match(/^Harga Satuan: Rp(?: ([\d.]+))?$/m);
			const price = Number(priceMatch?.[1]?.replaceAll(".", ""));
			const hasPrice = Number.isFinite(price) && price >= 0;
			const total = hasPrice
				? new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
						price * quantity,
					)
				: "";

			const updated = message
				.replace(
					/^Selamat (?:pagi\/siang\/sore|pagi|siang|sore)/m,
					greetingInJakarta(),
				)
				.replace(/^Quantity:.*$/m, `Quantity: ${quantity}`)
				.replace(/^Subtotal:.*$/m, `Subtotal: Rp${total ? ` ${total}` : ""}`)
				.replace(/^Total Quantity:.*$/m, `Total Quantity: ${quantity}`)
				.replace(/^Total Harga:.*$/m, `Total Harga: Rp${total ? ` ${total}` : ""}`);
			url.searchParams.set("text", updated);
			link.href = url.href;
		});
	}
}
