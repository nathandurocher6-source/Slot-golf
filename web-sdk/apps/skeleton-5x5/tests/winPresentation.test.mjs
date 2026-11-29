import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyRound } from '../src/game/winPresentation.ts';
import { socialCopy } from '../src/game/socialCopy.ts';

const unit = 1_000_000;
for (const [label, amount, cost, expected] of [
	['zero', 0, 1, { outcome: 'zero' }],
	['partial return', 0.5, 1, { outcome: 'below' }],
	['break-even', 1, 1, { outcome: 'even' }],
	['one API unit of profit', 1.000001, 1, { outcome: 'above', tier: 'win' }],
	['below BIG WIN', 9.999999, 1, { outcome: 'above', tier: 'win' }],
	['BIG WIN boundary', 10, 1, { outcome: 'above', tier: 'big' }],
	['below MEGA WIN', 24.999999, 1, { outcome: 'above', tier: 'big' }],
	['MEGA WIN boundary', 25, 1, { outcome: 'above', tier: 'mega' }],
	['below SUPER MEGA WIN', 49.999999, 1, { outcome: 'above', tier: 'mega' }],
	['SUPER MEGA WIN boundary', 50, 1, { outcome: 'above', tier: 'super' }],
	['just below the cap', 99999.999999, 1, { outcome: 'above', tier: 'super' }],
	['confirmed MAX WIN', 100000, 1, { outcome: 'above', tier: 'max' }],
	[
		'above the cap does not pretend to be a cap hit',
		100001,
		1,
		{ outcome: 'above', tier: 'super' },
	],
	['bought bonus returns less than the debit', 99.99, 100, { outcome: 'below' }],
	['bought bonus returns the debit', 100, 100, { outcome: 'even' }],
	['bought bonus profitable against the debit', 101, 100, { outcome: 'above', tier: 'win' }],
	['boosted mode compares against three times the base', 2, 3, { outcome: 'below' }],
]) {
	test(label, () => {
		assert.deepEqual(
			classifyRound(Math.round(amount * unit), cost * unit, 100000 * unit),
			expected,
		);
	});
}

test('an unknown debit cannot trigger a celebration', () => {
	assert.deepEqual(classifyRound(100 * unit, undefined, undefined), { outcome: 'unclassified' });
	assert.deepEqual(classifyRound(100 * unit, Infinity, undefined), { outcome: 'unclassified' });
});

test('social copy prioritizes phrases and leaves longer words alone', () => {
	assert.equal(socialCopy('BUY BONUS / TOTAL BET / PAID OUT'), 'GET BONUS / TOTAL PLAY / WON');
	assert.equal(socialCopy('Play at the cost of 10 SC'), 'Play for 10 SC');
	assert.equal(socialCopy('Turbo / cashback'), 'Turbo / cashback');
});
