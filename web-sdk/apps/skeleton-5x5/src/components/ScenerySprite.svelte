<script lang="ts">
	import { BaseSprite, type PIXI } from 'pixi-svelte';
	import { golfAssetUrl } from '../game/golfAssets';

	type Props = {
		texture: PIXI.Texture;
		asset: string;
		label: string;
		x: number;
		y: number;
		width: number;
		height: number;
		anchor?: number | { x: number; y: number };
		zIndex?: number;
		tint?: number;
		alpha?: number;
		visible?: boolean;
		native: boolean;
		projection?: { x: number; y: number; scale: number };
		cropHeight?: number;
		textureScale?: { x: number; y: number };
		sourceView?: {
			x: number;
			y: number;
			width: number;
			height: number;
			sourceWidth: number;
			sourceHeight: number;
		};
		shadow?: boolean;
		warm?: boolean;
	};
	const {
		texture,
		asset,
		label,
		x,
		y,
		width,
		height,
		anchor = 0,
		zIndex = 0,
		tint = 0xffffff,
		alpha = 1,
		visible = true,
		native,
		projection,
		cropHeight = 1,
		textureScale,
		sourceView,
		shadow = false,
		warm = false,
	}: Props = $props();
	const scale = $derived(projection?.scale ?? 1);
	const left = $derived(
		(projection?.x ?? 0) + (x - width * (typeof anchor === 'number' ? anchor : anchor.x)) * scale,
	);
	const top = $derived(
		(projection?.y ?? 0) + (y - height * (typeof anchor === 'number' ? anchor : anchor.y)) * scale,
	);
	const url = $derived(golfAssetUrl(asset));
</script>

{#if native}
	<div
		class="native-sprite"
		class:shadow
		class:warm
		data-scenery={label}
		hidden={!visible}
		style:left={`${left}px`}
		style:top={`${top}px`}
		style:width={`${width * scale}px`}
		style:height={`${height * scale}px`}
		style:opacity={alpha}
		style:z-index={zIndex}
		style:--sprite-mask={shadow ? `url("${url}")` : undefined}
		style:--sprite-color={shadow ? `#${tint.toString(16).padStart(6, '0')}` : undefined}
	>
		{#if !shadow}
			<img
				src={url}
				alt=""
				draggable="false"
				style:width={sourceView
					? `${(100 * sourceView.sourceWidth) / sourceView.width}%`
					: undefined}
				style:height={`${sourceView ? (100 * sourceView.sourceHeight) / sourceView.height : 100 / cropHeight}%`}
				style:margin-left={sourceView ? `${(-100 * sourceView.x) / sourceView.width}%` : undefined}
				style:top={sourceView ? `${(-100 * sourceView.y) / sourceView.height}%` : undefined}
			/>
		{/if}
	</div>
{:else}
	<BaseSprite
		{texture}
		{label}
		{x}
		{y}
		width={textureScale ? undefined : width}
		height={textureScale ? undefined : height}
		scale={textureScale}
		{anchor}
		{zIndex}
		{tint}
		{alpha}
		{visible}
	/>
{/if}

<style>
	.native-sprite {
		position: absolute;
		overflow: hidden;
	}
	img {
		position: relative;
		display: block;
		width: 100%;
	}
	.shadow {
		background: var(--sprite-color);
		mask: var(--sprite-mask) 0 0 / 100% 100%;
		-webkit-mask: var(--sprite-mask) 0 0 / 100% 100%;
	}
	.warm img {
		filter: sepia(0.18) brightness(0.94);
	}
</style>
