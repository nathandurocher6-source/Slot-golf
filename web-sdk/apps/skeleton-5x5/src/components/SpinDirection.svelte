<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';

	const { active }: { active: boolean } = $props();
	const reducedMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
	let arrow: SVGSVGElement;
	let frame = 0;
	let previous = 0;
	let angle = 0;
	let speed = 0;
	let moving = false;
	let braking:
		| { start: number; angle: number; travel: number; duration: number; entry: number }
		| undefined;

	function rest() {
		cancelAnimationFrame(frame);
		frame = previous = speed = angle = 0;
		braking = undefined;
		arrow.style.rotate = '0deg';
	}

	function tick(now: number) {
		const elapsed = previous ? Math.min((now - previous) / 1000, 0.05) : 1 / 60;
		previous = now;
		if (moving) {
			braking = undefined;
			speed += (465 - speed) * (1 - Math.exp(-elapsed / 0.15));
			angle = (angle + speed * elapsed) % 360;
		} else {
			if (!braking) {
				const remainder = (360 - angle) % 360;
				const travel = remainder < 38 ? remainder + 360 : remainder;
				const duration = Math.max(0.22, Math.min(0.66, (2.2 * travel) / Math.max(240, speed)));
				braking = {
					start: now,
					angle,
					travel,
					duration,
					entry: Math.min(speed, (2.9 * travel) / duration),
				};
			}
			const { start, angle: initial, travel, duration, entry } = braking;
			const t = (now - start) / (1000 * duration);
			if (t >= 1) {
				rest();
				return;
			}
			// Hermite interpolation preserves entry speed and reaches the home angle at zero speed.
			angle =
				(initial + (3 * t ** 2 - 2 * t ** 3) * travel + t * (1 - t) ** 2 * entry * duration) % 360;
			speed = ((6 * t - 6 * t ** 2) * travel) / duration + (1 - 4 * t + 3 * t ** 2) * entry;
		}
		arrow.style.rotate = `${angle}deg`;
		frame = requestAnimationFrame(tick);
	}

	function sync() {
		if (document.hidden || reducedMotion.current) {
			rest();
			return;
		}
		if (!frame && moving) frame = requestAnimationFrame(tick);
	}

	$effect(() => {
		moving = active;
		sync();
	});
	$effect(() => {
		document.addEventListener('visibilitychange', sync);
		return () => {
			document.removeEventListener('visibilitychange', sync);
			cancelAnimationFrame(frame);
		};
	});
</script>

<svg bind:this={arrow} class="spin-direction" viewBox="0 0 100 100" fill="none" aria-hidden="true">
	<path class="arc" d="M27.37 72.63 A32 32 0 1 1 68.35 76.21" />
	<path
		class="tip"
		d="M-8 -8 Q-9 -9 -6 -9 L11 -1 Q13 0 11 1 L-6 9 Q-9 9 -8 7 L-5 0Z"
		transform="translate(68.35 76.21) rotate(145)"
	/>
</svg>

<style>
	.spin-direction {
		position: absolute;
		inset: 6%;
		width: 88%;
		height: 88%;
		transform-origin: center;
		pointer-events: none;
		overflow: visible;
	}
	.arc {
		stroke: #124631;
		stroke-width: 7.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.tip {
		fill: #124631;
	}
</style>
