<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Container, PIXI } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { PRACTICE_ART } from '../game/practiceLayout';
	import type { PracticeLighting } from '../game/practiceLighting';
	import { PRACTICE_PLANES } from '../game/practicePlanes';
	import { flightPose, SHOT, smooth, teeExtension } from '../game/practiceShot';
	import { studioTexture } from '../game/studioVisuals';
	import GolferBreathing from './GolferBreathing.svelte';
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
	};
	const { x, floor, maxWidth, maxHeight, lighting, native, warm, shot }: Props = $props();
	const { stateApp } = getContext();
	const assets = stateApp.loadedAssets;
	const golfer = studioTexture(assets, 'golfer-address');
	const ball = studioTexture(assets, 'golf-ball');
	const socket = studioTexture(assets, 'tee-socket');
	const tee = studioTexture(assets, 'retractable-tee');
	const shadow = studioTexture(assets, 'practice-contact-shadow');

	// The socket hides the lower shaft. The cropped view shares the original GPU texture.
	const exposedTee = new PIXI.Texture({
		source: tee.source,
		frame: new PIXI.Rectangle(
			tee.frame.x,
			tee.frame.y,
			tee.frame.width,
			tee.frame.height * PRACTICE_ART.tee.exposed,
		),
	});
	onDestroy(() => exposedTee.destroy(false));

	// Station coordinates use the golfer texture's native pixels, with the sole on y=0.
	const height = golfer.height;
	const golferTop = -height * PRACTICE_ART.golfer.shoes;
	const driverFace = {
		x: golfer.width * PRACTICE_ART.golfer.driverFaceX,
		y: golferTop + height * PRACTICE_ART.golfer.driverFaceY,
	};
	const ballWidth = height * 0.059;
	const ballHeight = (ballWidth * ball.height) / ball.width;
	const socketWidth = ballWidth * 1.79;
	const socketHeight = (socketWidth * socket.height) / socket.width;
	const teeWidth = ballWidth * 0.74;
	const teeHeight = (teeWidth * exposedTee.height) / exposedTee.width;
	const socketCenter = { x: driverFace.x + ballWidth * 0.59, y: driverFace.y + height * 0.052 };
	const ballContact = {
		x: socketCenter.x,
		y: socketCenter.y - teeHeight + ((teeWidth * tee.height) / tee.width) * PRACTICE_ART.tee.seat,
	};
	const stationWidth = socketCenter.x + socketWidth * (1 - PRACTICE_ART.socket.holeX);
	const scale = $derived(Math.max(0, Math.min(maxWidth / stationWidth, maxHeight / height)));
	const projection = $derived(native ? { x, y: floor, scale } : undefined);
	let time = $state(-1);
	const afterImpact = $derived(time - SHOT.impact);
	const extension = $derived(teeExtension(afterImpact));
	const reloadBall = $derived(afterImpact < 0 || afterImpact >= SHOT.teeDown + 85);
	const inFlight = $derived(afterImpact >= 0 && afterImpact < SHOT.flight);
	const flying = $derived(
		inFlight
			? flightPose(
					afterImpact / SHOT.flight,
					socketCenter.x,
					ballContact.y - ballHeight / 2,
					socketCenter.x - Math.min(height * 0.28, socketCenter.x * 0.52),
					golferTop + height * 0.52,
					height,
				)
			: undefined,
	);
	const crop = $derived(Math.max(0.001, extension));
	$effect(() => {
		exposedTee.frame.height = tee.frame.height * PRACTICE_ART.tee.exposed * crop;
		exposedTee.updateUvs();
	});
</script>

<Container {x} y={floor} {scale} zIndex={PRACTICE_PLANES.props} label="GolferStation">
	{@render shoeShadow(0.45, 0.953, 0.31, 'Rear shoe contact shadow')}
	{@render shoeShadow(0.141, 0.99, 0.32, 'Front shoe contact shadow')}
	<GolferBreathing
		{shot}
		contactX={socketCenter.x - ballWidth / 2 - driverFace.x}
		contactY={ballContact.y - ballHeight / 2 - driverFace.y}
		onShotFrame={(value) => (time = value)}
		{native}
		{warm}
		{x}
		y={floor}
		{scale}
		texture={golfer}
		top={golferTop}
		tint={lighting.scenery}
	/>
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
		x={ballContact.x}
		y={ballContact.y + teeHeight * (1 - extension)}
		visible={reloadBall && extension > 0.02}
		alpha={afterImpact < 0 ? 1 : smooth((afterImpact - SHOT.teeDown - 85) / 190)}
		width={ballWidth}
		height={ballHeight}
	/>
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
