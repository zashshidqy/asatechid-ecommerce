import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { animate } from "motion/mini";

const CARD_SELECTOR = ".card, .package-card, .brand-tile, .category-tile";

export function initCardMotion(): void {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

	gsap.registerPlugin(ScrollTrigger);

	const lenis = new Lenis({
		anchors: true,
		lerp: 0.1,
		respectReducedMotion: true,
	});
	lenis.on("scroll", ScrollTrigger.update);
	gsap.ticker.add((time) => lenis.raf(time * 1000));
	gsap.ticker.lagSmoothing(0);

	const cards = gsap.utils.toArray<HTMLElement>(CARD_SELECTOR);
	gsap.set(cards, {
		autoAlpha: 0,
		y: 44,
		scale: 0.96,
		rotateX: 5,
		transformPerspective: 900,
		transformOrigin: "center bottom",
	});
	ScrollTrigger.batch(cards, {
		start: "top 90%",
		onEnter: (batch) => {
			gsap.to(batch, {
				autoAlpha: 1,
				y: 0,
				scale: 1,
				rotateX: 0,
				duration: 0.75,
				ease: "back.out(1.25)",
				stagger: 0.09,
				overwrite: true,
			});
			gsap.fromTo(
				batch.flatMap((card) =>
					Array.from(card.querySelectorAll<HTMLElement>("img, .package-card__placeholder")),
				),
				{ scale: 1.1 },
				{
					scale: 1,
					duration: 1,
					ease: "power3.out",
					stagger: 0.06,
					overwrite: true,
				},
			);
		},
		once: true,
	});

	if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

	for (const card of cards) {
		const media = card.querySelector<HTMLElement>("img, .package-card__placeholder");

		card.addEventListener("pointerenter", () => {
			card.style.willChange = "transform";
			animate(
				card,
				{ transform: "perspective(900px) translateY(-8px) scale(1.025)" },
				{ duration: 0.28, ease: "easeOut" },
			);
			if (media) {
				animate(media, { scale: 1.055 }, { duration: 0.4, ease: "easeOut" });
			}
		});
		card.addEventListener("pointermove", (event) => {
			const bounds = card.getBoundingClientRect();
			const rotateY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 5;
			const rotateX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -5;
			animate(
				card,
				{
					transform: `perspective(900px) translateY(-8px) scale(1.025) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
				},
				{ duration: 0.16, ease: "easeOut" },
			);
		});
		card.addEventListener("pointerleave", () => {
			animate(
				card,
				{ transform: "perspective(900px) translateY(0) scale(1) rotateX(0) rotateY(0)" },
				{ duration: 0.38, ease: "easeOut" },
			).then(() => {
				card.style.willChange = "";
			});
			if (media) {
				animate(media, { scale: 1 }, { duration: 0.4, ease: "easeOut" });
			}
		});
	}
}
