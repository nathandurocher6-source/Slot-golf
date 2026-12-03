<script lang="ts">
	import { onMount } from 'svelte';
	import { branding } from '../game/branding';
	import { drawStudioIntro, introDuration, loadIntroLayers } from '../game/studioIntroMotion';
	import { t } from '../i18n/practiceI18n';

	const { ondone }: { ondone: () => void } = $props();
	let canvas: HTMLCanvasElement;
	let painted = $state(false);

	onMount(() => {
		const ctx = canvas.getContext('2d', { alpha: false });
		if (!ctx) {
			ondone();
			return;
		}
		let disposed = false;
		let request: number;
		const deadline = setTimeout(ondone, 6000);
		void loadIntroLayers()
			.then((layers) => {
				if (disposed) return;
				clearTimeout(deadline);
				let start: number | undefined;
				function draw(now: number) {
					if (disposed || !ctx) return;
					start ??= now;
					const elapsed = now - start;
					drawStudioIntro(ctx, layers, elapsed);
					if (elapsed === 0) painted = true;
					if (elapsed >= introDuration) ondone();
					else request = requestAnimationFrame(draw);
				}
				request = requestAnimationFrame(draw);
			})
			.catch(() => {
				if (!disposed) ondone();
			});
		return () => {
			disposed = true;
			clearTimeout(deadline);
			cancelAnimationFrame(request);
		};
	});
</script>

<div class="studio-rive" role="status" aria-label={t('Loading {name}', { name: branding.title })}>
	<canvas bind:this={canvas} class:painted width="1440" height="810" aria-hidden="true"></canvas>
</div>

<style>
	.studio-rive {
		position: fixed;
		inset: 0;
		z-index: 54;
		display: grid;
		place-items: center;
		background: #101413;
	}
	canvas {
		width: min(100vw, 177.78dvh);
		height: auto;
		visibility: hidden;
	}
	canvas.painted {
		visibility: visible;
	}
</style>
