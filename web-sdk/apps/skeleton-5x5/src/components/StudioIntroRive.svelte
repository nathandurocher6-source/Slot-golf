<script lang="ts">
	import { onMount } from 'svelte';
	import { prepareRive, releaseRive } from '../game/practiceRive';
	import { t } from '../i18n/practiceI18n';
	import { branding } from '../game/branding';

	const { ondone }: { ondone: () => void } = $props();
	let canvas: HTMLCanvasElement;
	onMount(() => {
		let disposed = false;
		let player: { cleanup(): void } | undefined;
		let elapsed = 0;
		const deadline = setTimeout(ondone, 12000);
		void prepareRive('studio')
			.then(({ api, file }) => {
				if (disposed) return;
				// Play the signed file directly, including the branding required by this export.
				player = new api.Rive({
					canvas,
					riveFile: file,
					artboard: 'Studio Intro',
					stateMachine: 'Play Studio Intro',
					autoplay: true,
					shouldDisableRiveListeners: true,
					onLoadError: ondone,
					onAdvance: ({ data }) => {
						if (typeof data !== 'number') return;
						elapsed += data;
						if (elapsed >= 3.5) ondone();
					},
				});
			})
			.catch(() => ondone());
		return () => {
			disposed = true;
			clearTimeout(deadline);
			player?.cleanup();
			releaseRive('studio');
		};
	});
</script>

<div class="studio-rive" role="status" aria-label={t('Loading {name}', { name: branding.title })}>
	<canvas bind:this={canvas} width="1440" height="810" aria-hidden="true"></canvas>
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
	}
</style>
