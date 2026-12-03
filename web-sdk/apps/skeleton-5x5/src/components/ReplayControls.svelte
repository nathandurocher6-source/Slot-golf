<script lang="ts">
	import { onMount } from 'svelte';
	import { stateBet, stateBetDerived, stateSound } from 'state-shared';
	import { t } from '../i18n/practiceI18n';
	import { getContext } from '../game/context';
	import {
		beginRoundDisplay,
		formatRoundPayout,
		formatRoundUnits,
		roundDisplay,
	} from '../game/roundDisplay.svelte';
	import type { Bet } from '../game/typesBookEvent';

	const context = getContext();
	type Replay = Bet & { costMultiplier?: number };
	let replay = $state.raw<Replay | undefined>();
	let started = $state(false);
	const idle = $derived(context.stateXstateDerived.isIdle());
	const shown = $derived(roundDisplay.receipt);

	const mode = $derived(stateBetDerived.activeBetMode()?.text.title);
	const soundOn = $derived(stateSound.volumeValueMaster > 0);
	let previousVolume = 50;

	function toggleSound() {
		if (soundOn) {
			previousVolume = stateSound.volumeValueMaster;
			stateSound.volumeValueMaster = 0;
		} else stateSound.volumeValueMaster = previousVolume;
	}

	onMount(() => {
		replay = stateBet.betToResume as Replay | undefined;
		if (replay && Array.isArray(replay.state)) beginRoundDisplay(replay);
	});

	function play() {
		if (!replay || !idle) return;
		started = true;
		stateBet.betToResume = replay;
		context.eventEmitter.broadcast({ type: 'resumeBet' });
	}
</script>

<section class="replay-hud" aria-label={t('Replay')}>
	{#if replay && Array.isArray(replay.state)}
		<div class="details">
			{#if mode}<span class="mode">{mode}</span>{/if}
			<span
				>{t('PLAY AMOUNT')}
				<strong>{shown?.base !== undefined ? formatRoundUnits(shown.base) : '—'}</strong>
			</span>
			<span
				>{t('PLAY COST')}
				<strong
					>{shown?.cost !== undefined ? formatRoundUnits(shown.cost) : '—'}
					{#if replay.costMultiplier !== undefined}
						(×{replay.costMultiplier}){/if}
				</strong>
			</span>
			{#if roundDisplay.settled}
				<span
					>{t('RETURN')}
					<strong>{shown ? formatRoundPayout(shown.payout) : '—'}</strong>
				</span>
				{#if replay.payoutMultiplier !== undefined}
					<span
						>{t('RETURN MULTIPLIER')}
						<strong>×{replay.payoutMultiplier}</strong></span
					>
				{/if}
			{/if}
		</div>
		<div class="actions">
			<button onclick={toggleSound} aria-pressed={soundOn}
				>{t('SOUND')} {t(soundOn ? 'ON' : 'OFF')}</button
			>
			<button onclick={play} disabled={!idle}>
				{t(started ? 'PLAY AGAIN' : 'PLAY')}
			</button>
		</div>
	{:else}
		<p role="alert">
			{t('Replay unavailable. Check the event link and try again.')}
		</p>
	{/if}
</section>

<style>
	.replay-hud {
		position: fixed;
		z-index: 55;
		left: max(7px, env(safe-area-inset-left));
		right: max(7px, env(safe-area-inset-right));
		bottom: calc(var(--practice-browser-inset, 0px) + max(6px, env(safe-area-inset-bottom)));
		margin: 0 auto;
		max-width: 590px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 8px 12px;
		border: 2px solid #ba924a;
		border-radius: 12px;
		background: #123b2a;
		color: #fff4c5;
		font: 700 12px system-ui;
	}
	.details {
		display: flex;
		gap: 5px 14px;
		flex-wrap: wrap;
	}
	span {
		display: grid;
		gap: 2px;
	}
	.mode {
		flex-basis: 100%;
	}
	.actions {
		display: flex;
		gap: 6px;
	}
	@media (max-height: 250px) {
		.replay-hud {
			padding: 5px 7px;
			font-size: 10px;
		}
		.details {
			gap: 4px 8px;
		}
		.actions {
			flex-direction: column;
		}
	}
	button {
		min-height: 44px;
		border: 1px solid #e1bb69;
		border-radius: 8px;
		padding: 0 12px;
		background: #23503a;
		color: inherit;
		font: inherit;
		white-space: nowrap;
	}
	@media (max-height: 250px) {
		button {
			min-height: 27px;
			padding: 0 6px;
		}
	}
	button:disabled {
		opacity: 0.45;
	}
</style>
