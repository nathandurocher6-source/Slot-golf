import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { formatMoneyUnits } from '../../../packages/utils-shared/formatMoney.ts';
import { playerRgsError } from '../../../packages/rgs-requests/src/playerError.ts';

const catalog = JSON.parse(readFileSync(new URL('../src/i18n/practiceCopy.json', import.meta.url)));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

test('French and Spanish cover the complete catalog and preserve interpolation fields', () => {
	for (const [key, translations] of Object.entries(catalog)) {
		assert.equal(translations.length, 2, key);
		for (const translation of translations) {
			assert.ok(translation.trim(), key);
			assert.deepEqual(placeholders(translation), placeholders(key), key);
		}
	}
});

test('all controlled RGS errors have locale entries', () => {
	for (const error of [
		'ERR_VAL',
		'ERR_IPB',
		'ERR_GLE',
		'ERR_ACT',
		'ERR_GEN',
		'INVALID_AMOUNT',
		'',
	]) {
		assert.ok(catalog[playerRgsError({ error })], error);
	}
});

test('localized decimals keep Engine currency labels and full micro-unit precision', () => {
	assert.equal(formatMoneyUnits(10_000_000, 'USD', 'fr-FR'), '$10,00');
	assert.equal(formatMoneyUnits(5_000, 'CAD', 'es-ES'), 'CA$0,005');
	assert.equal(formatMoneyUnits(1, 'XSC', 'en-US'), '0.000001 SC');
	assert.equal(formatMoneyUnits(10_000_000, 'JPY', 'fr-FR'), '¥10');
	assert.equal(formatMoneyUnits(10_000_000, 'USDT', 'es-ES'), '10,00 USDT');
});
