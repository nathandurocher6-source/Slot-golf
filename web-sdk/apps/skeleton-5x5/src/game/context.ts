import { setContextEventEmitter, getContextEventEmitter } from 'utils-event-emitter';
import { setContextXstate, getContextXstate } from 'utils-xstate';
import { setContextLayout, getContextLayout } from 'utils-layout';
import { setContextApp, getContextApp } from 'pixi-svelte';
import { stateMeta, stateBet, stateConfig } from 'state-shared';
import { t } from '../i18n/practiceI18n';

import { eventEmitter, type EmitterEvent } from './eventEmitter';
import { stateXstate, stateXstateDerived } from './stateXstate';
import { stateLayout, stateLayoutDerived } from './stateLayout';
import { stateApp } from './stateApp';

import { stateGame, stateGameDerived } from './stateGame.svelte';
import { i18nDerived } from '../i18n/i18nDerived';

export const initBetModes = (gameModes?: { mode: string; costMultiplier: number }[]) => {
	const baseMeta = {
		mode: 'base',
		costMultiplier: 1.0,
		type: 'default' as const,
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'BASE GAME',
			dialog: 'Standard 5x5 Cluster cascading spin.',
			button: 'BASE',
			betAmountLabel: 'BASE',
			tickerIdle: 'PRACTICE PANIC!',
			tickerSpin: 'SPINNING...',
			bannerText: '',
		},
		maxWin: 100000,
	};

	const boosterMeta = {
		mode: 'bonus_booster',
		costMultiplier: 3.0,
		type: 'activate' as const,
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'CADDIE BOOSTER',
			dialog:
				'Increases the frequency of Free Spins. The total cost per spin is shown before activation.',
			description: 'Increases the frequency of Free Spins.',
			button: 'ACTIVATE',
			betAmountLabel: 'BOOSTER 3X',
			tickerIdle: 'BONUS BOOSTER ACTIVE',
			tickerSpin: 'GOOD LUCK',
			bannerText: 'BOOSTER 3X ACTIVE',
		},
		maxWin: 100000,
	};

	const buyMeta = {
		mode: 'bonus_buy',
		costMultiplier: 100.0,
		type: 'buy' as const,
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'CHAMPIONSHIP BONUS BUY',
			dialog: 'Starts Free Spins with at least three Scatter flags and a progressive multiplier.',
			description: 'Direct entry into Free Spins with progressive multiplier.',
			button: 'BUY BONUS',
			betAmountLabel: 'BONUS BUY 100X',
			tickerIdle: 'READY TO BUY BONUS',
			tickerSpin: 'FREE SPINS TRIGGERED',
			bannerText: 'BONUS BUY',
		},
		maxWin: 100000,
	};

	for (const meta of [baseMeta, boosterMeta, buyMeta]) {
		const cost = gameModes?.find((mode) => mode.mode?.toLowerCase() === meta.mode)?.costMultiplier;
		if (typeof cost === 'number' && Number.isFinite(cost) && cost > 0) meta.costMultiplier = cost;
	}
	for (const meta of [baseMeta, boosterMeta, buyMeta]) {
		const copy: Record<string, string> = meta.text;
		for (const key of Object.keys(copy)) copy[key] = t(copy[key]);
	}

	stateMeta.betModeMeta = {
		base: baseMeta,
		bonus_booster: boosterMeta,
		bonus_buy: buyMeta,
	};
};

export const setContext = () => {
	initBetModes();

	// Baseline defaults for local dev server & Storybook
	if (!stateBet.currency) stateBet.currency = 'USD';
	if (stateBet.balanceAmount === 0 || !stateBet.balanceAmount) stateBet.balanceAmount = 10000.0;
	if (!stateBet.betAmount) stateBet.betAmount = 1.0;
	if (!stateBet.wageredBetAmount) stateBet.wageredBetAmount = 1.0;
	if (!stateConfig.betAmountOptions || stateConfig.betAmountOptions.length === 0) {
		stateConfig.betAmountOptions = [
			0.1, 0.2, 0.4, 0.6, 0.8, 1.0, 2.0, 3.0, 5.0, 10.0, 20.0, 50.0, 100.0,
		];
	}
	if (!stateConfig.betMenuOptions || stateConfig.betMenuOptions.length === 0) {
		stateConfig.betMenuOptions = [
			0.1, 0.2, 0.4, 0.6, 0.8, 1.0, 2.0, 3.0, 5.0, 10.0, 20.0, 50.0, 100.0,
		];
	}

	setContextEventEmitter<EmitterEvent>({ eventEmitter });
	setContextXstate({ stateXstate, stateXstateDerived });
	setContextLayout({ stateLayout, stateLayoutDerived });
	setContextApp({ stateApp });
};

export const getContext = () => ({
	...getContextEventEmitter<EmitterEvent>(),
	...getContextLayout(),
	...getContextXstate(),
	...getContextApp(),
	stateGame,
	stateGameDerived,
	i18nDerived,
});
