<script lang="ts">
	import { Graphics } from 'pixi-svelte';
	import { GOLF_FRAME_PANEL } from '../game/golfAssets';
	import opening from '../game/reelOpening.json';
	import { BOARD_SIZES } from '../game/constants';

	const points = $derived(
		opening.flatMap(([x, y]) => {
			const vertical =
				((y / 1254 - GOLF_FRAME_PANEL.center.y) * BOARD_SIZES.height) / GOLF_FRAME_PANEL.height;
			return [
				((x / 1254 - GOLF_FRAME_PANEL.center.x) * BOARD_SIZES.width) / GOLF_FRAME_PANEL.width +
					BOARD_SIZES.width / 2,
				Math.min(BOARD_SIZES.height, vertical + BOARD_SIZES.height / 2),
			];
		}),
	);
</script>

<Graphics
	isMask
	label="Rounded reel aperture"
	draw={(graphics) => {
		graphics.poly(points).fill(0xffffff);
	}}
/>
