import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clusterWinDisplay } from '../src/game/clusterWinDisplay.ts';

const pool = JSON.parse(
	readFileSync(new URL('../src/stories/data/simulated_books_pool.json', import.meta.url)),
);

test('Championship 1274 displays the cluster return before the progressive multiplier is applied', () => {
	const book = pool.bonus_buy.find(({ id }) => id === 1274);
	const winInfo = book.events[40];
	const win = winInfo.wins[0];
	assert.equal(winInfo.type, 'winInfo');
	assert.equal(win.meta.globalMult, 67);
	assert.equal(win.meta.winWithoutMult * win.meta.globalMult, 80400);
	assert.equal(clusterWinDisplay(win).amount, book.events[41].amount);
	assert.equal(clusterWinDisplay(win).amount, 1200);
	assert.equal(book.events[44].amount, 116400);
	assert.equal(book.events[46].amount, book.payoutMultiplier);
});

for (const [mode, books] of Object.entries(pool)) {
	test(`${mode} cluster labels add up to the winInfo cascade amount`, () => {
		for (const { events } of books) {
			for (const event of events) {
				if (event.type !== 'winInfo') continue;
				const amount = event.wins.reduce((sum, win) => sum + clusterWinDisplay(win).amount, 0);
				assert.equal(amount, event.totalWin);
			}
		}
	});
}
