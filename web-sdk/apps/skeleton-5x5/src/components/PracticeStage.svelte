<script lang="ts">
	import { untrack } from 'svelte';
	import { PIXI } from 'pixi-svelte';
	import { stateUrlDerived } from 'state-shared';
	import { roundDisplay } from '../game/roundDisplay.svelte';
	import { getContext } from '../game/context';
	import { getDispenserPlacement, getPracticeLayout } from '../game/practiceLayout';
	import type { PracticeLighting } from '../game/practiceLighting';
	import { PRACTICE_PLANES } from '../game/practicePlanes';
	import { DISPENSER_ART } from '../game/dispenserArt';
	import { showIntactDispenser } from '../game/shatteredPractice';
	import { studioTexture } from '../game/studioVisuals';
	import GolferStation from './GolferStation.svelte';
	import ScenerySprite from './ScenerySprite.svelte';
	import { loadPracticeDecor, practiceDecorReady } from '../game/practiceDecor';

	const {
		lighting,
		native,
		warm,
		entryTime,
		entryStartedAt,
	}: {
		lighting: PracticeLighting;
		native: boolean;
		warm: boolean;
		entryTime: number;
		entryStartedAt: number;
	} = $props();
	const context = getContext();
	const layout = $derived(getPracticeLayout(context.stateLayoutDerived.canvasSizes()));
	const assets = $derived(context.stateApp.loadedAssets);
	const platform = $derived(studioTexture(assets, 'practice-platform'));
	$effect(() => {
		if (layout.showDecor) void loadPracticeDecor(context.stateApp);
	});
	const shadow = $derived(studioTexture(assets, 'practice-contact-shadow'));
	const platformShadow = $derived(studioTexture(assets, 'practice-platform-shadow'));
	const platformLight = $derived(studioTexture(assets, 'practice-platform-light'));
	let dispenser = $state.raw<PIXI.Texture>();
	$effect(() => {
		if (!layout.showDecor || !assets['ball-dispenser'] || native) return;
		const { x, y, width, height } = DISPENSER_ART;
		const texture = new PIXI.Texture({
			source: studioTexture(assets, 'ball-dispenser').source,
			frame: new PIXI.Rectangle(x, y, width, height),
		});
		dispenser = texture;
		return () => texture.destroy(false);
	});
	const dispenserPlacement = $derived(getDispenserPlacement(layout));
	const dispenserWidth = $derived(dispenserPlacement.width);
	let shot = $state(0);
	let seen: typeof roundDisplay.receipt;
	let entryReceipt: typeof roundDisplay.receipt;
	$effect(() => {
		if (entryStartedAt >= 0) entryReceipt = untrack(() => roundDisplay.receipt);
	});
	$effect(() => {
		const receipt = roundDisplay.receipt;
		if (!roundDisplay.settled || !receipt || receipt === seen) return;
		seen = receipt;
		if (receipt !== entryReceipt && !stateUrlDerived.replay() && receipt.outcome === 'above')
			shot = untrack(() => shot + 1);
	});
</script>

<div class="practice-native-scene" aria-hidden="true">
	{#if layout.showDecor && practiceDecorReady(assets)}
		<ScenerySprite
			{native}
			texture={platformShadow}
			asset="practice-platform-shadow"
			shadow
			label="Platform contact shadow"
			anchor={{ x: 0.5, y: 12 / 74 }}
			x={layout.frameX}
			y={layout.floor - layout.platformHeight * layout.platformFloor}
			width={layout.platformWidth * (672 / 640)}
			height={layout.platformHeight * (74 / 50)}
			tint={lighting.terrace}
			alpha={0.8 * lighting.shadowStrength}
			zIndex={PRACTICE_PLANES.deckShadow}
		/>
		<ScenerySprite
			{native}
			texture={platform}
			asset="practice-platform"
			{warm}
			label="Practice platform"
			anchor={{ x: 0.5, y: layout.platformFloor }}
			x={layout.frameX}
			y={layout.floor}
			width={layout.platformWidth}
			height={layout.platformHeight}
			tint={lighting.platform}
			zIndex={PRACTICE_PLANES.deck}
		/>
		<ScenerySprite
			{native}
			texture={platformLight}
			asset="practice-platform-light"
			{warm}
			label="Platform surface lighting"
			anchor={{ x: 0.5, y: layout.platformFloor }}
			x={layout.frameX}
			y={layout.floor}
			width={layout.platformWidth}
			height={layout.platformHeight}
			tint={lighting.platform}
			zIndex={PRACTICE_PLANES.deckLight}
		/>
		<ScenerySprite
			{native}
			texture={shadow}
			asset="practice-contact-shadow"
			shadow
			label="Reel frame contact shadow"
			anchor={0.5}
			x={layout.frameX + layout.frameWidth * 0.012}
			y={layout.frameFoot + layout.frameWidth * 0.006}
			width={layout.frameWidth * 1.06}
			height={layout.frameWidth * 0.054}
			tint={layout.portrait ? lighting.terrace : lighting.contact}
			alpha={0.86 * lighting.shadowStrength}
			zIndex={PRACTICE_PLANES.contacts}
		/>
		<ScenerySprite
			{native}
			texture={shadow}
			asset="practice-contact-shadow"
			shadow
			label="Dispenser contact shadow"
			anchor={0.5}
			x={layout.dispenser.right - dispenserWidth * 0.475}
			y={layout.floor + dispenserWidth * 0.007}
			width={dispenserWidth * 1.22}
			height={dispenserWidth * 0.13}
			tint={lighting.contact}
			alpha={0.94 * lighting.shadowStrength}
			zIndex={PRACTICE_PLANES.contacts}
		/>
		<ScenerySprite
			{native}
			texture={dispenser ?? studioTexture(assets, 'ball-dispenser')}
			sourceView={DISPENSER_ART}
			visible={showIntactDispenser(entryTime)}
			asset="ball-dispenser"
			{warm}
			label="Practice ball dispenser"
			anchor={0}
			x={dispenserPlacement.left}
			y={dispenserPlacement.top}
			width={dispenserWidth}
			height={dispenserPlacement.height}
			tint={lighting.scenery}
			zIndex={PRACTICE_PLANES.props}
		/>
		<GolferStation
			{entryStartedAt}
			{shot}
			x={layout.golfer.left}
			floor={layout.floor - layout.platformHeight * 0.18}
			maxWidth={layout.golfer.right - layout.golfer.left}
			maxHeight={layout.golfer.maxHeight}
			{lighting}
			{native}
			{warm}
		/>
	{:else if !layout.showDecor}
		<ScenerySprite
			{native}
			texture={shadow}
			asset="practice-contact-shadow"
			shadow
			label="Reel frame contact shadow"
			anchor={0.5}
			x={layout.frameX}
			y={layout.frameFoot + 1}
			width={layout.frameWidth * 1.02}
			height={layout.frameWidth * 0.052}
			tint={lighting.terrace}
			alpha={0.72 * lighting.shadowStrength}
			zIndex={PRACTICE_PLANES.contacts}
		/>
	{/if}
</div>
