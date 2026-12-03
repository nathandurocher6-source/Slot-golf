<script lang="ts">
	import { t } from '../i18n/practiceI18n';
	import { onMount } from 'svelte';
	import { OnHotkey } from 'components-shared';
	import { BaseSprite, Container, PIXI } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { studioTexture, warmStudioFont } from '../game/studioVisuals';
	import { prepareSymbolTextures, warmMultiplierLabels } from '../game/symbolTextureCache';
	import ScreenSprite from './ScreenSprite.svelte';
	import StudioText from './StudioText.svelte';
	import { getPracticeLayout } from '../game/practiceLayout';
	import { loadPracticeDecor, practiceDecorReady } from '../game/practiceDecor';
	import { loadGolferHit } from '../game/golferHit';

	const {
		onloaded,
		onprogress,
		onerror,
		nativeScenery,
		allowEnter = true,
		autoEnter = false,
	}: {
		onloaded: () => void;
		onprogress: (value: number) => void;
		onerror: () => void;
		nativeScenery: boolean;
		allowEnter?: boolean;
		autoEnter?: boolean;
	} = $props();
	const nativeAssets = new Set([
		'background',
		'background-bonus',
		'practice-platform',
		'practice-contact-shadow',
		'practice-platform-shadow',
		'practice-platform-light',
		'golfer-address',
		'ball-dispenser',
		'tee-socket',
		'retractable-tee',
	]);
	const context = getContext();
	const sizes = $derived(context.stateLayoutDerived.canvasSizes());
	const assets = $derived(context.stateApp.loadedAssets);
	const width = $derived(Math.min(520, sizes.width * 0.78, sizes.height * 0.86));
	const logo = $derived(studioTexture(assets, 'logo'));
	let ready = $state(false);
	let transitioning = $state(false);
	const enter = async () => {
		if (!ready || !allowEnter || transitioning) return;
		transitioning = true;
		await context.eventEmitter.broadcastAsync({ type: 'transition' });
		onloaded();
	};

	onMount(() => {
		let active = true;
		const progress = (value: number) => {
			if (active) onprogress(value);
		};
		async function prepare() {
			// Preload failures are handled by AssetsLoader, so also verify the
			// required textures before offering access to the game.
			const missing = Object.keys(context.stateApp.assets ?? {}).some((key) => !assets[key]);
			if (missing) throw new Error('Required game assets did not load');
			const desktop = getPracticeLayout(sizes).showDecor;

			prepareSymbolTextures(assets);
			const labels = warmMultiplierLabels();
			warmStudioFont();
			progress(0.25);
			if (desktop) {
				await loadPracticeDecor(context.stateApp);
				if (!practiceDecorReady(context.stateApp.loadedAssets))
					throw new Error('Practice art did not load');
			}
			progress(0.5);
			const textures = Object.entries(context.stateApp.loadedAssets)
				.filter(([key]) => !nativeScenery || !nativeAssets.has(key))
				.map(([, asset]) => asset)
				.filter((asset): asset is PIXI.Texture => asset instanceof PIXI.Texture);
			await context.stateApp.pixiApplication?.renderer.prepare?.upload([...textures, ...labels]);
			progress(0.8);
			if (desktop) {
				const hitTextures = await loadGolferHit();
				if (!nativeScenery)
					await context.stateApp.pixiApplication?.renderer.prepare?.upload(hitTextures);
			}
			if (!active) return;
			ready = true;
			progress(1);
		}
		void prepare().catch(() => {
			if (active) onerror();
		});
		return () => {
			active = false;
		};
	});

	$effect(() => {
		if (autoEnter && ready && allowEnter) void enter();
	});
</script>

<ScreenSprite
	tint={0x142419}
	alpha={0.44}
	zIndex={100}
	onpress={ready && allowEnter && !transitioning ? enter : undefined}
/>
<Container x={sizes.width * 0.5} y={sizes.height * 0.47} zIndex={101} eventMode="none">
	<BaseSprite texture={logo} anchor={0.5} {width} height={(width * logo.height) / logo.width} />
	<StudioText
		y={width * 0.35}
		text={ready && !autoEnter ? t('TAP TO PLAY') : t('LOADING')}
		tint={0xffe994}
		size={Math.min(18, width * 0.056)}
	/>
</Container>
<OnHotkey hotkey="Space" disabled={!ready || !allowEnter || transitioning} onpress={enter} />
<OnHotkey hotkey="Enter" disabled={!ready || !allowEnter || transitioning} onpress={enter} />
