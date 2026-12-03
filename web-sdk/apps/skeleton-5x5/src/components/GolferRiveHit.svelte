<script lang="ts">
	import { onMount } from 'svelte';
	import { BaseSprite, PIXI } from 'pixi-svelte';
	import { GOLFER_RIVE as rig, prepareRive } from '../game/practiceRive';
	import { PRACTICE_PLANES } from '../game/practicePlanes';

	const {
		x,
		floor,
		scale,
		native,
		warm,
		tint,
		onframe,
		ondone,
		onerror,
	}: {
		x: number;
		floor: number;
		scale: number;
		native: boolean;
		warm: boolean;
		tint: number;
		onframe: (time: number) => void;
		ondone: () => void;
		onerror: () => void;
	} = $props();

	let canvas: HTMLCanvasElement;
	let texture = $state.raw<PIXI.Texture>();
	const left = $derived(x - rig.left * scale);
	const top = $derived(floor - rig.floor * scale);

	onMount(() => {
		let disposed = false;
		let player: { cleanup(): void } | undefined;
		let elapsed = 0;
		const fail = () => {
			if (disposed) return;
			if (elapsed === 0) onerror();
			else ondone();
		};
		const deadline = setTimeout(fail, 10000);
		void prepareRive('golfer')
			.then(({ api, file }) => {
				if (disposed) return;
				const canvasTexture = native ? undefined : PIXI.Texture.from(canvas, true);
				texture = canvasTexture;
				player = new api.Rive({
					canvas,
					riveFile: file,
					artboard: 'Golfer V5',
					animations: 'HIT_SOFT',
					autoplay: true,
					shouldDisableRiveListeners: true,
					onLoadError: fail,
					onAdvance: ({ data }) => {
						if (disposed || typeof data !== 'number') return;
						elapsed += data * 1000;
						canvasTexture?.source.update();
						if (elapsed >= (rig.duration * 1000) / rig.fps) ondone();
						else onframe(elapsed);
					},
				});
			})
			.catch(fail);
		return () => {
			disposed = true;
			clearTimeout(deadline);
			player?.cleanup();
			texture?.destroy(true);
		};
	});
</script>

<canvas
	bind:this={canvas}
	class:offscreen={!native}
	class:warm
	data-golfer-rive
	width="960"
	height="922"
	style:left={`${left}px`}
	style:top={`${top}px`}
	style:width={`${rig.width * scale}px`}
	style:height={`${rig.height * scale}px`}
	aria-hidden="true"
></canvas>
{#if !native && texture}
	<BaseSprite
		{texture}
		{tint}
		x={left}
		y={top}
		width={rig.width * scale}
		height={rig.height * scale}
		zIndex={PRACTICE_PLANES.props}
	/>
{/if}

<style>
	canvas {
		position: absolute;
		pointer-events: none;
	}
	.offscreen {
		visibility: hidden;
	}
	.warm {
		filter: sepia(0.18) brightness(0.94);
	}
</style>
