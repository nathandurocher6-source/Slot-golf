import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMoneyUnits } from '../../../packages/utils-shared/formatMoney.ts';
import { readBetRules } from '../../../packages/state-shared/src/betRules.ts';
import { rgsEndpoint } from '../../../packages/rgs-fetcher/src/rgsOrigin.ts';
import { playerRgsError } from '../../../packages/rgs-requests/src/playerError.ts';
import { shouldCloseRound } from '../../../packages/rgs-requests/src/shouldCloseRound.ts';

for (const [currency, expected] of Object.entries({
	USD: '$10.00',
	EUR: '€10.00',
	CAD: 'CA$10.00',
	MXN: 'MX$10.00',
	JPY: '¥10',
	USDT: '10.00 USDT',
	BTC: '10.000000 BTC',
	XSC: '10.00 SC',
	XGC: '10.00 GC',
	XEC: '10.00 SC',
})) {
	test(currency, () => assert.equal(formatMoneyUnits(10_000_000, currency), expected));
}

test('money retains micro-returns and supports longer codes', () => {
	assert.equal(formatMoneyUnits(5_000, 'USD'), '$0.005');
	assert.equal(formatMoneyUnits(1, 'XSC'), '0.000001 SC');
	assert.equal(formatMoneyUnits(10_000_000, 'TRUMP'), '10.00 TRUMP');
});

test('RGS levels are sorted, checked and never synthesized', () => {
	const config = {
		minBet: 1_000_000,
		maxBet: 2_000_000,
		stepBet: 250_000,
		defaultBetLevel: 1_500_000,
		betLevels: [2_000_000, 1_500_000, 1_110_000, 1_000_000],
		gameModes: [{ mode: 'BONUS_BUY', costMultiplier: 100, maxBet: 1_000_000 }],
	};
	const rules = readBetRules(config);
	assert.deepEqual(rules.levels, [1_000_000, 1_500_000, 2_000_000]);
	assert.equal(rules.defaultBetLevel, 1_500_000);
	assert.equal(rules.modeLimits.get('bonus_buy'), 1_000_000);
	assert.throws(() => readBetRules({ ...config, defaultBetLevel: 1_050_000 }));
});

test('RGS request URLs use only the launch origin', () => {
	assert.equal(rgsEndpoint('example.com', '/wallet/play'), 'https://example.com/wallet/play');
	assert.equal(
		rgsEndpoint('https://example.com', '/wallet/play'),
		'https://example.com/wallet/play',
	);
	for (const rejected of [
		'http://example.com',
		'example.com/path',
		'example.com?x=1',
		'https://u@example.com',
	]) {
		assert.throws(() => rgsEndpoint(rejected, '/wallet/play'));
	}
});

test('only eligible rounds need end-round', () => {
	assert.equal(shouldCloseRound({ active: false, payout: 0 }), false);
	assert.equal(shouldCloseRound({ active: true, payout: 0 }), false);
	assert.equal(shouldCloseRound({ active: false, payout: 1 }), false);
	assert.equal(shouldCloseRound({ active: true, payout: 1 }), true);
	assert.equal(shouldCloseRound({ active: true, payoutMultiplier: 1 }), true);
});

test('RGS messages use controlled text and never show a server payload', () => {
	for (const code of ['ERR_VAL', 'ERR_IPB', 'ERR_GLE', 'ERR_ACT', 'ERR_GEN']) {
		assert.doesNotMatch(playerRgsError({ error: code, message: 'PRIVATE TOKEN' }), /PRIVATE TOKEN/);
	}
});
