<script lang="ts">
	import { tick } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import {
		stateBet,
		stateBetDerived,
		stateConfig,
		stateModal,
		stateSound,
		stateUrlDerived,
	} from 'state-shared';
	import { OnHotkey } from 'components-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';
	import { getContext } from '../game/context';
	import { showIntactDispenser } from '../game/shatteredPractice';
	import { DISPENSER_HIT_AREA } from '../game/dispenserArt';
	import { getDispenserPlacement, getPracticeLayout } from '../game/practiceLayout';
	import { t } from '../i18n/practiceI18n';
	import { branding } from '../game/branding';
	import { golfAssetUrl } from '../game/golfAssets';
	import HudIcon from './HudIcon.svelte';
	import SpinDirection from './SpinDirection.svelte';
	import SpinBall from './SpinBall.svelte';
	import { bookDisplayUnits, formatRoundPayout, roundDisplay } from '../game/roundDisplay.svelte';

	const context = getContext();
	const layout = $derived(getPracticeLayout(context.stateLayoutDerived.canvasSizes()));
	const lift = $derived(layout.hudLift);
	const dispenser = $derived(getDispenserPlacement(layout));
	const social = $derived(stateUrlDerived.social());

	const {
		championship,
		presentation,
		entryTime,
	}: { championship: boolean; presentation: boolean; entryTime: number } = $props();
	let stopDisabled = $state(false);
	let menuOpen = $state(false);
	let menuButton: HTMLButtonElement;
	let menuPanel = $state<HTMLDivElement>();
	const bonusDisabled = $derived(
		!isIdle || presentation || !!stateModal.modal || stateConfig.rgsBlocked,
	);

	async function toggleMenu() {
		menuOpen = !menuOpen;
		if (menuOpen) {
			await tick();
			menuPanel?.querySelector('button')?.focus();
		}
	}

	function closeMenu(restoreFocus = false) {
		menuOpen = false;
		if (restoreFocus) menuButton?.focus();
	}

	$effect(() => {
		if (menuOpen && (presentation || !!stateModal.modal)) closeMenu();
	});

	const isIdle = $derived(context.stateXstateDerived.isIdle());
	const reelsMoving = $derived(
		context.stateGame.board.some((reel) => reel.reelState.motion !== 'stopped') ||
			context.stateGame.tumbleBoardAdding.some((reel) =>
				reel.some((symbol) => symbol.symbolY.current !== symbol.symbolY.target),
			) ||
			context.stateGame.tumbleBoardBase.some((reel) =>
				reel.some((symbol) => symbol.symbolY.current !== symbol.symbolY.target),
			),
	);
	const canAffordBet = $derived(stateBetDerived.isBetCostAvailable(spinMode));
	const hasAutoSpin = $derived(stateBetDerived.hasAutoBetCounter());
	const isTurbo = $derived(stateBet.isTurbo);
	const soundOn = $derived(stateSound.volumeValueMaster > 0);
	let lastSoundVolume = 50;

	const activeMode = $derived(stateBetDerived.activeBetMode());
	const spinMode = $derived(activeMode?.type === 'buy' ? 'base' : stateBet.activeBetModeKey);

	const betCostMultiplier = $derived(
		activeMode?.type === 'buy' ? 1 : (activeMode?.costMultiplier ?? 1),
	);
	const effectiveBetAmount = $derived(stateBet.betAmount * betCostMultiplier);

	const receipt = $derived(roundDisplay.settled ? roundDisplay.receipt : undefined);
	const targetWinAmount = $derived(
		receipt?.payout ?? bookDisplayUnits(stateBet.winBookEventAmount),
	);

	const winTween = new Tween(0);

	$effect(() => {
		const target = Number(targetWinAmount) || 0;
		if (target === 0 || receipt) {
			winTween.set(target, { duration: 0 });
		} else {
			winTween.set(target, { duration: isTurbo ? 220 : 450, easing: cubicOut });
		}
	});

	const safeWinAnimated = $derived(Number(winTween.current) || 0);
	const winDisplay = $derived(formatRoundPayout(Math.round(safeWinAnimated)));
	const hasWin = $derived(receipt?.outcome === 'above');

	const safeBalance = $derived(Number(stateBet.balanceAmount) || 0);
	const balanceDisplay = $derived(numberToCurrencyString(safeBalance));

	const safeEffectiveBet = $derived(Number(effectiveBetAmount) || 0);
	const betDisplay = $derived(numberToCurrencyString(safeEffectiveBet));

	const availableLevels = $derived(
		stateConfig.betAmountOptions.filter((value) => stateBetDerived.isAllowedBet(value, spinMode)),
	);
	const nextBet = $derived(availableLevels.find((value) => value > stateBet.betAmount));
	const previousBet = $derived(availableLevels.findLast((value) => value < stateBet.betAmount));

	const canIncrease = $derived(isIdle && nextBet !== undefined);
	const canDecrease = $derived(isIdle && previousBet !== undefined);

	const spinOrStop = () => {
		if (presentation || stateModal.modal || menuOpen) return;
		context.eventEmitter.broadcast({ type: 'soundPressBet' });

		if (isIdle) {
			if (!canAffordBet) return;
			if (activeMode?.type === 'buy') {
				stateBet.activeBetModeKey = 'base';
			}
			context.eventEmitter.broadcast({ type: 'bet' });
		} else {
			if (!stopDisabled && !stateConfig.jurisdiction?.disabledSlamstop) {
				if (hasAutoSpin) stateBet.autoSpinsCounter = 0;
				context.eventEmitter.broadcast({ type: 'stopButtonClick' });
			}
		}
	};

	const toggleTurbo = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBetDerived.updateIsTurbo(!stateBet.isTurbo, { persistent: true });
	};

	const toggleAutoSpin = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		if (hasAutoSpin) {
			stateBet.autoSpinsCounter = 0;
		} else {
			stateModal.modal = { name: 'autoSpin' };
		}
	};

	const increaseBet = () => {
		if (!canIncrease || nextBet === undefined) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBetDerived.setBetAmount(nextBet);
	};

	const decreaseBet = () => {
		if (!canDecrease || previousBet === undefined) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBetDerived.setBetAmount(previousBet);
	};

	const openPayTable = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'payTable' };
	};

	const openBuyBonus = () => {
		if (
			!isIdle ||
			championship ||
			presentation ||
			stateConfig.jurisdiction?.disabledBuyFeature ||
			stateConfig.rgsBlocked ||
			stateModal.modal
		)
			return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'buyBonus' };
	};

	const openSettings = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'settings' };
	};

	const toggleSound = () => {
		if (soundOn) {
			lastSoundVolume = stateSound.volumeValueMaster;
			stateSound.volumeValueMaster = 0;
		} else {
			stateSound.volumeValueMaster = lastSoundVolume;
			context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		}
	};

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => (stopDisabled = true),
		stopButtonEnable: () => (stopDisabled = false),
	});
</script>

<svelte:window
	onkeydown={(event) => {
		if (menuOpen && event.key === 'Escape') {
			event.preventDefault();
			closeMenu(true);
		}
	}}
/>

<OnHotkey
	hotkey="Space"
	disabled={menuOpen ||
		presentation ||
		!!stateModal.modal ||
		stateConfig.jurisdiction?.disabledSpacebar ||
		(isIdle && !canAffordBet)}
	onpress={spinOrStop}
/>

<header class="studio-top-bar">
	<img src={branding.logo} class="golf-logo" alt={branding.title} draggable="false" />
	{#if !layout.showDecor && !championship && !stateConfig.jurisdiction?.disabledBuyFeature}
		<button
			class="bonus-shortcut"
			disabled={bonusDisabled}
			onclick={openBuyBonus}
			aria-haspopup="dialog"
		>
			{t('BONUS')}
		</button>
	{/if}
</header>

{#if layout.showDecor && showIntactDispenser(entryTime)}
	<div
		class="dispenser-hit"
		style:left={dispenser.left + 'px'}
		style:top={dispenser.top + 'px'}
		style:width={dispenser.width + 'px'}
		style:height={dispenser.height + 'px'}
	>
		<img class="dispenser-halo" src={golfAssetUrl('dispenser-halo')} alt="" draggable="false" />
		{#if entryTime < 0 && !championship && !stateConfig.jurisdiction?.disabledBuyFeature}
			<button
				class="dispenser-bonus"
				disabled={bonusDisabled}
				aria-label={t('BONUS')}
				aria-haspopup="dialog"
				style:clip-path={'polygon(' + DISPENSER_HIT_AREA + ')'}
				onclick={openBuyBonus}
			></button>
		{/if}
	</div>
{/if}

<div
	class="studio-hud-bar"
	inert={presentation || !!stateModal.modal}
	style:--practice-hud-lift={lift + 'px'}
>
	{#if isIdle && !canAffordBet}
		<p class="wager-notice" role="status" id="play-unavailable">
			{stateConfig.rgsBlocked
				? t('Reload to check your round.')
				: !stateBetDerived.isAllowedBet(stateBet.betAmount, spinMode)
					? t('Choose an available amount.')
					: t('Balance too low for this play.')}
		</p>
	{/if}

	<button
		class="hud-control turbo-btn"
		class:active={isTurbo}
		disabled={stateConfig.jurisdiction?.disabledTurbo}
		onclick={toggleTurbo}
		aria-pressed={isTurbo}
		aria-label={t('Turbo')}
		title={t('Turbo')}
	>
		<HudIcon name="turbo" />
	</button>

	<div
		class="menu-slot"
		onfocusout={(event) => {
			if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeMenu();
		}}
	>
		<button
			class="hud-control menu-btn"
			bind:this={menuButton}
			onclick={toggleMenu}
			aria-expanded={menuOpen}
			aria-controls={menuOpen ? 'practice-menu' : undefined}
			aria-label={t('Menu and settings')}
			title={t('MENU')}
		>
			<HudIcon name="menu" />
		</button>
		{#if menuOpen}
			<div
				class="menu-panel"
				id="practice-menu"
				bind:this={menuPanel}
				role="group"
				aria-label={t('MENU')}
			>
				<button
					onclick={openPayTable}
					aria-label={social ? t('Information and win table') : t('Information and paytable')}
				>
					<HudIcon name="info" />{t('INFO')}
				</button>
				<button onclick={openSettings}><HudIcon name="settings" />{t('SETTINGS')}</button>
				<button
					onclick={toggleSound}
					aria-label={t('Sound')}
					aria-pressed={soundOn}
					title={soundOn ? t('Mute sound') : t('Unmute sound')}
				>
					<HudIcon name={soundOn ? 'sound' : 'mute'} />
					{t('SOUND')} <span class="sound-state">{soundOn ? t('ON') : t('OFF')}</span>
				</button>
			</div>
		{/if}
	</div>

	<div class="meter-box balance-meter">
		<small>{t('BALANCE')}</small>
		<span class="meter-val" style:--digits={balanceDisplay.length} title={balanceDisplay}
			>{balanceDisplay}</span
		>
	</div>
	<div class="meter-box win-meter">
		<small>{receipt?.payout && !hasWin ? t('RETURN') : t('WIN')}</small>
		<span class="meter-val win-val" style:--digits={winDisplay.length} title={winDisplay}
			>{winDisplay}</span
		>
	</div>

	<div class="bet-selector">
		<button
			class="hud-control bet-step-btn"
			disabled={!canDecrease}
			onclick={decreaseBet}
			aria-label={social ? t('Decrease play amount') : t('Decrease bet')}>−</button
		>
		<button
			class="bet-val-btn meter-box"
			onclick={() => (stateModal.modal = { name: 'betAmountMenu' })}
			aria-label={social ? t('Choose play amount') : t('Choose bet')}
		>
			<small
				>{betCostMultiplier === 1
					? social
						? t('PLAY')
						: t('BET')
					: social
						? t('TOTAL PLAY')
						: t('TOTAL BET')}</small
			>
			<strong class="meter-val" style:--digits={betDisplay.length} title={betDisplay}
				>{betDisplay}</strong
			>
		</button>
		<button
			class="hud-control bet-step-btn"
			disabled={!canIncrease}
			onclick={increaseBet}
			aria-label={social ? t('Increase play amount') : t('Increase bet')}>+</button
		>
	</div>

	<button
		class="hud-control auto-btn"
		class:active={hasAutoSpin}
		disabled={stateConfig.jurisdiction?.disabledAutoplay}
		onclick={toggleAutoSpin}
		aria-pressed={hasAutoSpin}
		aria-label={hasAutoSpin ? t('Stop auto play') : t('Auto play')}
		title={hasAutoSpin ? t('Stop auto play') : t('Auto play')}
	>
		<HudIcon name={hasAutoSpin ? 'stop' : 'auto'} />
		{#if hasAutoSpin}<span class="auto-count">{stateBet.autoSpinsCounter}</span>{/if}
	</button>

	<button
		class="spin-circle-btn"
		class:spinning={!isIdle}
		disabled={isIdle ? !canAffordBet : stopDisabled || stateConfig.jurisdiction?.disabledSlamstop}
		onclick={spinOrStop}
		aria-label={isIdle ? t('Spin') : t('Stop spin')}
		aria-describedby={isIdle && !canAffordBet ? 'play-unavailable' : undefined}
		title={isIdle ? t('Spin (Space)') : t('Stop spin')}
	>
		<SpinBall spinning={!presentation && !isIdle && reelsMoving} />
		<SpinDirection active={!presentation && !isIdle && reelsMoving} />
		<span class="spin-label" aria-hidden="true">{isIdle ? t('SPIN') : t('STOP')}</span>
	</button>
</div>

<style>
	.studio-hud-bar,
	.studio-top-bar,
	.dispenser-hit {
		color: #f8fafc;
		font-family: system-ui, sans-serif;
		user-select: none;
	}
	button {
		font: inherit;
		color: inherit;
		cursor: pointer;
		touch-action: manipulation;
	}
	button:focus-visible {
		outline: 2px solid #fff;
		outline-offset: 3px;
	}
	button:disabled {
		opacity: 0.46;
		cursor: default;
	}
	.studio-hud-bar {
		--hud-ink: #292b1c;
		--hud-surface: #344632;
		--spin-surface: #396443;
		--spin-size: clamp(62px, 6vw, 88px);
		--control: 46px;
		--gap: clamp(6px, 1vw, 15px);
		position: fixed;
		inset-inline-start: max(4vw, env(safe-area-inset-left));
		inset-inline-end: max(4vw, env(safe-area-inset-right));
		bottom: calc(var(--practice-browser-inset, 0px) + max(9px, env(safe-area-inset-bottom)));
		margin-inline: auto;
		max-width: 1160px;
		z-index: 45;
		box-sizing: border-box;
		display: grid;
		grid-template-columns: auto auto minmax(0, 1fr) minmax(0, 1.1fr) minmax(155px, 1.2fr) auto var(
				--spin-size
			);
		grid-template-areas: 'turbo menu balance win bet auto spin';
		align-items: center;
		gap: var(--gap);
		padding: 6px clamp(8px, 1.1vw, 17px);
		color: #fff;
		background: linear-gradient(#758950, #4a623d);
		border: 3px solid var(--hud-ink);
		border-radius: 22px;
		box-shadow:
			0 3px #302318,
			0 6px 12px #17140e80,
			inset 0 2px #e8c984;
	}
	.turbo-btn {
		grid-area: turbo;
	}
	.menu-slot {
		grid-area: menu;
		position: relative;
	}
	.balance-meter {
		grid-area: balance;
	}
	.win-meter {
		grid-area: win;
	}
	.bet-selector {
		grid-area: bet;
	}
	.auto-btn {
		grid-area: auto;
	}
	.spin-circle-btn {
		grid-area: spin;
	}
	.hud-control,
	.bet-val-btn,
	.menu-panel button {
		border: 2px solid #253421;
		border-radius: 13px;
		background: linear-gradient(#648653, #3c600e);
		box-shadow:
			inset 0 2px #cfdfa66e,
			0 3px #2c3823;
	}
	.hud-control {
		display: grid;
		place-items: center;
		position: relative;
		width: var(--control);
		height: var(--control);
		padding: 0;
		font-size: clamp(15px, 1.4vw, 20px);
		color: #fff2ce;
		text-shadow: 0 1px #26341e;
	}
	.hud-control.active {
		background: #8d5928;
		border-color: #372b1c;
		box-shadow:
			inset 0 2px #ffd78b,
			0 3px #3a2f1e;
	}
	.auto-count {
		position: absolute;
		right: 2px;
		bottom: 2px;
		font-size: 9px;
		font-weight: 750;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.meter-box {
		min-width: 0;
		display: grid;
		align-content: center;
		gap: 2px;
		min-height: var(--control);
		box-sizing: border-box;
		padding-inline: clamp(4px, 1vw, 14px);
		container-type: inline-size;
	}
	.balance-meter,
	.win-meter {
		border: 2px solid #2a3623;
		border-radius: 11px;
		background: #293d2d;
		box-shadow: inset 0 2px #182918;
	}
	small {
		color: #f1dfab;
		font-size: clamp(9px, 0.76vw, 12px);
		font-weight: 680;
		letter-spacing: 0.06em;
		line-height: 1.15;
	}
	.meter-val {
		font-size: clamp(9px, calc(147cqi / var(--digits)), 21px);
		font-weight: 740;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		line-height: 1.14;
	}
	.bet-selector {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 3px;
		min-width: 0;
	}
	.bet-step-btn {
		font-size: 23px;
	}
	.bet-val-btn {
		text-align: center;
		padding-inline: 3px;
		background: #314936;
	}
	.spin-circle-btn {
		position: relative;
		isolation: isolate;
		display: grid;
		width: var(--spin-size);
		aspect-ratio: 1;
		place-items: center;
		padding: 0;
		border: 3px solid #272d1c;
		border-radius: 50%;
		background: radial-gradient(circle at 44% 34%, #6d9854, var(--spin-surface) 72%);
		box-shadow:
			0 3px #34291e,
			inset 0 0 0 2px #f1ca7f;
	}
	.spin-circle-btn.spinning {
		box-shadow:
			0 3px #34291e,
			inset 0 0 0 2px #dce8af;
	}
	.spin-label {
		position: absolute;
		bottom: 1%;
		left: 50%;
		transform: translateX(-50%);
		padding: 1px 5px;
		border-radius: 4px;
		background: var(--spin-surface);
		font-size: clamp(8px, 0.78vw, 12px);
		font-weight: 780;
		letter-spacing: 0.045em;
		line-height: 1.25;
	}
	button:active:not(:disabled) {
		box-shadow: inset 0 0 0 2px #ffffff5e;
	}
	@media (hover: hover) {
		.hud-control:hover:not(:disabled),
		.bet-val-btn:hover,
		.menu-panel button:hover {
			background: #658545;
		}
		.spin-circle-btn:hover:not(:disabled) {
			background: #506f43;
			box-shadow:
				0 3px #34291e,
				inset 0 0 0 2px #ffe3a2;
		}
	}
	.menu-panel {
		position: absolute;
		bottom: calc(100% + 13px);
		left: 0;
		display: grid;
		gap: 4px;
		min-width: 156px;
		padding: 6px;
		background: var(--hud-surface);
		border: 2px solid #292b1c;
		border-radius: 10px;
		box-shadow: 0 5px 16px #0006;
	}
	.menu-panel button {
		display: flex;
		gap: 8px;
		align-items: center;
		min-height: 43px;
		padding: 6px 9px;
		font-size: 12px;
		font-weight: 650;
		text-align: left;
	}
	.sound-state {
		margin-inline-start: auto;
	}
	.wager-notice {
		position: absolute;
		bottom: calc(100% + 4px);
		right: 0;
		max-width: min(320px, 85vw);
		margin: 0;
		padding: 6px 10px;
		color: #fff;
		background: var(--hud-surface);
		border-radius: 7px;
		font-size: 12px;
	}

	.studio-top-bar {
		position: fixed;
		left: max(clamp(9px, 2.6vw, 50px), env(safe-area-inset-left));
		top: max(12px, env(safe-area-inset-top));
		z-index: 50;
		display: grid;
		justify-items: start;
		gap: 5px;
		pointer-events: none;
	}
	.golf-logo {
		display: block;
		width: clamp(104px, 11.28vw, 182px);
		height: auto;
	}
	.bonus-shortcut {
		min-height: 42px;
		padding: 5px 11px;
		color: #fff;
		background: linear-gradient(#775630, #52391f);
		border: 2px solid #2e2116;
		border-radius: 12px;
		box-shadow:
			inset 0 2px #e2b875,
			0 2px #2e2116;
		font-size: 12px;
		font-weight: 750;
		letter-spacing: 0.045em;
		pointer-events: auto;
	}
	.bonus-shortcut:not(:disabled) {
		animation: bonus-nudge 7s 1300ms ease-in-out infinite;
	}
	@keyframes bonus-nudge {
		0%,
		18%,
		100% {
			transform: none;
		}
		5% {
			transform: translateY(-2px) rotate(-3deg);
		}
		10% {
			transform: rotate(2deg);
		}
	}
	.dispenser-hit {
		position: fixed;
		z-index: 44;
		pointer-events: none;
	}
	.dispenser-bonus {
		position: absolute;
		inset: 0;
		width: 100%;
		padding: 0;
		border: 0;
		background: transparent;
		pointer-events: auto;
	}
	.dispenser-halo {
		position: absolute;
		inset: -14%;
		width: 128%;
		height: 128%;
		pointer-events: none;
		opacity: 0.86;
		transition: opacity 180ms ease;
	}
	.dispenser-hit:has(.dispenser-bonus:not(:disabled)) .dispenser-halo {
		animation: dispenser-pulse 7s 1300ms ease-in-out infinite;
	}
	@keyframes dispenser-pulse {
		0%,
		22%,
		100% {
			opacity: 0.86;
			transform: scale(1);
		}
		9% {
			opacity: 1;
			transform: scale(1.09);
		}
	}
	.dispenser-hit:has(.dispenser-bonus:focus-visible, .dispenser-bonus:active:not(:disabled))
		.dispenser-halo {
		animation: none;
		opacity: 1;
	}
	@media (hover: hover) {
		.dispenser-hit:has(.dispenser-bonus:hover:not(:disabled)) .dispenser-halo {
			animation: none;
			opacity: 1;
		}
	}
	.dispenser-bonus:focus-visible {
		outline: none;
		background: rgb(255 224 155 / 12%);
	}
	.dispenser-bonus:active:not(:disabled) {
		background: #19121026;
		box-shadow: none;
	}
	@media (prefers-reduced-motion: reduce) {
		.dispenser-hit:has(.dispenser-bonus:not(:disabled)) .dispenser-halo,
		.bonus-shortcut:not(:disabled) {
			animation: none;
		}
	}

	@media (max-width: 1080px) {
		.studio-hud-bar {
			inset-inline-start: max(8px, env(safe-area-inset-left));
			inset-inline-end: max(8px, env(safe-area-inset-right));
		}
	}
	@media (orientation: landscape) and (max-height: 560px) {
		.studio-hud-bar {
			--spin-size: 48px;
			--control: 43px;
			--gap: 5px;
			bottom: calc(var(--practice-browser-inset, 0px) + max(5px, env(safe-area-inset-bottom)));
			grid-template-columns:
				auto auto minmax(0, 1fr) minmax(0, 1.05fr) minmax(118px, 1.15fr)
				auto var(--spin-size);
			padding: 4px 6px;
			border-radius: 10px;
		}
		.studio-top-bar {
			left: max(7px, env(safe-area-inset-left));
			top: max(6px, env(safe-area-inset-top));
		}
		.golf-logo {
			width: clamp(55px, 10.85vw, 97px);
		}
		.bonus-shortcut {
			min-height: 34px;
			font-size: 11px;
		}
	}
	@media (orientation: portrait) and (max-width: 620px) {
		.studio-hud-bar {
			--spin-size: 56px;
			--control: 44px;
			--gap: 4px;
			inset-inline-start: max(6px, env(safe-area-inset-left));
			inset-inline-end: max(6px, env(safe-area-inset-right));
			bottom: calc(
				var(--practice-browser-inset, 0px) + var(--practice-hud-lift, 0px) +
					max(16px, env(safe-area-inset-bottom) + 10px)
			);
			grid-template-columns: 44px 44px minmax(0, 1fr) 44px var(--spin-size);
			grid-template-areas: 'menu balance balance win win' 'turbo bet bet auto spin';
			padding: 4px;
		}
		.balance-meter,
		.win-meter {
			padding-inline: 10px;
		}
		.bet-val-btn {
			padding-inline: 1px;
		}
		.meter-val {
			font-size: clamp(8px, calc(148cqi / var(--digits)), 16px);
		}
		.studio-top-bar {
			left: max(7px, env(safe-area-inset-left));
			right: max(7px, env(safe-area-inset-right));
			top: max(6px, env(safe-area-inset-top));
			display: flex;
			align-items: center;
			justify-content: space-between;
		}
	}
	@media (orientation: portrait) and (max-width: 350px) {
		.golf-logo {
			width: 88px;
		}
		.bet-val-btn .meter-val {
			white-space: normal;
			overflow-wrap: anywhere;
		}
	}
	@media (orientation: landscape) and (max-width: 520px) {
		.studio-hud-bar {
			--spin-size: 42px;
			--control: 34px;
			--gap: 4px;
			grid-template-columns: 31px 31px minmax(0, 1fr) minmax(0, 1fr) 31px var(--spin-size);
			grid-template-areas: 'turbo menu balance win auto spin' 'turbo menu bet bet auto spin';
			grid-template-rows: 27px 28px;
		}
		.hud-control {
			width: 31px;
		}
		.meter-box {
			min-height: 26px;
			padding-inline: 4px;
		}
		.meter-val {
			font-size: clamp(8px, calc(144cqi / var(--digits)), 13px);
		}
		small {
			font-size: 8px;
		}
		.bet-step-btn {
			height: 27px;
			width: 33px;
			font-size: 18px;
		}
		.menu-panel {
			bottom: calc(100% + 17px);
			left: -34px;
		}
		.menu-panel button {
			min-height: 30px;
		}
	}
</style>
