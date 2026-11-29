export function shouldCloseRound(round: { active?: boolean; payout?: number; payoutMultiplier?: number }) {
	return round.active !== false && (round.payout ?? round.payoutMultiplier ?? 0) > 0;
}
