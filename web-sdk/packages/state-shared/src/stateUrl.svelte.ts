import { locales } from 'config-lingui';
import { page } from '$app/state';
import { stateConfig } from './stateConfig.svelte';

export type Language = (typeof locales)[number];

export type Key =
	// keys for play
	| 'sessionID'
	| 'rgs_url'
	| 'lang'
	| 'currency'
	| 'device'
	| 'social'
	| 'demo'
	// keys for replay 
	| 'replay'
	| 'amount'
	| 'game'
	| 'mode'
	| 'version'
	| 'event'
	;

const getUrlSearchParam = (key: Key) => page.url.searchParams.get(key) as string;

// params for play
const lang = () => {
	const raw = getUrlSearchParam('lang')?.toLowerCase();
	const code = raw === 'br' ? 'pt' : raw;
	return locales.includes(code as Language) ? (code as Language) : 'en';
};
const sessionID = () => getUrlSearchParam('sessionID') || '';
const rgsUrl = () => getUrlSearchParam('rgs_url') || '';
const social = () => getUrlSearchParam('social') === 'true' || stateConfig.jurisdiction?.socialCasino === true;
const currency = () => getUrlSearchParam('currency') || '';
const device = () => getUrlSearchParam('device') || '';
const demo = () => getUrlSearchParam('demo') === 'true';

// params for replay
const replay = () => getUrlSearchParam('replay') === 'true';
const amount = () => Number(getUrlSearchParam('amount')) || 0;
const game = () => getUrlSearchParam('game') || '';
const version = () => getUrlSearchParam('version') || '';
const mode = () => getUrlSearchParam('mode') || '';
const event = () => getUrlSearchParam('event') || '';

export const stateUrlDerived = {
	// states for play
	lang,
	sessionID,
	rgsUrl,
	social,
	currency,
	device,
	demo,
	// states for replay
	replay,
	amount,
	game,
	mode,
	version,
	event,
};
