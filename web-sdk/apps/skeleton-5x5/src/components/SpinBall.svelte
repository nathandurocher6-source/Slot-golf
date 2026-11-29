<script lang="ts">
	import { onDestroy } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { golfAssetUrl } from '../game/golfAssets';

	const { spinning }: { spinning: boolean } = $props();
	const reduceMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
	// 24 existing views packed by scripts/pack_spin_frames.py.
	const columns = 6;
	const rows = 4;
	const frameCount = columns * rows;
	const cellSize = 176;
	const maxSpeed = 1.05; // revolutions per second
	let atlas: HTMLImageElement | undefined = $state();
	let decoded = $state(false);
	let visible = $state(true);
	let motion = $state<'idle' | 'accelerating' | 'spinning' | 'slowing'>('idle');
	let running = false;
	let speed = 0;
	let turns = 0;
	let previousTime: number | undefined;
	let animation: number | undefined;
	let frame = 0;

	function stop(reset = false) {
		if (animation !== undefined) cancelAnimationFrame(animation);
		animation = undefined;
		previousTime = undefined;
		speed = 0;
		motion = 'idle';
		if (reset) {
			turns = frame = 0;
			atlas?.style.setProperty('transform', 'translate3d(0,0,0)');
		}
	}

	function draw(time: number) {
		animation = undefined;
		const elapsed = Math.min((time - (previousTime ?? time)) / 1000, 0.05);
		previousTime = time;
		const ramp = running ? 0.28 : 0.38;
		const target = running ? maxSpeed : 0;
		const step = (maxSpeed * elapsed) / ramp;
		const nextSpeed = running ? Math.min(target, speed + step) : Math.max(0, speed - step);
		turns = (turns + ((speed + nextSpeed) / 2) * elapsed) % 1;
		speed = nextSpeed;
		const nextFrame = Math.floor(turns * frameCount);
		if (atlas && nextFrame !== frame) {
			frame = nextFrame;
			const x = ((frame % columns) * -100) / columns;
			const y = (Math.floor(frame / columns) * -100) / rows;
			atlas.style.transform = `translate3d(${x}%, ${y}%, 0)`;
		}

		if (running || speed > 0) {
			motion = running ? (speed < maxSpeed ? 'accelerating' : 'spinning') : 'slowing';
			animation = requestAnimationFrame(draw);
		} else {
			stop();
		}
	}

	$effect(() => {
		running = spinning && !reduceMotion.current && visible;
		if (reduceMotion.current || !visible) {
			stop(true);
		} else if (decoded && atlas && (running || speed > 0) && animation === undefined) {
			animation = requestAnimationFrame(draw);
		}
	});

	$effect(() => {
		const sync = () => (visible = !document.hidden);
		sync();
		document.addEventListener('visibilitychange', sync);
		return () => document.removeEventListener('visibilitychange', sync);
	});
	$effect(() => {
		const image = atlas;
		if (image)
			void image.decode().then(
				() => (decoded = true),
				() => {},
			);
	});
	onDestroy(() => stop());
</script>

<span class="spin-sphere" data-motion={motion} data-frames={frameCount} aria-hidden="true">
	{#if !decoded}<img
			class="fallback"
			src={golfAssetUrl('golf-ball')}
			alt=""
			draggable="false"
		/>{/if}
	<img
		bind:this={atlas}
		class:decoded
		src={golfAssetUrl('spin-ball-24')}
		alt=""
		draggable="false"
		width={columns * cellSize}
		height={rows * cellSize}
		style:width={`${columns * 100}%`}
	/>
</span>

<style>
	.spin-sphere {
		display: block;
		position: relative;
		width: 81%;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: 50%;
		pointer-events: none;
	}
	img {
		position: absolute;
		inset: 0 auto auto 0;
		display: block;
		height: auto;
		max-width: none;
		transform: translate3d(0, 0, 0);
		visibility: hidden;
	}
	.decoded,
	.fallback {
		visibility: visible;
	}
	.fallback {
		width: 100%;
	}
</style>
