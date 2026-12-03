<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { devicePixelRatio } from 'svelte/reactivity/window';
	import { getContextParent, PIXI } from 'pixi-svelte';
	import { HIT_PLACEMENT } from '../game/hitSoftTiming';
	import type { GolferHit } from '../game/golferHit';
	import { getContext } from '../game/context';

	const {
		x,
		y,
		scale,
		native,
		warm,
		tint,
		hit,
		hitTime,
	}: {
		x: number;
		y: number;
		scale: number;
		native: boolean;
		warm: boolean;
		tint: number;
		hit?: GolferHit;
		hitTime: number;
	} = $props();
	const { stateApp } = getContext();
	const parent = getContextParent().parent;
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	let canvas = $state<HTMLCanvasElement>();
	let retina = $state.raw<PIXI.Application>();
	let phase = 0;

	$effect(() => {
		if (!native || !canvas) return;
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
				if (active) retina = candidate;
				else candidate.destroy();
			})
			.catch(() => {
				if (candidate.renderer) candidate.destroy();
			});
		return () => {
			active = false;
			if (retina !== candidate) return;
			hit?.group.removeFromParent();
			retina = undefined;
			candidate.destroy();
		};
	});

	$effect(() => {
		if (!hit) return;
		const { group } = hit;
		const surface = native ? retina : undefined;
		const target = surface?.stage ?? parent;
		target.addChild(group);
		group.visible = true;
		return () => group.removeFromParent();
	});

	$effect(() => {
		if (!hit || scale <= 0) return;
		if (native && retina) {
			hit.group.position.set(0);
			hit.group.scale.set(scale);
			hit.tint(0xffffff);
			retina.renderer.resize(
				HIT_PLACEMENT.width * scale,
				HIT_PLACEMENT.height * scale,
				Math.min(devicePixelRatio.current || 1, 1 / scale),
			);
			retina.render();
		} else {
			hit.group.position.set(-HIT_PLACEMENT.left, -HIT_PLACEMENT.floor);
			hit.group.scale.set(1);
			hit.tint(tint);
		}
	});

	$effect(() => {
		const ticker = stateApp.pixiApplication?.ticker;
		if (!hit || !ticker) return;
		const rig = hit;
		if (reduced.current) {
			rig.pose(0, -1);
			retina?.render();
			return;
		}
		function advance(tick: PIXI.Ticker) {
			phase += Math.min(tick.deltaMS, 50);
			rig.pose(phase, hitTime);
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
</script>

{#if native}
	<canvas
		bind:this={canvas}
		class:warm
		hidden={!retina}
		style:left={x - HIT_PLACEMENT.left * scale + 'px'}
		style:top={y - HIT_PLACEMENT.floor * scale + 'px'}
		style:width={HIT_PLACEMENT.width * scale + 'px'}
		style:height={HIT_PLACEMENT.height * scale + 'px'}
		data-scenery="Golfer rig"
		aria-hidden="true"
	></canvas>
{/if}

<style>
	canvas {
		position: absolute;
		pointer-events: none;
	}
	.warm {
		filter: sepia(0.18) brightness(0.94);
	}
</style>
