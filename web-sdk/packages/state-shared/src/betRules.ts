type ServerBetConfig = {
	minBet?: number;
	maxBet?: number;
	stepBet?: number;
	defaultBetLevel?: number;
	betLevels?: number[];
	gameModes?: { mode: string; costMultiplier: number; maxBet?: number }[];
};

export function readBetRules(config: ServerBetConfig) {
	const { minBet, maxBet, stepBet, defaultBetLevel, betLevels, gameModes } = config;
	const valid = (value: unknown): value is number =>
		typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
	if (!valid(minBet) || !valid(maxBet) || !valid(stepBet) || !valid(defaultBetLevel) ||
		!Array.isArray(betLevels) || minBet > maxBet) throw new Error('Invalid RGS bet configuration');
	const levels = [...new Set(betLevels.filter((value) =>
		valid(value) && value >= minBet && value <= maxBet && value % stepBet === 0,
	))].sort((a, b) => a - b);
	if (!levels.includes(defaultBetLevel)) throw new Error('Invalid RGS default bet');
	const modeLimits = new Map<string, number>();
	for (const mode of gameModes ?? []) {
		if (typeof mode.mode === 'string' && valid(mode.maxBet))
			modeLimits.set(mode.mode.toLowerCase(), mode.maxBet);
	}
	return { levels, defaultBetLevel, modeLimits };
}
