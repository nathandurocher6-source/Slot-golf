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

test('payout presentation rounds every numeric sample to two localized decimals', () => {
	assert.equal(formatMoneyUnits(12_345_679, 'USD', 'en-US', 2), '$12.35');
	assert.equal(formatMoneyUnits(124_100_000, 'USD', 'en-US', 2), '$124.10');
	assert.equal(formatMoneyUnits(1_500_000_000, 'USD', 'en-US', 2), '$1,500.00');
	assert.equal(formatMoneyUnits(12_345_679, 'EUR', 'fr-FR', 2), '€12,35');
	assert.equal(formatMoneyUnits(12_345_679, 'XSC', 'es-ES', 2), '12,35 SC');
	assert.equal(formatMoneyUnits(12_345_679, 'BTC', 'en-US', 2), '12.35 BTC');
	assert.equal(formatMoneyUnits(12_345_679, 'BTC', 'en-US'), '12.345679 BTC');
});
