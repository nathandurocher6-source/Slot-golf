import { PIXI, type LoadedAssets } from 'pixi-svelte';
import { golfAssetUrl } from './golfAssets';
import type { stateApp } from './stateApp';

const sceneAssets = [
	'practice-platform',
	'practice-platform-shadow',
	'practice-platform-light',
	'golfer-address',
	'ball-dispenser',
	'dispenser-cracked',
	'dispenser-broken',
	'dispenser-lid',
	'tee-socket',
	'retractable-tee',
];

export const practiceDecorReady = (assets: LoadedAssets) => sceneAssets.every((key) => assets[key]);

let loading: Promise<void> | undefined;

export function loadPracticeDecor(app: typeof stateApp) {
	if (practiceDecorReady(app.loadedAssets)) return;
	return (loading ??= Promise.all(
		sceneAssets.map(
			async (name) => [name, await PIXI.Assets.load<PIXI.Texture>(golfAssetUrl(name))] as const,
		),
	)
		.then((entries) => {
			app.loadedAssets = { ...app.loadedAssets, ...Object.fromEntries(entries) };
		})
		.catch((error) => console.error('Practice decor could not load', error))
		.finally(() => {
			loading = undefined;
		}));
}
