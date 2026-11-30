<script lang="ts">
	import { onDestroy } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { devicePixelRatio } from 'svelte/reactivity/window';
	import { getContextParent, PIXI } from 'pixi-svelte';
	import { createGolferBreathing, BREATH_DURATION } from '../game/golferBreathing';
	import { getContext } from '../game/context';
	import { golfAssetUrl } from '../game/golfAssets';

	type Props = {
		texture: PIXI.Texture;
		x: number;
		y: number;
		scale: number;
		top: number;
		native: boolean;
		warm: boolean;
		tint: number;
		motion?: 'idle' | 'still';
	};
	const { texture, x, y, scale, top, native, warm, tint, motion = 'idle' }: Props = $props();
	const { stateApp } = getContext();
	const parent = getContextParent().parent;
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	const rig = createGolferBreathing(texture.width, texture.height);
	const geometry = new PIXI.MeshGeometry(rig);
	const mesh = new PIXI.Mesh({ texture, geometry, label: 'Golfer at address', eventMode: 'none' });
	const url = golfAssetUrl('golfer-address');
	const width = $derived(texture.width * scale);
	const height = $derived(texture.height * scale);
	let surface = $state<HTMLDivElement>();
	let canvas = $state<HTMLCanvasElement>();
	let retina = $state.raw<PIXI.Application>();
	let inView = $state(true);
	let phase = 0;

	$effect(() => {
		if (!native) parent.addChild(mesh);
		return () => mesh.removeFromParent();
	});

	$effect(() => {
		if (!native || !canvas || reduced.current || motion !== 'idle') return;
		// This small canvas replaces the native PNG only after it can render at
		// the host density. It shares the loaded Pixi source and the game ticker.
		const candidate = new PIXI.Application();
		let active = true;
		void candidate
			.init({
				canvas,
				width: 1,
				height: 1,
				backgroundAlpha: 0,
				antialias: false,
				preference: 'webgl',
				powerPreference: 'high-performance',
				autoStart: false,
			})
			.then(() => {
				if (!active) {
					candidate.destroy();
					return;
				}
				candidate.stage.addChild(mesh);
				retina = candidate;
			})
			.catch(() => {
				if (candidate.renderer) candidate.destroy();
			});
		return () => {
			active = false;
			if (retina !== candidate) return;
			mesh.removeFromParent();
			retina = undefined;
			candidate.destroy();
		};
	});

	$effect(() => {
		if (native && retina && scale > 0) {
			mesh.position.set(0, 0);
			mesh.scale.set(scale);
			mesh.tint = 0xffffff;
			retina.renderer.resize(width, height, Math.min(devicePixelRatio.current || 1, 1 / scale));
			retina.render();
		} else if (!native) {
			mesh.position.set(0, top);
			mesh.scale.set(1);
			mesh.tint = tint;
		}
	});

	$effect(() => {
		const target = native ? surface : stateApp.pixiApplication?.canvas;
		if (!target) return;
		const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
		observer.observe(target);
		return () => observer.disconnect();
	});

	$effect(() => {
		const ticker = stateApp.pixiApplication?.ticker;
		if (!ticker || scale <= 0 || !inView || (native && !retina)) return;
		if (reduced.current || motion !== 'idle') {
			rig.pose(0);
			geometry.getBuffer('aPosition').update();
			return;
		}

		function advance(tick: PIXI.Ticker) {
			phase = (phase + Math.min(tick.deltaMS, 50)) % BREATH_DURATION;
			rig.pose(phase);
			geometry.getBuffer('aPosition').update();
			retina?.render();
		}

		function syncVisibility() {
			ticker?.remove(advance);
			if (!document.hidden) ticker?.add(advance, undefined, PIXI.UPDATE_PRIORITY.HIGH);
		}

		document.addEventListener('visibilitychange', syncVisibility);
		syncVisibility();
		return () => {
			ticker.remove(advance);
			document.removeEventListener('visibilitychange', syncVisibility);
		};
	});

	onDestroy(() => {
		mesh.destroy();
		geometry.destroy();
	});
</script>

{#if native}
	<div
		class="native-golfer"
		class:warm
		data-scenery="Golfer at address"
		bind:this={surface}
		style:left={`${x}px`}
		style:top={`${y + top * scale}px`}
		style:width={`${width}px`}
		style:height={`${height}px`}
	>
		<img src={url} alt="" draggable="false" class:replaced={!!retina} />
		{#if motion === 'idle' && !reduced.current}
			<canvas bind:this={canvas} class:replaced={!retina}></canvas>
		{/if}
	</div>
{/if}

<style>
	.native-golfer {
		position: absolute;
		pointer-events: none;
	}
	.native-golfer img,
	.native-golfer canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
	.replaced {
		visibility: hidden;
	}
	.warm {
		filter: sepia(0.18) brightness(0.94);
	}
</style>
