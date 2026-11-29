export const WIN_PRESENTATION = {
	win: { label: 'WIN', banner: 'win', duration: 660, hold: 360 },
	big: { label: 'BIG WIN', banner: 'big-win', duration: 1240, hold: 560 },
	mega: { label: 'MEGA WIN', banner: 'mega-win', duration: 1660, hold: 680 },
	super: { label: 'SUPER MEGA WIN', banner: null, duration: 1800, hold: 720 },
	max: { label: 'MAX WIN', banner: null, duration: 2100, hold: 860 },
} as const;

const WIN_THRESHOLDS = [
	{ multiple: 50, tier: 'super' },
	{ multiple: 25, tier: 'mega' },
	{ multiple: 10, tier: 'big' },
] as const;

export type WinTier = keyof typeof WIN_PRESENTATION;

export function classifyRound(payout: number, cost: number | undefined, cap: number | undefined) {
	if (payout === 0) return { outcome: 'zero' } as const;
	if (
		!Number.isFinite(payout) ||
		payout < 0 ||
		cost === undefined ||
		!Number.isFinite(cost) ||
		cost <= 0
	)
		return { outcome: 'unclassified' } as const;
	if (payout < cost) return { outcome: 'below' } as const;
	if (payout === cost) return { outcome: 'even' } as const;
	const tier: WinTier =
		cap !== undefined && payout === cap
			? 'max'
			: (WIN_THRESHOLDS.find(({ multiple }) => payout >= multiple * cost)?.tier ?? 'win');
	return { outcome: 'above', tier } as const;
}
