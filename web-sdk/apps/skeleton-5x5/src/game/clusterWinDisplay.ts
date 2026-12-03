import type { BookEventOfType } from './typesBookEvent';

type BookClusterWin = BookEventOfType<'winInfo'>['wins'][number];

export function clusterWinDisplay(win: BookClusterWin) {
	const position = win.meta?.overlay ?? win.positions?.[0];
	return {
		// winInfo reports the cluster result for this cascade. The progressive
		// multiplier has a separate, later updateTumbleWin event.
		amount: win.win,
		// Keep the existing animation wait while correcting the label itself.
		longAnimation: (win.meta?.winWithoutMult ?? win.win) * (win.meta?.globalMult ?? 1) > 100,
		reel: position?.reel ?? 2,
		row: position?.row ?? 2,
	};
}

export type ClusterWinDisplay = ReturnType<typeof clusterWinDisplay>;
