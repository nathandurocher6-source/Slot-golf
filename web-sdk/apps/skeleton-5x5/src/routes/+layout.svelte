<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { GlobalStyle } from 'components-ui-html';
	import { Authenticate } from 'components-shared';
	import { stateBet, stateI18nDerived, stateUrlDerived } from 'state-shared';
	import Game from '../components/Game.svelte';
	import { initBetModes, setContext } from '../game/context';
	import { stateApp } from '../game/stateApp';
	import { branding } from '../game/branding';
	import { storeModeCosts } from '../game/roundDisplay.svelte';
	import { practiceLocale, practiceMessages, t } from '../i18n/practiceI18n';
	import StudioIntroAuthored from '../components/StudioIntroAuthored.svelte';
	import StudioIntroRive from '../components/StudioIntroRive.svelte';
	import { riveTestBuild } from '../game/practiceRive';
	import { normalizeCurrency } from 'utils-shared/formatMoney';

	type Props = { children: Snippet };

	const props: Props = $props();

	setContext();

	let launchReady = $state(false);
	let local = $state(false);
	let connectionError = $state('');
	let startupChecked = $state(false);
	let studioIntro = $state(false);
	let authenticated = $state(false);
	let preparation = $state(0);
	const measuringAssets = $derived(
		authenticated && !!stateApp.pixiApplication && stateApp.loadingProgress < 100,
	);
	const loadingLabel = $derived(
		!authenticated
			? t('Connecting…')
			: measuringAssets
				? t('Loading assets…')
				: t('Initializing game…'),
	);
	$effect(() => {
		if (!launchReady || connectionError || preparation >= 1) return;
		const error = authenticated
			? 'Could not load the game resources.'
			: 'Could not reach the game service. Reload to check your round.';
		const timeout = window.setTimeout(() => (connectionError = error), 30000);
		return () => window.clearTimeout(timeout);
	});
	onMount(() => {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		studioIntro = !reduced && !stateUrlDerived.replay();
		startupChecked = true;
		void initialize();
	});

	async function initialize() {
		const params = new URLSearchParams(window.location.search);
		local =
			['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) &&
			!params.has('rgs_url') &&
			!params.has('sessionID') &&
			!stateUrlDerived.replay();
		try {
			if (local) (await import('../game/mockRgs')).initMockRgs();
			if (stateUrlDerived.replay()) {
				stateBet.currency = normalizeCurrency(
					stateUrlDerived.currency(),
					stateUrlDerived.social() ? 'XSC' : 'USD',
				);
			}
			launchReady = true;
		} catch {
			connectionError = 'Could not start the local game.';
		}
	}

	$effect(() => {
		const locale = practiceLocale();
		stateI18nDerived.init(locale, practiceMessages());
		document.documentElement.lang = locale;
	});
</script>

<GlobalStyle>
	{#if launchReady && !connectionError}
		<Authenticate
			strict
			allowLocal={local}
			language={practiceLocale()}
			onError={(message) => (connectionError = message)}
			onAuthenticated={({ config, round }) => {
				storeModeCosts(config?.gameModes ?? config?.betModes);
				initBetModes(config?.gameModes);
				if (round?.active) studioIntro = false;
				else stateBet.activeBetModeKey = 'base';
			}}
		>
			<Game
				oninitialize={() => (authenticated = true)}
				allowEnter={!studioIntro && !connectionError}
				onprogress={(value) => (preparation = value)}
				onloaderror={() => (connectionError = 'Could not load the game resources.')}
			/>
		</Authenticate>
	{/if}
</GlobalStyle>

{#if startupChecked && !studioIntro && connectionError}
	<section class="clubhouse-loading failure" role="alert">
		<img src={branding.logo} alt={branding.title} />
		<p>{t(connectionError)}</p>
		<button onclick={() => window.location.reload()}>{t('RELOAD')}</button>
	</section>
{:else if startupChecked && !studioIntro && preparation < 1}
	<div class="clubhouse-loading" aria-label={t('Loading {name}', { name: branding.title })}>
		<img src={branding.logo} alt={branding.title} />
		<div
			class="progress"
			class:indeterminate={!measuringAssets}
			role="progressbar"
			aria-label={loadingLabel}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={measuringAssets ? Math.floor(stateApp.loadingProgress) : undefined}
		>
			<span style:width={measuringAssets ? `${stateApp.loadingProgress}%` : '38%'}></span>
		</div>
		<p class="loading-status" role="status">{loadingLabel}</p>
	</div>
{/if}

{#if studioIntro}
	{#if riveTestBuild}
		<StudioIntroRive ondone={() => (studioIntro = false)} />
	{:else}
		<StudioIntroAuthored ondone={() => (studioIntro = false)} />
	{/if}
{/if}

{@render props.children()}

<style>
	.clubhouse-loading {
		position: fixed;
		inset: 0;
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 18px;
		background: radial-gradient(ellipse at 50% 45%, #396037, #14291e 67%, #101b15);
		z-index: 54;
		pointer-events: none;
	}
	.clubhouse-loading img {
		width: min(76vw, 490px, 112dvh);
		max-height: 60dvh;
		object-fit: contain;
		animation: game-mark-in 410ms cubic-bezier(0.18, 0.8, 0.32, 1) both;
	}
	.failure {
		color: white;
		font: 600 15px system-ui;
		padding: 12px;
		text-align: center;
		pointer-events: auto;
	}
	.failure p {
		margin: 0;
	}
	.failure img {
		max-height: 45dvh;
		object-fit: contain;
	}
	.failure button {
		min-height: 44px;
		padding: 0 16px;
		font: inherit;
		cursor: pointer;
	}

	.progress {
		box-sizing: border-box;
		width: min(48vw, 272px);
		height: 7px;
		overflow: hidden;
		border: 1px solid #cba565;
		border-radius: 100px;
		background: #173b2c;
		box-shadow: inset 0 1px 2px #121e12;
	}
	.progress span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(#f6df99, #ba8c42);
		transition: width 150ms ease-out;
	}
	.loading-status {
		margin: -6px 0 0;
		color: #fff5d8;
		font:
			650 13px system-ui,
			sans-serif;
	}
	.indeterminate span {
		animation: connecting 1.15s ease-in-out infinite alternate;
	}
	@keyframes connecting {
		from {
			transform: translateX(-45%);
		}
		to {
			transform: translateX(206%);
		}
	}
	@keyframes game-mark-in {
		from {
			transform: translateY(3px) scale(0.97);
			opacity: 0;
		}
		to {
			transform: translateY(0) scale(1);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.clubhouse-loading img {
			animation: none;
		}
		.progress span {
			transition: none;
			animation: none;
		}
	}
</style>
