<script lang="ts">
	import { onMount } from 'svelte';
	import {
		INFINITY_MARK,
		stateBet,
		stateBetDerived,
		stateConfig,
		stateMeta,
		stateModal,
		stateUi,
	} from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';
	import { getContext } from '../game/context';
	import { getSymbolImageUrl } from '../game/golfAssets';
	import { t } from '../i18n/practiceI18n';

	const { eventEmitter, stateXstateDerived } = getContext();
	const illustrations = { bonus_booster: 'H2', bonus_buy: 'S' } as const;
	const modes = $derived(
		Object.values(stateMeta.betModeMeta ?? {}).filter(
			(mode) => mode.type === 'activate' || mode.type === 'buy',
		),
	);
	let selection = $state<string>();
	let dialog: HTMLDialogElement;
	const selected = $derived(modes.find((mode) => mode.mode === selection));
	const allowed = $derived(
		stateXstateDerived.isIdle() &&
			!stateConfig.rgsBlocked &&
			!stateConfig.jurisdiction?.disabledBuyFeature,
	);
	const reference = $derived(numberToCurrencyString(stateBet.betAmount));

	const canSelect = (mode: string) => allowed && stateBetDerived.isBetCostAvailable(mode);
	const price = (cost: number) => numberToCurrencyString(stateBet.betAmount * cost);

	onMount(() => {
		dialog.showModal();
		return () => dialog.close();
	});

	function close() {
		stateModal.modal = null;
	}

	function choose(mode: string) {
		if (!canSelect(mode)) return;
		eventEmitter.broadcast({ type: 'soundPressGeneral' });
		selection = mode;
	}

	function confirm() {
		if (!selected || !canSelect(selected.mode)) return;
		stateBet.activeBetModeKey = selected.mode;
		const buy = selected.type === 'buy';
		if (!buy) {
			stateUi.autoSpinsLossLimitText = INFINITY_MARK;
			stateUi.autoSpinsSingleWinLimitText = INFINITY_MARK;
		}
		close();
		eventEmitter.broadcast({ type: 'soundPressGeneral' });
		if (buy) eventEmitter.broadcast({ type: 'bet' });
	}
</script>

<dialog
	bind:this={dialog}
	class="bonus-panel"
	aria-labelledby="bonus-title"
	oncancel={(event) => {
		event.preventDefault();
		close();
	}}
>
	<header>
		<div>
			<p class="eyebrow">Practice Panic!</p>
			<h2 id="bonus-title">{t(selected ? 'CONFIRM BONUS' : 'BONUS')}</h2>
		</div>
		<button class="close" type="button" aria-label={t('CLOSE')} onclick={close}>×</button>
	</header>

	{#if selected}
		<section class="confirmation">
			<h3>{selected.text.title}</h3>
			<p>{selected.text.dialog}</p>
			<dl>
				<div>
					<dt>{t('BASE BET')}</dt>
					<dd>{reference}</dd>
				</div>
				<div>
					<dt>{t(selected.type === 'activate' ? 'COST PER SPIN' : 'TOTAL COST')}</dt>
					<dd>{price(selected.costMultiplier)} <small>×{selected.costMultiplier}</small></dd>
				</div>
			</dl>
			{#if !canSelect(selected.mode)}<p class="availability" role="status">
					{t('Unavailable at this amount or balance.')}
				</p>{/if}
			<footer>
				<button type="button" class="secondary" onclick={() => (selection = undefined)}
					>{t('CANCEL')}</button
				>
				<button
					type="button"
					class="primary"
					data-test="confirm-button"
					disabled={!canSelect(selected.mode)}
					onclick={confirm}>{t('CONFIRM')}</button
				>
			</footer>
		</section>
	{:else}
		<div class="offers">
			{#each modes as mode (mode.mode)}
				{@const active =
					mode.type === 'activate' && stateBet.activeBetModeKey.toLowerCase() === mode.mode}
				{@const symbol = illustrations[mode.mode as keyof typeof illustrations]}
				<article class="offer" class:active>
					{#if symbol}<img
							src={getSymbolImageUrl(symbol)}
							alt=""
							class="offer-art"
							decoding="sync"
						/>{/if}
					<div class="offer-copy">
						<h3>{mode.text.title}</h3>
						<p>{mode.text.dialog}</p>
					</div>
					<div class="offer-price">
						<span>{t(mode.type === 'activate' ? 'COST PER SPIN' : 'TOTAL COST')}</span>
						<strong>{price(mode.costMultiplier)}</strong>
						<small>×{mode.costMultiplier}</small>
					</div>
					{#if active}
						<button
							type="button"
							class="secondary"
							disabled={!allowed}
							onclick={() => (stateBet.activeBetModeKey = 'base')}>{t('TURN OFF BOOST')}</button
						>
					{:else}
						<button
							type="button"
							class="primary"
							disabled={!canSelect(mode.mode)}
							onclick={() => choose(mode.mode)}>{t('SELECT')}</button
						>
						{#if !canSelect(mode.mode)}<p class="availability">
								{t('Unavailable at this amount or balance.')}
							</p>{/if}
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</dialog>

<style>
	.bonus-panel {
		--gold: #e8c372;
		--muted: #c0ceaa;
		color: #fff6d7;
		box-sizing: border-box;
		width: min(740px, calc(100% - 22px));
		max-height: calc(100dvh - 18px);
		padding: 0;
		border: 1px solid #c69c53;
		border-radius: 18px;
		background: linear-gradient(155deg, #1d4030, #102a21 66%);
		box-shadow:
			inset 0 0 0 3px #14271d,
			0 16px 44px #09130ecc;
		font:
			500 14px/1.45 system-ui,
			sans-serif;
		overscroll-behavior: contain;
	}
	.bonus-panel::backdrop {
		background: #08170ec7;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 14px 22px;
		border-bottom: 1px solid #a08049;
	}
	header h2,
	h3,
	p,
	dl,
	dd {
		margin: 0;
	}
	header h2 {
		font-size: clamp(19px, 4vw, 32px);
		color: var(--gold);
		letter-spacing: 0.06em;
	}
	.eyebrow {
		color: var(--muted);
		letter-spacing: 0.08em;
	}
	h3 {
		font-size: clamp(15px, 3vw, 20px);
		line-height: 1.2;
		color: var(--gold);
	}
	.offers {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		padding: 16px 20px 20px;
	}
	.offer,
	.confirmation {
		display: grid;
		align-content: start;
		gap: 10px;
		padding: 14px;
	}
	.offer {
		grid-template-rows: auto 1fr auto auto;
		border: 1px solid #926f3e;
		border-radius: 12px;
		background: linear-gradient(160deg, #31513a, #142d23 70%);
	}
	.offer.active {
		border-color: var(--gold);
	}
	.offer-art {
		width: min(108px, 100%);
		aspect-ratio: 1;
		object-fit: contain;
		justify-self: center;
	}
	.offer-copy p,
	.confirmation p {
		color: #e0e9d1;
		margin-top: 6px;
	}
	.offer-price,
	dl > div {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 10px;
		padding: 8px 10px;
		background: #0e261d;
		border: 1px solid #876842;
		border-radius: 8px;
	}
	.offer-price span,
	dt {
		font-size: 11px;
		color: var(--muted);
		letter-spacing: 0.04em;
	}
	.offer-price strong {
		margin-left: auto;
	}
	.offer-price small,
	dd small {
		color: var(--gold);
	}
	dd {
		font-weight: 750;
	}
	.confirmation {
		padding: 16px 22px 22px;
	}
	dl {
		display: grid;
		gap: 6px;
	}
	dl > div {
		justify-content: space-between;
	}
	footer {
		display: flex;
		justify-content: end;
		gap: 8px;
		flex-wrap: wrap;
	}
	button {
		min-height: 42px;
		padding: 5px 13px;
		border: 1px solid #ac863e;
		border-radius: 8px;
		cursor: pointer;
		font:
			750 13px system-ui,
			sans-serif;
		touch-action: manipulation;
	}
	button:focus-visible {
		outline: 2px solid #fff2ab;
		outline-offset: 2px;
	}
	button:disabled {
		opacity: 0.58;
		cursor: default;
	}
	.close,
	.secondary {
		color: #fff6d7;
		background: #244333;
	}
	.close {
		min-width: 42px;
		font-size: 23px;
	}
	.primary {
		color: #19271e;
		background: linear-gradient(#f1d28a, #d5a34f);
	}
	.availability {
		color: #f8dca6;
		font-size: 12px;
	}
	@media (orientation: portrait) and (max-width: 540px) {
		.offers {
			grid-template-columns: 1fr;
			padding: 10px;
		}
		.offer-art {
			width: 65px;
		}
		.offer {
			gap: 8px;
		}
	}
	@media (max-height: 340px) {
		header {
			padding: 4px 12px;
		}
		.eyebrow {
			display: none;
		}
		.offers,
		.confirmation {
			padding: 6px 9px;
			gap: 6px;
		}
		.offer {
			padding: 6px;
			gap: 4px;
		}
		.offer-art {
			width: 32px;
		}
		.offer-copy p,
		.confirmation p {
			font-size: 11px;
			margin-top: 2px;
		}
		.offer-price,
		dl > div {
			padding: 3px 5px;
		}
		button {
			min-height: 27px;
		}
	}
</style>
