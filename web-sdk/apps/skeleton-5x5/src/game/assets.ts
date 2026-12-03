import type { Asset, Assets } from 'pixi-svelte';
import { GOLF_SYMBOL_ART, golfAssetUrl } from './golfAssets';

const golfTextures = [
	'background',
	'background-bonus',
	'board-frame',
	'reel-rim',
	'logo',
	'practice-contact-shadow',
	'practice-reel-recess',
	'practice-ambient-birds',
	'dispenser-glass',
	'golf-ball-close',
	'win',
	'big-win',
	'mega-win',
	...Object.values(GOLF_SYMBOL_ART),
];

export default {
	...Object.fromEntries(
		golfTextures.map((name) => [
			name,
			{ type: 'sprite', src: golfAssetUrl(name), preload: true } satisfies Asset,
		]),
	),
	sound: {
		type: 'audio',
		src: './assets/audio/sounds.json',
		preload: true,
	},
} satisfies Assets;
