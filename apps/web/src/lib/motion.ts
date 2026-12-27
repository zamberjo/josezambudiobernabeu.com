/*
 * The two effects CSS cannot do: they follow the speed of the scroll and the
 * pointer. Each one only sets `scale` or `translate`, which the scroll-driven
 * animations in app.css leave free on those elements. Neither runs with
 * reduced motion.
 */

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Flattens the element while the page scrolls fast, up to 14 % at 2.5 px/ms. */
export function squash(node: HTMLElement) {
	let lastY = window.scrollY;
	let lastTime = performance.now();
	let speed = 0;
	let frame = 0;

	function settle() {
		speed *= 0.86;
		if (speed < 0.01) speed = 0;
		node.style.scale = speed ? `1 ${(1 - 0.14 * speed).toFixed(3)}` : '';
		frame = speed ? requestAnimationFrame(settle) : 0;
	}

	function onscroll() {
		const now = performance.now();
		if (now > lastTime && !reduced()) {
			const current = Math.abs(window.scrollY - lastY) / (now - lastTime) / 2.5;
			speed = Math.max(speed, Math.min(1, current));
		}
		lastY = window.scrollY;
		lastTime = now;
		if (!frame && speed) frame = requestAnimationFrame(settle);
	}

	window.addEventListener('scroll', onscroll, { passive: true });
	return () => {
		window.removeEventListener('scroll', onscroll);
		cancelAnimationFrame(frame);
	};
}

/** How far from a button the pointer starts to pull it, and how far it goes. */
const REACH = 24;
const PULL = 6;

/** Buttons lean towards a nearby mouse. Touch screens get nothing. */
export function magnetism() {
	const mouse = matchMedia('(hover: hover) and (pointer: fine)');
	let frame = 0;

	function pull(x: number, y: number) {
		frame = 0;
		// Every read before any write, so a move costs one layout at most.
		const moves = [...document.querySelectorAll<HTMLElement>('.button')].map((button) => {
			const box = button.getBoundingClientRect();
			const dx = (x - box.left - box.width / 2) / (box.width / 2 + REACH);
			const dy = (y - box.top - box.height / 2) / (box.height / 2 + REACH);
			const near = Math.abs(dx) < 1 && Math.abs(dy) < 1;
			return [
				button,
				near ? `${(PULL * dx).toFixed(1)}px ${(PULL * dy).toFixed(1)}px` : ''
			] as const;
		});
		for (const [button, translate] of moves) button.style.translate = translate;
	}

	function onpointermove({ clientX, clientY }: PointerEvent) {
		if (frame || !mouse.matches || reduced()) return;
		frame = requestAnimationFrame(() => pull(clientX, clientY));
	}

	window.addEventListener('pointermove', onpointermove, { passive: true });
	return () => {
		window.removeEventListener('pointermove', onpointermove);
		cancelAnimationFrame(frame);
	};
}
