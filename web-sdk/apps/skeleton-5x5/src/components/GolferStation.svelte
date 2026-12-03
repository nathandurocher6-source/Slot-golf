<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { Container, PIXI } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { getStationGeometry } from '../game/golferStation';
	import { PRACTICE_ART } from '../game/practiceLayout';
	import type { PracticeLighting } from '../game/practiceLighting';
	import { PRACTICE_PLANES } from '../game/practicePlanes';
	import { flightPose, SHOT, TEE_REFILL, smooth, teeExtension } from '../game/practiceShot';
	import { studioTexture } from '../game/studioVisuals';
	import GolferBreathing from './GolferBreathing.svelte';
	import { createGolferHit, loadGolferHit, type GolferHit } from '../game/golferHit';
	import { HIT_CONTACT_MS, HIT_END_MS } from '../game/hitSoftTiming';
	import ScenerySprite from './ScenerySprite.svelte';

	type Props = {
		x: number;
		floor: number;
		maxWidth: number;
		maxHeight: number;
		lighting: PracticeLighting;
		native: boolean;
		warm: boolean;
		shot: number;
		entryStartedAt: number;
	};
	const { x, floor, maxWidth, maxHeight, lighting, native, warm, shot, entryStartedAt }: Props =
		$props();
	const { stateApp, eventEmitter } = getContext();
	const assets = stateApp.loadedAssets;
	const golfer = studioTexture(assets, 'golfer-address');
	const ball = studioTexture(assets, 'golf-ball');
	const socket = studioTexture(assets, 'tee-socket');
	const tee = studioTexture(assets, 'retractable-tee');
	const shadow = studioTexture(assets, 'practice-contact-shadow');

	// The socket hides the lower shaft. The cropped view shares the original GPU texture.
	const exposedTee = new PIXI.Texture({
		dynamic: true,
		source: tee.source,
		frame: new PIXI.Rectangle(
			tee.frame.x,
			tee.frame.y,
			tee.frame.width,
			tee.frame.height * PRACTICE_ART.tee.exposed,
		),
	});
	onDestroy(() => exposedTee.destroy(false));

	// Local coordinates share the shoe line at y=0 and one shaft axis.
	const station = getStationGeometry(golfer, ball, socket, tee);
	const {
		height,
		top: golferTop,
		socketCenter,
		socketWidth,
		socketHeight,
		teeWidth,
		teeHeight,
		ballWidth,
		ballHeight,
		ballSeat,
		ballCenter,
	} = station;
	const scale = $derived(station.scale(maxWidth, maxHeight));
	const projection = $derived(native ? { x, y: floor, scale } : undefined);
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	let hit = $state.raw<GolferHit>();
	let hitTime = $state(-1);
	let entry = $state(false);
	let startedAt = -1;
	let lastShot = untrack(() => shot);
	let lastEntry = -1;

	function stop() {
		startedAt = -1;
		hitTime = -1;
	}

	function start(timestamp: number, towardDispenser: boolean) {
		if (!hit || reduced.current || document.hidden) return;
		entry = towardDispenser;
		startedAt = timestamp;
		hitTime = Math.max(0, performance.now() - timestamp);
	}

	eventEmitter.subscribeOnMount({ bet: stop });
	onMount(() => {
		let disposed = false;
		void loadGolferHit()
			.then((textures) => {
				if (!disposed) hit = createGolferHit(textures);
			})
			.catch((error) => console.error('Could not load the approved golfer artwork', error));
		const ticker = stateApp.pixiApplication?.ticker;
		const draw = () => {
			if (startedAt < 0) return;
			const elapsed = performance.now() - startedAt;
			if (elapsed > HIT_END_MS) stop();
			else hitTime = elapsed;
		};
		const checkVisibility = () => {
			if (document.hidden) stop();
		};
		ticker?.add(draw, undefined, PIXI.UPDATE_PRIORITY.HIGH + 1);
		document.addEventListener('visibilitychange', checkVisibility);
		return () => {
			disposed = true;
			ticker?.remove(draw);
			document.removeEventListener('visibilitychange', checkVisibility);
			hit?.destroy();
		};
	});

	$effect(() => {
		if (shot === lastShot) return;
		lastShot = shot;
		untrack(() => {
			if (entryStartedAt < 0) start(performance.now(), false);
		});
	});
	$effect(() => {
		if (entryStartedAt < 0 || lastEntry === entryStartedAt) return;
		lastEntry = entryStartedAt;
		untrack(() => start(entryStartedAt, true));
	});
	$effect(() => {
		if (reduced.current) stop();
	});

	const afterImpact = $derived(hitTime < 0 ? -1 : hitTime - HIT_CONTACT_MS);
	const extension = $derived(teeExtension(afterImpact));
	const reloadBall = $derived(afterImpact < 0 || afterImpact >= TEE_REFILL);
	const inFlight = $derived(!entry && afterImpact >= 0 && afterImpact < SHOT.flight);
	const flying = $derived(
		inFlight
			? flightPose(
					afterImpact / SHOT.flight,
					socketCenter.x,
					ballCenter,
					socketCenter.x - Math.min(height * 0.28, socketCenter.x * 0.52),
					golferTop + height * 0.52,
					height,
				)
			: undefined,
	);
	const teePixelScale = {
		x: teeWidth / tee.frame.width,
		y: teeHeight / (tee.frame.height * PRACTICE_ART.tee.exposed),
	};
	const crop = $derived(Math.max(0.001, extension));
	$effect(() => {
		exposedTee.frame.height = tee.frame.height * PRACTICE_ART.tee.exposed * crop;
		exposedTee.update();
	});
</script>

<Container {x} y={floor} {scale} zIndex={PRACTICE_PLANES.props} label="GolferStation">
	{@render shoeShadow(0.45, 0.953, 0.31, 'Rear shoe contact shadow')}
	{@render shoeShadow(0.141, 0.99, 0.32, 'Front shoe contact shadow')}

	<ScenerySprite
		{native}
		{projection}
		texture={socket}
		asset="tee-socket"
		{warm}
		label="Tee socket"
		tint={lighting.scenery}
		anchor={{ x: PRACTICE_ART.socket.holeX, y: PRACTICE_ART.socket.holeY }}
		x={socketCenter.x}
		y={socketCenter.y}
		width={socketWidth}
		height={socketHeight}
	/>
	<ScenerySprite
		{native}
		{projection}
		texture={exposedTee}
		textureScale={teePixelScale}
		asset="retractable-tee"
		{warm}
		cropHeight={PRACTICE_ART.tee.exposed * crop}
		visible={extension > 0.001}
		label="Retractable tee"
		tint={lighting.scenery}
		anchor={{ x: PRACTICE_ART.tee.shaftX, y: 1 }}
		x={socketCenter.x}
		y={socketCenter.y}
		width={teeWidth}
		height={teeHeight * crop}
	/>
	<ScenerySprite
		{native}
		{projection}
		texture={ball}
		asset="golf-ball"
		{warm}
		label="Ball on tee"
		tint={lighting.scenery}
		anchor={{ x: 0.5, y: 1 }}
		x={socketCenter.x}
		y={ballSeat + teeHeight * (1 - extension)}
		visible={reloadBall && extension > 0.02}
		alpha={afterImpact < 0 ? 1 : smooth((afterImpact - TEE_REFILL) / 190)}
		width={ballWidth}
		height={ballHeight}
	/>
	<GolferBreathing {hit} {hitTime} {native} {warm} {x} y={floor} {scale} tint={lighting.scenery} />
</Container>

{#if flying}
	<ScenerySprite
		native={false}
		texture={ball}
		asset="golf-ball"
		label="Practice ball in flight"
		anchor={0.5}
		x={x + flying.x * scale}
		y={floor + flying.y * scale}
		width={ballWidth * flying.scale * scale}
		height={ballHeight * flying.scale * scale}
		tint={lighting.scenery}
		alpha={flying.alpha}
		zIndex={PRACTICE_PLANES.range}
	/>
{/if}

{#snippet shoeShadow(x: number, y: number, width: number, label: string)}
	<ScenerySprite
		{native}
		{projection}
		texture={shadow}
		asset="practice-contact-shadow"
		shadow
		{label}
		anchor={0.5}
		x={golfer.width * x}
		y={golferTop + height * y}
		width={golfer.width * width}
		height={height * 0.04}
		tint={lighting.contact}
		alpha={0.91 * lighting.shadowStrength}
	/>
{/snippet}
