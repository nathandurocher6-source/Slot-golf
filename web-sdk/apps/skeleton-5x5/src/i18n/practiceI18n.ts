import { stateUrlDerived } from 'state-shared';
import { socialCopy } from '../game/socialCopy';
import copy from './practiceCopy.json';
import messagesMap from './messagesMap';

export const PRACTICE_LOCALES = ['en', 'fr', 'es'] as const;
type Locale = (typeof PRACTICE_LOCALES)[number];
const columns = { en: -1, fr: 0, es: 1 } as const;

export function practiceLocale(): Locale {
	const language = stateUrlDerived.lang();
	return !stateUrlDerived.social() && (language === 'fr' || language === 'es') ? language : 'en';
}

const table: Record<string, string[]> = copy;
const socialOverrides: Record<string, string> = {
	BET: 'PLAY',
	'RULES & PAYOUTS': 'RULES & RETURNS',
	'Payouts shown for your current bet of': 'Returns shown for a play amount of',
	'{value}× Base Bet': '{value}× base play amount',
	'BET MENU': 'PLAY AMOUNT',
	'SELECT YOUR BET': 'SELECT YOUR PLAY AMOUNT',
	'BASE BET': 'BASE PLAY AMOUNT',
	'HIGH-PAYING SYMBOLS': 'HIGH-VALUE SYMBOLS',
	'LOW-PAYING SYMBOLS': 'LOW-VALUE SYMBOLS',
	'CHAMPIONSHIP BONUS BUY': 'CHAMPIONSHIP BONUS',
	'5×5 Cluster Pays': '5×5 Cluster Wins',
	'INSUFFICIENT FUNDS TO PLACE THIS BET. PLEASE ADD FUNDS TO YOUR ACCOUNT OR LOWER THE BET LEVEL.':
		'YOUR BALANCE IS TOO LOW. SELECT A LOWER PLAY AMOUNT.',
};

export function t(key: string, values?: Record<string, string | number>) {
	const locale = practiceLocale();
	const text = stateUrlDerived.social()
		? (socialOverrides[key] ?? socialCopy(key))
		: (table[key]?.[columns[locale]] ?? key);
	return values
		? text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? '—'))
		: text;
}

export function practiceMessages() {
	const base = Object.fromEntries(
		Object.entries(messagesMap.en).map(([key, value]) => [
			key,
			typeof value === 'string' ? t(value) : value,
		]),
	);
	return { ...base, ...Object.fromEntries(Object.keys(table).map((key) => [key, t(key)])) };
}
