import { fromPromise } from 'xstate';

import { API_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { stateBet, stateBetDerived, stateConfig, stateUrlDerived, stateModal } from 'state-shared';
import { requestBalance, requestBet, requestEndRound, rgsErrorCode, shouldCloseRound } from 'rgs-requests';

import type { BaseBet } from './types';

const handleRequestBet = async ({ onError }: { onError: () => void }) => {
	let sent = false;
	try {
		if (stateUrlDerived.replay() || stateConfig.rgsBlocked) throw { error: 'ERR_VAL' };
		if (!stateBetDerived.isAllowedBet()) throw { error: 'INVALID_AMOUNT' };
		if (!stateBetDerived.isBetCostAvailable()) throw { error: 'ERR_IPB' };
		sent = true;
		const data = await requestBet({
			rgsUrl: stateUrlDerived.rgsUrl(),
			sessionID: stateUrlDerived.sessionID(),
			currency: stateBet.currency,
			mode: stateBet.activeBetModeKey,
			amount: stateBet.betAmount,
		});

		if (data?.error) {
			throw data;
		}

		if (data?.round?.state && data?.round?.state?.length > 0) {
			stateBet.wageredBetAmount = stateBet.betAmount;

			return data;
		} else {
			throw new Error('Empty round');
		}
	} catch (error) {
		onError();
		stateBet.autoSpinsCounter = 0;
		stateModal.modal = { name: 'error', error };
		const code = rgsErrorCode(error);
		if (!['ERR_IPB', 'ERR_GLE', 'ERR_ACT', 'INVALID_AMOUNT'].includes(code)) {
			stateConfig.rgsBlocked = true;
		}
		if (sent && code === 'ERR_IPB') {
			try {
				const reply = await requestBalance({
					rgsUrl: stateUrlDerived.rgsUrl(),
					sessionID: stateUrlDerived.sessionID(),
				});
				if (reply.balance) handleUpdateBalance({ balanceAmountFromApi: reply.balance.amount });
			} catch {
				// The player can reload to fetch the latest balance.
			}
		}
		throw error;
	}
};

const handleRequestEndRound = async () => {
	if(stateUrlDerived.replay()) return;

	try {
		const data = await requestEndRound({
			sessionID: stateUrlDerived.sessionID(),
			rgsUrl: stateUrlDerived.rgsUrl(),
		});

		if (data?.error) {
			throw data;
		}

		if (Number.isSafeInteger(data?.balance?.amount)) {
			return data;
		} else {
			throw new Error('Empty balance');
		}
	} catch (error) {
		stateConfig.rgsBlocked = true;
		stateBet.autoSpinsCounter = 0;
		stateModal.modal = { name: 'error', error };
	}
};

const handleUpdateBalance = ({ balanceAmountFromApi }: { balanceAmountFromApi: number }) => {
	stateBet.balanceAmount = balanceAmountFromApi / API_AMOUNT_MULTIPLIER;
};

type Options<TBet extends BaseBet> = {
	onResumeGameActive: (betToResume: TBet) => TBet;
	onResumeGameInactive: (betToResume: TBet) => void;
	onNewGameStart: () => Promise<void> | undefined;
	onNewGameError: () => any;
	onPlayGame: (bet: TBet) => Promise<void>;
	checkIsBonusGame: (bet: TBet) => boolean;
};

function createPrimaryMachines<TBet extends BaseBet>(options: Options<TBet>) {
	const {
		onResumeGameActive,
		onResumeGameInactive,
		onNewGameStart,
		onNewGameError,
		onPlayGame,
	} = options;

	// newGame
	const newGame = fromPromise(async () => {
		await onNewGameStart();

		const data = await handleRequestBet({ onError: onNewGameError });

		if (data) {
			if (data.balance) {
				handleUpdateBalance({ balanceAmountFromApi: data.balance.amount });
			}

			return { bet: data.round as TBet, rawBet: null };
		}

		return { bet: null };
	});

	// resumeGame
	const resumeGame = fromPromise(async () => {
		const betToResume = stateBet.betToResume as TBet;

		if (betToResume && betToResume.active) {
			// Optional chaining doesn't work here with build-node. 🤷‍♂️
			stateBet.betToResume = null;

			return { bet: onResumeGameActive(betToResume), rawBet: betToResume };
		}

		if (betToResume && betToResume.state && betToResume.state.length > 0) {
			onResumeGameInactive(betToResume);
		}

		throw new Error('inactive Bet');
	});

	// playGame
	const playGame = fromPromise<void, { bet: TBet | null }>(async ({ input }) => {
		if (input.bet) await onPlayGame(input.bet); // context.bet is hydrated from newGame
	});

	// endGame
	const endGame = fromPromise<void, { bet: TBet | null; rawBet: TBet | null }>(
		async ({ input }) => {
			const targetBet = input.rawBet || input.bet;
			if (stateUrlDerived.replay() || !targetBet || !shouldCloseRound(targetBet)) return;
			const data = await handleRequestEndRound();
			if (data?.balance) handleUpdateBalance({ balanceAmountFromApi: data.balance.amount });
		},
	);

	return {
		newGame,
		playGame,
		endGame,
		resumeGame,
	};
}

export { createPrimaryMachines };
