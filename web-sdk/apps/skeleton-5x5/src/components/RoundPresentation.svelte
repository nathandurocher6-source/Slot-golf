<script lang="ts" module>
	export type BonusCard = 'intro' | 'outro';
	export type EmitterEventRoundPresentation =
		| { type: 'freeSpinIntroShow' }
		| { type: 'freeSpinIntroHide' }
		| { type: 'freeSpinIntroUpdate'; totalFreeSpins: number }
		| { type: 'freeSpinOutroShow' }
		| { type: 'freeSpinOutroHide' }
		| { type: 'freeSpinOutroCountUp'; amount: number }
		| { type: 'roundResult' };
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { stateSound } from 'state-shared';
	import { getContext } from '../game/context';
	import { roundDisplay } from '../game/roundDisplay.svelte';
	import type { WinTier } from '../game/winPresentation';
	import TournamentCard from './TournamentCard.svelte';
	import WinCelebration from './WinCelebration.svelte';

	type Props = { bonusCard?: BonusCard; winVisible?: boolean };
	type Card =
		| { kind: 'intro'; amount: number }
		| { kind: 'outro'; label?: string; amount: number }
		| { kind: 'win'; payoutUnits: number; tier: WinTier };
	type Request = Card & { resolve: () => void };
	let { bonusCard = $bindable(), winVisible = $bindable(false) }: Props = $props();
	const { eventEmitter } = getContext();
	let pending: Request | undefined = $state.raw();

	function dismiss(request = pending) {
		if (!request || request !== pending) return;
		pending = undefined;
		winVisible = false;
		if (request.kind === 'win') {
			eventEmitter.broadcast({ type: 'soundStop', name: winSound(request.tier) });
		}
		request.resolve();
	}

	function winSound(tier: WinTier) {
		return tier === 'win' ? 'sfx_winlevel_small' : 'sfx_winlevel_substantial';
	}

	function present(card: Card) {
		dismiss();
		return new Promise<void>((resolve) => {
			pending = { ...card, resolve };
			winVisible = card.kind === 'win';
		});
	}

	function enterBonusCard(kind: BonusCard) {
		if (bonusCard === kind) return;
		dismiss();
		bonusCard = kind;
	}

	function leaveBonusCard(kind: BonusCard) {
		if (bonusCard !== kind) return;
		if (pending?.kind === kind) dismiss();
		bonusCard = undefined;
	}

	function presentResult(bonusBookAmount?: number) {
		if (roundDisplay.settled) return;
		roundDisplay.settled = true;
		const receipt = roundDisplay.receipt;
		if (receipt?.outcome === 'above') {
			if (stateSound.volumeValueMaster > 0) {
				eventEmitter.broadcast({
					type: 'soundOnce',
					name: winSound(receipt.tier),
				});
			}
			return present({ kind: 'win', tier: receipt.tier, payoutUnits: receipt.payout });
		}
		if (bonusBookAmount !== undefined)
			return present({
				kind: 'outro',
				amount: bonusBookAmount,
				label:
					receipt?.outcome === 'below'
						? 'BELOW PLAY COST'
						: receipt?.outcome === 'even'
							? 'EQUAL TO PLAY COST'
							: undefined,
			});
	}

	eventEmitter.subscribeOnMount({
		freeSpinIntroShow: () => enterBonusCard('intro'),
		freeSpinIntroUpdate: ({ totalFreeSpins }) => present({ kind: 'intro', amount: totalFreeSpins }),
		freeSpinIntroHide: () => leaveBonusCard('intro'),
		freeSpinOutroShow: () => enterBonusCard('outro'),
		freeSpinOutroCountUp: ({ amount }) => presentResult(amount),
		freeSpinOutroHide: () => leaveBonusCard('outro'),
		roundResult: () => presentResult(),
	});

	onDestroy(() => dismiss());
</script>

{#each pending ? [pending] : [] as card (card)}
	{#if card.kind === 'win'}
		<WinCelebration
			payoutUnits={card.payoutUnits}
			tier={card.tier}
			oncomplete={() => dismiss(card)}
		/>
	{:else}
		<TournamentCard
			type={card.kind === 'intro' ? 'intro' : 'result'}
			amount={card.amount}
			detail={card.kind === 'outro' ? card.label : undefined}
			oncomplete={() => dismiss(card)}
		/>
	{/if}
{/each}
