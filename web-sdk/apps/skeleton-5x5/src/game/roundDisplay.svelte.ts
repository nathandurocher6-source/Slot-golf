import { formatMoneyUnits } from 'utils-shared/formatMoney';
import { API_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { stateBet, stateUrlDerived } from 'state-shared';
import { practiceLocale } from '../i18n/practiceI18n';
import config from './config';
import type { Bet } from './typesBookEvent';
import { classifyRound } from './winPresentation';

const modeCosts = new Map<string, number>();
export function storeModeCosts(modes: unknown) {
	modeCosts.clear();
	const entries = Object.entries(modes ?? {});
	for (const [key, mode] of entries) {
		const name = mode?.mode ?? (Array.isArray(modes) ? undefined : key);
		if (
			mode &&
			typeof name === 'string' &&
			Number.isFinite(mode.costMultiplier) &&
			mode.costMultiplier > 0
		)
			modeCosts.set(name.toLowerCase(), mode.costMultiplier);
	}
}

type Receipt = {
	payout: number;
	base: number | undefined;
	cost: number | undefined;
	costMultiplier: number | undefined;
} & ReturnType<typeof classifyRound>;

export const roundDisplay = $state<{ receipt?: Receipt; settled: boolean }>({ settled: false });

export function beginRoundDisplay(bet: Bet & { costMultiplier?: number }) {
	roundDisplay.settled = false;
	roundDisplay.receipt = undefined;
	const key = bet.mode?.toLowerCase() as keyof typeof config.betModes;
	const mode = config.betModes[key];
	const replay = stateUrlDerived.replay();
	const local = !stateUrlDerived.rgsUrl().trim() && !replay;
	const costMultiplier = bet.costMultiplier ?? modeCosts.get(key) ?? mode?.cost;
	// Stake's live round.amount is the base wager. The existing local mock
	// returns the already debited amount in this field.
	const wager = bet.amount;
	const replayAmount = replay ? stateUrlDerived.amount() : 0;
	const base = replay
		? Number.isSafeInteger(replayAmount) && replayAmount > 0
			? replayAmount
			: undefined
		: wager !== undefined && wager > 0
			? local && costMultiplier
				? Math.round(wager / costMultiplier)
				: wager
			: undefined;
	const cost =
		local && wager !== undefined
			? wager
			: base !== undefined && costMultiplier !== undefined
				? Math.round(base * costMultiplier)
				: undefined;
	const payout = replay
		? base !== undefined && bet.payoutMultiplier !== undefined
			? Math.round(base * bet.payoutMultiplier)
			: undefined
		: (bet.payout ??
			(base !== undefined && bet.payoutMultiplier !== undefined
				? Math.round(base * bet.payoutMultiplier)
				: undefined));
	if (payout === undefined || !Number.isFinite(payout) || payout < 0) return;
	const cap = base !== undefined && mode ? Math.round(base * mode.max_win) : undefined;
	roundDisplay.receipt = {
		payout,
		base,
		cost,
		costMultiplier,
		...classifyRound(payout, cost, cap),
	};
}

function roundLocale() {
	const locale = practiceLocale();
	return locale === 'en' ? 'en-US' : locale === 'fr' ? 'fr-FR' : 'es-ES';
}

export function formatRoundUnits(units: number) {
	return formatMoneyUnits(units, stateBet.currency, roundLocale());
}

export function formatRoundPayout(units: number) {
	return formatMoneyUnits(units, stateBet.currency, roundLocale(), 2);
}

export function bookDisplayUnits(amount: number) {
	const base = roundDisplay.receipt?.base ?? stateBet.wageredBetAmount * API_AMOUNT_MULTIPLIER;
	return Math.round((base * amount) / 100);
}

export function formatBookReturn(amount: number) {
	if (stateUrlDerived.replay() && !roundDisplay.receipt?.base) return `×${amount / 100}`;
	return formatRoundPayout(bookDisplayUnits(amount));
}
