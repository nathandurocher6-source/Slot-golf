<script lang="ts">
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
	import { getDispenserPlacement, getPracticeLayout } from '../game/practiceLayout';
	import { t } from '../i18n/practiceI18n';
	import { branding } from '../game/branding';
	import SpinDirection from './SpinDirection.svelte';
	import SpinBall from './SpinBall.svelte';
	import { bookDisplayUnits, formatRoundUnits, roundDisplay } from '../game/roundDisplay.svelte';

	const context = getContext();
	const layout = $derived(getPracticeLayout(context.stateLayoutDerived.canvasSizes()));
	const lift = $derived(layout.hudLift);
	const dispenser = $derived(getDispenserPlacement(layout));
	const social = $derived(stateUrlDerived.social());

	const { championship, presentation }: { championship: boolean; presentation: boolean } = $props();
	let stopDisabled = $state(false);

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
	const winDisplay = $derived(formatRoundUnits(Math.round(safeWinAnimated)));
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
		if (presentation || stateModal.modal) return;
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

<OnHotkey
	hotkey="Space"
	disabled={presentation ||
		!!stateModal.modal ||
		stateConfig.jurisdiction?.disabledSpacebar ||
		(isIdle && !canAffordBet)}
	onpress={spinOrStop}
/>
<header class="studio-top-bar" class:championship>
	<img src={branding.logo} class="golf-logo" alt={branding.title} draggable="false" />
	{#if !layout.showDecor && !championship && !stateConfig.jurisdiction?.disabledBuyFeature}
		<button
			class="bonus-shortcut"
			disabled={!isIdle || presentation || !!stateModal.modal || stateConfig.rgsBlocked}
			onclick={openBuyBonus}>{t('BONUS')}</button
		>
	{/if}
</header>

{#if layout.showDecor && !championship && !stateConfig.jurisdiction?.disabledBuyFeature}
	<button
		class="dispenser-bonus"
		disabled={!isIdle || presentation || !!stateModal.modal || stateConfig.rgsBlocked}
		aria-label={t('BONUS')}
		style:left={`${dispenser.right - dispenser.width}px`}
		style:top={`${dispenser.floor - dispenser.height * 0.998}px`}
		style:width={`${dispenser.width}px`}
		style:height={`${dispenser.height}px`}
		onclick={openBuyBonus}
	>
		<span>{t('BONUS')}</span>
	</button>
{/if}

<div
	class="studio-hud-bar"
	class:championship
	inert={presentation || !!stateModal.modal}
	style:--practice-hud-lift={`${lift}px`}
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
	<div class="hud-west">
		<div class="hud-left">
			<button
				class="hud-icon-btn menu-btn"
				onclick={openSettings}
				aria-label={t('Menu and settings')}>{t('MENU')}</button
			>
			<button
				class="hud-icon-btn info-btn"
				onclick={openPayTable}
				aria-label={social ? t('Information and win table') : t('Information and paytable')}
				>{t('INFO')}</button
			>
		</div>
		<div class="hud-meters">
			<div class="meter-box">
				<small>{t('BALANCE')}</small><span
					class="meter-val"
					style:--digits={balanceDisplay.length}
					title={balanceDisplay}>{balanceDisplay}</span
				>
			</div>
			<div class="meter-box" class:has-win={hasWin}>
				<small>{receipt?.payout && !hasWin ? t('RETURN') : t('WIN')}</small><span
					class="meter-val win-val"
					style:--digits={winDisplay.length}
					title={winDisplay}>{winDisplay}</span
				>
			</div>
		</div>
	</div>

	<button
		class="spin-circle-btn"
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

	<div class="hud-east">
		<div class="bet-selector">
			<button
				class="bet-step-btn"
				disabled={!canDecrease}
				onclick={decreaseBet}
				aria-label={social ? t('Decrease play amount') : t('Decrease bet')}>−</button
			>
			<button
				class="bet-val-btn"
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
				><strong>{betDisplay}</strong>
			</button>
			<button
				class="bet-step-btn"
				disabled={!canIncrease}
				onclick={increaseBet}
				aria-label={social ? t('Increase play amount') : t('Increase bet')}>+</button
			>
		</div>
		<div class="hud-modes">
			<button
				class="hud-mode-btn"
				class:active={isTurbo}
				disabled={stateConfig.jurisdiction?.disabledTurbo}
				onclick={toggleTurbo}
				aria-pressed={isTurbo}
				aria-label={t('Turbo')}>{t('TURBO')}</button
			>
			<button
				class="hud-mode-btn"
				class:active={hasAutoSpin}
				disabled={stateConfig.jurisdiction?.disabledAutoplay}
				onclick={toggleAutoSpin}
				aria-pressed={hasAutoSpin}
				aria-label={hasAutoSpin ? t('Stop auto play') : t('Auto play')}
				>{hasAutoSpin ? `${t('STOP')} ${stateBet.autoSpinsCounter}` : t('AUTO PLAY')}</button
			>
		</div>
		<button
			class="hud-mode-btn sound-btn"
			class:muted={!soundOn}
			onclick={toggleSound}
			aria-pressed={soundOn}
			aria-label={t('Sound')}
			title={soundOn ? t('Mute sound') : t('Unmute sound')}
			>{t('SOUND')}<small class="sound-state">{soundOn ? t('ON') : t('OFF')}</small>
		</button>
	</div>
</div>

<style>
	.studio-hud-bar,
	.studio-top-bar {
		--hud-cream: #fff9eb;
		--hud-gold: #f6cf73;
		--hud-line: #b99446;
		color: var(--hud-cream);
		font-family: system-ui, sans-serif;
		font-weight: 750;
		user-select: none;
	}

	button {
		font: inherit;
		color: inherit;
		cursor: pointer;
		touch-action: manipulation;
	}

	button:focus-visible {
		outline: 2px solid var(--hud-cream);
		outline-offset: 3px;
	}

	button:disabled {
		opacity: 0.5;
		cursor: default;
	}

	.studio-hud-bar {
		--spin-size: clamp(80px, 6.6vw, 116px);
		--control-height: clamp(46px, 3.5vw, 58px);
		--hud-gap: clamp(6px, 0.74vw, 13px);
		position: fixed;
		inset-inline-start: max(5vw, env(safe-area-inset-left));
		inset-inline-end: max(5vw, env(safe-area-inset-right));
		bottom: calc(var(--practice-browser-inset, 0px) + max(14px, env(safe-area-inset-bottom) + 5px));
		box-sizing: border-box;
		z-index: 45;
		display: grid;
		grid-template-columns: minmax(0, 1fr) var(--spin-size) minmax(0, 1fr);
		gap: var(--hud-gap);
		align-items: center;
		min-height: clamp(76px, 5.5vw, 95px);
		padding: 8px clamp(12px, 1.48vw, 24px);
		border: 3px solid transparent;
		border-radius: clamp(22px, 2.5vw, 43px);
		background:
			linear-gradient(180deg, #32634a, #194832 13%, #123d2b 45%, #0c2e20 84%, #1f4c32) padding-box,
			linear-gradient(180deg, #fff2b0, #dca54f 26%, #895520 56%, #c99542 84%, #f3d174) border-box;
		box-shadow:
			inset 0 0 0 1px #634418,
			inset 0 2px 0 #f9da8430,
			0 2px 5px #02150e71;
	}

	.studio-hud-bar.championship {
		--hud-line: #d1ac60;
		--hud-gold: #ffdf8f;
	}

	.hud-west,
	.hud-east,
	.hud-left,
	.hud-meters,
	.hud-modes {
		display: flex;
		align-items: center;
		min-width: 0;
		gap: var(--hud-gap);
	}

	.hud-left {
		flex: 0 0 auto;
	}

	.hud-meters,
	.hud-modes {
		flex: 1;
	}

	.hud-modes .hud-mode-btn {
		flex: 1 1 0;
	}

	.hud-east {
		justify-content: flex-start;
	}

	.hud-icon-btn,
	.hud-mode-btn {
		box-sizing: border-box;
		border: 1px solid var(--hud-line);
		background: linear-gradient(180deg, #2b583b, #163d28 37%, #11311f);
		box-shadow:
			inset 0 1px #f5d9922b,
			inset 0 -1px #071d13;
	}

	.hud-icon-btn,
	.hud-mode-btn {
		min-width: clamp(44px, 4.4vw, 74px);
		min-height: var(--control-height);
		padding: 0 clamp(6px, 0.65vw, 11px);
		border-radius: 10px;
		font-size: clamp(10px, 0.9vw, 15px);
		white-space: nowrap;
	}

	.hud-mode-btn.active {
		background: linear-gradient(155deg, #6c582b, #46381c);
		border-color: #f3d78a;
	}

	.sound-btn {
		margin-inline-start: auto;
		display: grid;
		align-content: center;
		gap: 2px;
	}

	.sound-state {
		font-size: 9px;
	}

	.sound-btn.muted .sound-state {
		color: #ffebbb;
	}

	.meter-box {
		display: grid;
		align-content: center;
		gap: 2px;
		box-sizing: border-box;
		min-height: var(--control-height);
		min-width: 0;
		flex: 1 1 0;
		padding: 3px clamp(5px, 1vw, 16px);
		border-radius: 9px;
		border: 1px solid #81703e80;
		background: linear-gradient(#092e20, #123a27);
		box-shadow: inset 0 1px 2px #061e15;
		container-type: inline-size;
	}

	.meter-box:first-child {
		flex-grow: 1.22;
	}

	small {
		color: var(--hud-gold);
		font-size: clamp(9px, 0.86vw, 14px);
		line-height: 1.15;
		letter-spacing: 0.045em;
	}

	.meter-val {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: 15px;
		font-size: clamp(8px, calc(153cqi / var(--digits)), 23px);
		font-variant-numeric: tabular-nums;
		line-height: 1.13;
	}

	.has-win .win-val {
		color: #ffdfa1;
	}

	.bet-selector {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
		gap: clamp(2px, 0.36vw, 6px);
	}

	.bet-val-btn,
	.bet-step-btn {
		border: 0;
		background: transparent;
	}

	.bet-val-btn {
		display: grid;
		align-content: center;
		gap: 2px;
		min-width: clamp(52px, 5vw, 90px);
		min-height: var(--control-height);
		padding: 0 4px;
	}

	.bet-val-btn strong {
		font-size: clamp(12px, 1.3vw, 22px);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.bet-step-btn {
		width: clamp(34px, 3vw, 49px);
		height: clamp(34px, 3vw, 49px);
		padding: 0;
		border: 1px solid #9f8147;
		border-radius: 50%;
		background: linear-gradient(#305e40, #173c28 65%, #10301f);
		box-shadow: inset 0 1px #ffdd9144;
		font-size: clamp(18px, 2vw, 32px);
		line-height: 1;
	}

	.spin-circle-btn {
		position: relative;
		isolation: isolate;
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: var(--spin-size);
		aspect-ratio: 1;
		margin-block: -17px;
		padding: 0;
		border: 1px solid #684526;
		border-radius: 50%;
		background: linear-gradient(145deg, #fff0b5 10%, #d39c42 42%, #ebc264 72%, #b37b2e);
	}

	.spin-circle-btn::before {
		content: '';
		position: absolute;
		inset: 5%;
		z-index: -1;
		border: 1px solid #74521e;
		border-radius: inherit;
		background: radial-gradient(circle at 40% 29%, #24523d, #082a19 77%);
	}

	.spin-label {
		position: absolute;
		bottom: 1.5%;
		left: 50%;
		transform: translateX(-50%);
		padding: 0 6px;
		border: 1px solid #c59441;
		border-radius: 5px;
		background: #143b24;
		color: #ffdd81;
		font-size: clamp(8px, 0.78vw, 13px);
		line-height: 1.3;
		letter-spacing: 0.08em;
	}

	.spin-circle-btn:active:not(:disabled) {
		box-shadow: inset 0 0 0 2px #f9e2a3;
	}

	@media (hover: hover) {
		button:hover:not(:disabled) {
			border-color: #ffe1a0;
		}
		.spin-circle-btn:hover:not(:disabled) {
			border-color: #ffe1a0;
		}
	}

	.studio-top-bar {
		position: fixed;
		left: max(clamp(9px, 2.6vw, 50px), env(safe-area-inset-left));
		top: max(12px, env(safe-area-inset-top));
		z-index: 50;
		display: grid;
		justify-items: start;
		gap: clamp(8px, 0.8vw, 10px);
		pointer-events: none;
	}

	.golf-logo {
		display: block;
		width: clamp(104px, 11.28vw, 182px);
		height: auto;
	}

	@media (max-width: 1080px) {
		.studio-hud-bar {
			--spin-size: 76px;
			inset-inline-start: max(2vw, env(safe-area-inset-left));
			inset-inline-end: max(2vw, env(safe-area-inset-right));
		}
	}

	@media (orientation: landscape) and (max-height: 560px) {
		.studio-hud-bar {
			--spin-size: 57px;
			--control-height: 42px;
			--hud-gap: 4px;
			inset-inline-start: max(6px, env(safe-area-inset-left));
			inset-inline-end: max(6px, env(safe-area-inset-right));
			bottom: calc(var(--practice-browser-inset, 0px) + max(5px, env(safe-area-inset-bottom)));
			grid-template-columns: minmax(0, 0.97fr) var(--spin-size) minmax(0, 1.03fr);
			min-height: 58px;
			padding: 5px 8px;
			border-radius: 22px;
		}

		.hud-icon-btn,
		.hud-mode-btn {
			min-width: 37px;
			padding-inline: 4px;
			border-radius: 8px;
			font-size: 9px;
		}

		.hud-mode-btn {
			white-space: normal;
		}

		.hud-modes .hud-mode-btn {
			width: 41px;
		}

		.bet-selector {
			gap: 2px;
		}

		.bet-step-btn {
			width: 28px;
			height: 38px;
		}

		.bet-val-btn {
			min-width: 48px;
		}

		.meter-box {
			padding-inline: 4px;
		}

		.spin-circle-btn {
			margin-block: -6px;
		}

		.studio-top-bar {
			left: max(7px, env(safe-area-inset-left));
			top: max(6px, env(safe-area-inset-top));
			gap: 4px;
		}

		.golf-logo {
			width: clamp(55px, 10.85vw, 97px);
		}
	}

	@media (orientation: portrait) and (max-width: 620px) {
		.studio-hud-bar {
			--spin-size: 64px;
			--control-height: 44px;
			--hud-gap: 4px;
			inset-inline-start: max(6px, env(safe-area-inset-left));
			inset-inline-end: max(6px, env(safe-area-inset-right));
			bottom: calc(
				var(--practice-browser-inset, 0px) + var(--practice-hud-lift, 0px) +
					max(6px, env(safe-area-inset-bottom))
			);
			grid-template-columns: 44px 44px minmax(0, 1.15fr) minmax(0, 1fr) 44px;
			grid-template-areas: 'menu info balance win sound' 'play play play play play';
			padding: 5px 6px;
			border-radius: 18px;
		}
		.hud-west,
		.hud-left,
		.hud-meters,
		.hud-east {
			display: contents;
		}
		.menu-btn {
			grid-area: menu;
		}
		.info-btn {
			grid-area: info;
		}
		.meter-box:first-child {
			grid-area: balance;
		}
		.meter-box:last-child {
			grid-area: win;
		}
		.meter-box {
			padding-inline: 4px;
		}
		.meter-val {
			font-size: clamp(8px, calc(156cqi / var(--digits)), 15px);
		}

		.bet-selector,
		.spin-circle-btn,
		.hud-modes {
			grid-area: play;
		}
		.bet-selector {
			justify-self: start;
			gap: 1px;
		}
		.hud-modes {
			justify-self: end;
		}
		.hud-modes .hud-mode-btn {
			flex: 0 1 auto;
		}
		.hud-icon-btn,
		.hud-mode-btn {
			min-width: 44px;
			padding-inline: 4px;
			border-radius: 8px;
			font-size: 9px;
			white-space: normal;
		}
		.sound-btn {
			grid-area: sound;
			width: 100%;
			margin: 0;
		}
		.bet-step-btn {
			width: clamp(34px, calc((100vw - 251px) / 2), 44px);
			height: 44px;
		}
		.bet-val-btn {
			min-width: clamp(39px, 11vw, 55px);
			padding: 0 1px;
		}
		.bet-val-btn strong {
			font-size: clamp(10px, 3vw, 14px);
		}
		.spin-circle-btn {
			justify-self: center;
			margin-block: 0;
		}

		.studio-top-bar {
			left: max(7px, env(safe-area-inset-left));
			right: max(7px, env(safe-area-inset-right));
			top: max(6px, env(safe-area-inset-top));
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 5px;
		}
		.golf-logo {
			width: auto;
			height: 54px;
		}
	}

	@media (orientation: portrait) and (max-width: 350px) {
		.hud-modes .hud-mode-btn {
			width: 46px;
			padding-inline: 2px;
			font-size: 8px;
			overflow-wrap: anywhere;
		}

		.studio-hud-bar {
			grid-template-columns: 44px 44px minmax(0, 1.08fr) minmax(0, 1fr);
			grid-template-areas: 'menu info balance win' 'play play play play';
		}

		.sound-btn {
			position: fixed;
			top: calc(max(6px, env(safe-area-inset-top)) + 5px);
			right: calc(max(7px, env(safe-area-inset-right)) + 85px);
			width: 44px;
		}
	}
	.wager-notice {
		position: absolute;
		inset-inline: 12px;
		bottom: 100%;
		width: max-content;
		max-width: calc(100% - 24px);
		margin: 0 auto 4px;
		padding: 3px 8px;
		background: #143626;
		border-radius: 6px;
		color: #fff3c5;
		font-size: 12px;
		text-align: center;
	}

	@media (orientation: landscape) and (max-width: 520px) {
		.studio-hud-bar {
			--spin-size: 48px;
			--control-height: 30px;
			grid-template-columns: 33px 33px minmax(0, 1fr) var(--spin-size) minmax(0, 1fr) 39px;
			grid-template-areas: 'menu info bet spin modes sound';
			gap: 3px;
			padding: 3px 6px;
			border-radius: 14px;
		}
		.hud-west,
		.hud-left,
		.hud-meters,
		.hud-east {
			display: contents;
		}
		.menu-btn {
			grid-area: menu;
		}
		.info-btn {
			grid-area: info;
		}
		.sound-btn {
			grid-area: sound;
			margin: 0;
		}
		.bet-selector {
			grid-area: bet;
			justify-content: center;
		}
		.spin-circle-btn {
			grid-area: spin;
			justify-self: center;
			margin: 0;
		}
		.hud-modes {
			grid-area: modes;
			justify-content: center;
		}
		.hud-icon-btn {
			min-width: 0;
		}
		.bet-val-btn {
			min-width: 42px;
		}
		.bet-step-btn {
			height: 29px;
			width: 24px;
		}
		.meter-box {
			position: absolute;
			bottom: calc(100% + 5px);
			box-sizing: border-box;
			width: min(26vw, 105px);
			min-height: 33px;
			background: #16452d;
		}
		.meter-box:first-child {
			left: 0;
		}
		.meter-box:last-child {
			right: 0;
		}
		.meter-val {
			font-size: clamp(8px, calc(135cqi / var(--digits)), 12px);
		}
	}
	.bonus-shortcut,
	.dispenser-bonus span {
		color: #fff0bc;
		background: linear-gradient(#2b5a3d, #102e22);
		border: 1px solid #dfb86a;
		box-shadow: inset 0 0 0 1px #284631;
		border-radius: 8px;
		padding: 5px 9px;
		letter-spacing: 0.055em;
		font:
			800 clamp(10px, 1.05vw, 15px) system-ui,
			sans-serif;
	}
	.bonus-shortcut {
		pointer-events: auto;
		min-height: 42px;
	}
	.dispenser-bonus {
		position: fixed;
		z-index: 44;
		border: 0;
		background: transparent;
		display: grid;
		place-items: end center;
		padding: 0 0 9%;
		clip-path: polygon(
			42% 0,
			60% 0,
			63% 9%,
			78% 14%,
			88% 26%,
			96% 45%,
			100% 55%,
			98% 94%,
			91% 100%,
			8% 100%,
			2% 94%,
			1% 56%,
			5% 44%,
			12% 25%,
			23% 15%,
			39% 9%
		);
		box-sizing: border-box;
		touch-action: manipulation;
	}
	.dispenser-bonus span {
		position: absolute;
		bottom: 8%;
	}
	.dispenser-bonus:focus-visible span,
	.dispenser-bonus:hover:not(:disabled) span {
		background: #387248;
		outline: 2px solid #fff1b4;
		outline-offset: 2px;
	}
	@media (orientation: landscape) and (max-height: 560px) {
		.bonus-shortcut {
			min-height: 29px;
			padding: 3px 7px;
		}
	}
</style>
