export const SHOT = {
	anticipation: 245,
	impact: 410,
	follow: 735,
	recovery: 1240,
	flight: 690,
	teeDown: 310,
	teeHold: 500,
	teeRise: 330,
} as const;

export const TEE_REFILL = SHOT.teeDown + SHOT.teeHold;
export const SHOT_END = Math.max(SHOT.recovery, SHOT.impact + TEE_REFILL + SHOT.teeRise);

export const smooth = (t: number) => {
	const p = Math.max(0, Math.min(1, t));
	return p * p * (3 - 2 * p);
};

// The driver is rigid about the grip. These values weight only the departure
// from the address pose. The calibrated impact is exactly zero on this curve.
export function swing(time: number) {
	if (time < 0 || time >= SHOT.recovery) return 0;
	if (time < SHOT.anticipation) return -smooth(time / SHOT.anticipation);
	if (time < SHOT.impact) {
		const p = (time - SHOT.anticipation) / (SHOT.impact - SHOT.anticipation);
		return -1 + p ** 2.6;
	}
	if (time < SHOT.follow) {
		const p = (time - SHOT.impact) / (SHOT.follow - SHOT.impact);
		return Math.sin(p * Math.PI * 0.78) * (1 - 0.22 * p);
	}
	const p = (time - SHOT.follow) / (SHOT.recovery - SHOT.follow);
	return Math.sin(Math.PI * 0.78) * 0.78 * (1 - smooth(p)) - 0.075 * Math.sin(Math.PI * p) ** 2;
}

export function strikeMix(time: number) {
	if (time < 0 || time >= SHOT.recovery) return 0;
	if (time <= SHOT.impact) return smooth(time / SHOT.anticipation);
	return 1 - smooth((time - SHOT.follow) / (SHOT.recovery - SHOT.follow));
}

export function teeExtension(afterImpact: number) {
	if (afterImpact < 0) return 1;
	if (afterImpact < SHOT.teeDown) return 1 - smooth(afterImpact / SHOT.teeDown);
	return smooth((afterImpact - TEE_REFILL) / SHOT.teeRise);
}

export function flightPose(
	p: number,
	fromX: number,
	fromY: number,
	farX: number,
	farY: number,
	width: number,
) {
	const along = 1 - (1 - p) ** 2;
	const arch = 4 * along * (1 - along);
	return {
		x: fromX + (farX - fromX) * along + arch * width * 0.13,
		y: fromY + (farY - fromY) * along - arch * width * 0.36,
		scale: 0.12 + 0.88 * (1 - along) ** 1.8,
		alpha: 1 - smooth((p - 0.69) / 0.31),
	};
}
