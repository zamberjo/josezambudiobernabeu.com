/*
 * The one effect CSS cannot do, since it follows the speed of the scroll. It
 * only sets `scale`, which the scroll-driven animations in app.css leave free
 * on the names. It does not run with reduced motion.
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
