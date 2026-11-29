<script lang="ts">
	import { PIXI } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { getPracticeBackdrop } from '../game/practiceLayout';
	import { PRACTICE_PLANES } from '../game/practicePlanes';
	import { studioTexture } from '../game/studioVisuals';
	import ScenerySprite from './ScenerySprite.svelte';

	const { sunset, native }: { sunset: number; native: boolean } = $props();
	const context = getContext();
	const sizes = $derived(context.stateLayoutDerived.canvasSizes());
	const assets = $derived(context.stateApp.loadedAssets);
	const day = $derived(studioTexture(assets, 'background'));
	const night = $derived(studioTexture(assets, 'background-bonus'));
	const projection = $derived(getPracticeBackdrop(sizes, day));
</script>

{#snippet backdrop(
	texture: PIXI.Texture,
	asset: string,
	alpha: number,
	zIndex: number,
	label: string,
	visible: boolean,
)}
	<ScenerySprite
		{texture}
		{asset}
		{alpha}
		{zIndex}
		{label}
		{visible}
		{native}
		anchor={0.5}
		x={projection.x}
		y={projection.y}
		width={texture.width * projection.scale}
		height={texture.height * projection.scale}
	/>
{/snippet}

<div class="practice-native-scene" aria-hidden="true">
	{@render backdrop(day, 'background', 1, PRACTICE_PLANES.day, 'Day course', sunset < 1)}
	{@render backdrop(
		night,
		'background-bonus',
		sunset,
		PRACTICE_PLANES.sunset,
		'Sunset course',
		sunset > 0,
	)}
</div>
