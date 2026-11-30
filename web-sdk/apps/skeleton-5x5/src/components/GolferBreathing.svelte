<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { devicePixelRatio } from 'svelte/reactivity/window';
	import { getContextParent, PIXI } from 'pixi-svelte';
	import { createGolferBreathing, BREATH_DURATION } from '../game/golferBreathing';
	import { roundDisplay } from '../game/roundDisplay.svelte';
	import { SHOT } from '../game/practiceShot';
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
		shot: number;
		contactX: number;
		contactY: number;
		onShotFrame: (time: number) => void;
	};
	const {
		texture,
		x,
		y,
		scale,
		top,
		native,
		warm,
		tint,
		motion = 'idle',
		shot,
		contactX,
		contactY,
		onShotFrame,
	}: Props = $props();
	const { stateApp, eventEmitter } = getContext();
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
	let lastShot = untrack(() => shot);
	let shotTime = -1;
	let recoveryTime = -1;
	let interruptedPose = -1;
	let recovering = false;
	// Reserve just the space used by the two extremes of the stroke.
	const leftMargin = texture.height * 0.032;
	const topMargin = texture.height * 0.012;
	const canvasWidth = $derived(width + texture.height * 0.079 * scale);
	const canvasHeight = $derived(height + texture.height * 0.037 * scale);

	$effect(() => {
		if (shot === lastShot) return;
		lastShot = shot;
		if (!reduced.current && inView && scale > 0 && !document.hidden && (!native || retina)) {
			shotTime = 0;
			interruptedPose = -1;
			recoveryTime = -1;
			recovering = false;
		}
	});

	function interrupt() {
		if (shotTime < 0 || recovering) return;
		recovering = true;
		interruptedPose = shotTime;
		recoveryTime = 0;
		if (shotTime < SHOT.impact) shotTime = -1;
	}
	eventEmitter.subscribeOnMount({ bet: interrupt });
	$effect(() => {
		if (!roundDisplay.settled) interrupt();
	});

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
			mesh.position.set(leftMargin * scale, topMargin * scale);
			mesh.scale.set(scale);
			mesh.tint = 0xffffff;
			retina.renderer.resize(
				canvasWidth,
				canvasHeight,
				Math.min(devicePixelRatio.current || 1, 1 / scale),
			);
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
			shotTime = -1;
			recoveryTime = -1;
			interruptedPose = -1;
			onShotFrame(-1);
			rig.pose(0);
			geometry.getBuffer('aPosition').update();
			return;
		}

		function advance(tick: PIXI.Ticker) {
			const dt = Math.min(tick.deltaMS, 50);
			phase = (phase + dt) % (BREATH_DURATION * 45000);
			if (shotTime >= 0) {
				// The pose and equipment use the same impact sample, even under a slow frame.
				shotTime =
					shotTime < SHOT.impact && shotTime + dt > SHOT.impact ? SHOT.impact : shotTime + dt;
				if (shotTime >= SHOT.recovery) shotTime = -1;
				onShotFrame(shotTime);
			}
			if (recoveryTime >= 0) {
				recoveryTime += dt;
				if (recoveryTime >= 175) {
					recoveryTime = -1;
					interruptedPose = -1;
				}
			}
			rig.pose(
				phase,
				interruptedPose >= 0 ? interruptedPose : recovering ? -1 : shotTime,
				contactX,
				contactY,
				recoveryTime >= 0 ? 1 - recoveryTime / 175 : 1,
				1,
			);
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
			<canvas
				bind:this={canvas}
				class:replaced={!retina}
				style:left={`-${leftMargin * scale}px`}
				style:top={`-${topMargin * scale}px`}
				style:width={`${canvasWidth}px`}
				style:height={`${canvasHeight}px`}
			></canvas>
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
