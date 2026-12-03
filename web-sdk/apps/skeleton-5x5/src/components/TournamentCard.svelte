<script lang="ts">
	import { t } from '../i18n/practiceI18n';
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { Tween } from 'svelte/motion';
	import { backOut } from 'svelte/easing';
	import { Container } from 'pixi-svelte';
	import { OnHotkey } from 'components-shared';
	import { stateBet } from 'state-shared';
	import { formatBookReturn, formatRoundPayout, roundDisplay } from '../game/roundDisplay.svelte';
	import { getContext } from '../game/context';
	import { getFrameOnScreen } from '../game/studioVisuals';
	import ScreenSprite from './ScreenSprite.svelte';
	import StudioCard from './StudioCard.svelte';

	type Props = {
		type: 'intro' | 'result';
		amount: number;
		detail?: string;
		oncomplete: () => void;
	};
	const { type, amount, detail, oncomplete }: Props = $props();
	const context = getContext();
	const reduceMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
	const sizes = $derived(context.stateLayoutDerived.canvasSizes());
	const board = $derived(
		getFrameOnScreen(
			context.stateLayoutDerived.mainLayout(),
			context.stateGameDerived.boardLayout(),
		),
	);

	const width = $derived(Math.min(520, sizes.width - 20, sizes.height * 1.3));
	const scale = new Tween(type === 'intro' ? 0.82 : 1);
	let complete = false;

	const finish = () => {
		if (complete) return;
		complete = true;
		oncomplete();
	};

	onMount(() => {
		const isAuto = context.stateXstateDerived.isAutoBetting();
		const duration =
			type === 'intro'
				? stateBet.isTurbo
					? 350
					: isAuto
						? 750
						: 2500
				: stateBet.isTurbo
					? 450
					: isAuto
						? 1000
						: 3000;
		if (type === 'intro')
			void scale.set(1, { duration: reduceMotion.current ? 0 : 190, easing: backOut });
		const timer = setTimeout(finish, duration);
		return () => {
			clearTimeout(timer);
			void scale.set(scale.current, { duration: 0 });
		};
	});
</script>

<ScreenSprite tint={0x14271e} alpha={0.47} zIndex={120} onpress={finish} />
<OnHotkey hotkey="Space" onpress={finish} />
<OnHotkey hotkey="Enter" onpress={finish} />
<OnHotkey hotkey="Escape" onpress={finish} />

<Container
	x={board.centerX}
	y={board.centerY}
	zIndex={121}
	scale={scale.current}
	eventMode="none"
	label={`Free spins ${type}`}
>
	<StudioCard
		{width}
		title={t(type === 'intro' ? 'FREE SPINS' : 'FREE SPINS COMPLETE')}
		value={type === 'intro'
			? `${amount}`
			: roundDisplay.receipt
				? formatRoundPayout(roundDisplay.receipt.payout)
				: formatBookReturn(amount)}
		detail={t(type === 'intro' ? 'WITH PROGRESSIVE MULTIPLIERS' : (detail ?? 'TOTAL ROUND RETURN'))}
		prompt={t('TAP TO CONTINUE')}
	/>
</Container>
