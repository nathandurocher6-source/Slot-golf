<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { playerRgsError, requestAuthenticate, requestReplay } from 'rgs-requests';
	import { readBetRules, stateUrlDerived, stateBet, stateConfig, stateModal, stateUi } from 'state-shared';
	import { API_AMOUNT_MULTIPLIER, MOST_USED_BET_INDEXES } from 'constants-shared/bet';

	type Props = {
		children: Snippet;
		strict?: boolean;
		allowLocal?: boolean;
		language?: string;
		onError?: (message: string) => void;
		onAuthenticated?: (data: Awaited<ReturnType<typeof requestAuthenticate>>) => void;
	};
	const props: Props = $props();
	let ready = $state(false);

	async function authenticate() {
		const rgsUrl = stateUrlDerived.rgsUrl();
		const sessionID = stateUrlDerived.sessionID();
		if (props.strict && !props.allowLocal && (!rgsUrl.trim() || !sessionID.trim())) {
			throw { error: 'ERR_VAL' };
		}

		const data = await requestAuthenticate({
			rgsUrl,
			sessionID,
			language: props.language ?? stateUrlDerived.lang(),
		});
		if (data?.error) throw data;
		if (props.strict && (!data?.config || !Number.isSafeInteger(data.balance?.amount) ||
			!data.balance?.currency)) throw new Error('Incomplete authentication response');

		if (data.balance) {
			stateBet.currency = data.balance.currency;
			stateBet.balanceAmount = data.balance.amount / API_AMOUNT_MULTIPLIER;
		}
		if (data.config) {
			if (data.config.jurisdiction) stateConfig.jurisdiction = data.config.jurisdiction;
			const rules = props.strict ? readBetRules(data.config) : null;
			stateConfig.betRules = rules;
			const levels = rules?.levels ?? data.config.betLevels ?? [];
			stateConfig.betAmountOptions = levels.map((level) => level / API_AMOUNT_MULTIPLIER);
			stateConfig.betMenuOptions = props.strict
				? stateConfig.betAmountOptions
				: stateConfig.betAmountOptions.filter((_, index, all) =>
					MOST_USED_BET_INDEXES.includes(index) || index === all.length - 1,
				);
			const defaultLevel = rules?.defaultBetLevel ?? data.config.defaultBetLevel;
			if (defaultLevel !== undefined && levels.includes(defaultLevel)) {
				stateBet.betAmount = stateBet.wageredBetAmount = defaultLevel / API_AMOUNT_MULTIPLIER;
			}
		}

		const round = data.round;
		if (round?.active && props.strict && (!Array.isArray(round.state) || round.state.length === 0 ||
			typeof round.amount !== 'number' || !Number.isSafeInteger(round.amount) || round.amount <= 0)) {
			throw new Error('Incomplete active round');
		}
		if (round && (round.active || !props.strict)) {
			if (Array.isArray(round.state)) stateBet.betToResume = round as NonNullable<typeof stateBet.betToResume>;
			if (round.amount && round.amount > 0) {
				stateBet.betAmount = stateBet.wageredBetAmount = round.amount / API_AMOUNT_MULTIPLIER;
			}
			if (round.mode) stateBet.activeBetModeKey = round.mode;
		}
		props.onAuthenticated?.(data);
	}

	async function replay() {
		const amount = stateUrlDerived.amount();
		const wager = Number.isSafeInteger(amount) && amount > 0 ? amount / API_AMOUNT_MULTIPLIER : 0;
		stateBet.betAmount = stateBet.wageredBetAmount = wager;
		const request = {
			rgsUrl: stateUrlDerived.rgsUrl(),
			game: stateUrlDerived.game(),
			mode: stateUrlDerived.mode(),
			version: stateUrlDerived.version(),
			event: stateUrlDerived.event(),
		};
		if (props.strict && Object.values(request).some((value) => !value.trim())) return;
		stateBet.activeBetModeKey = request.mode;
		const data = await requestReplay(request);
		if (data && Array.isArray(data.state) && data.state.length) {
			stateBet.betToResume = { ...data, event: '0', active: true, mode: request.mode };
		}
	}

	onMount(async () => {
		if (stateUrlDerived.replay()) {
			stateUi.config.mode = 'replay';
			try {
				await replay();
			} catch {
				stateBet.betToResume = null;
			}
			ready = true;
			return;
		}

		stateUi.config.mode = 'default';
		try {
			await authenticate();
			ready = true;
		} catch (error) {
			if (props.onError) props.onError(playerRgsError(error));
			else {
				stateModal.modal = { name: 'error', error };
				ready = !props.strict;
			}
		}
	});
</script>

{#if ready}
	{@render props.children()}
{/if}
