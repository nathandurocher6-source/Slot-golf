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
	import StudioIntro from '../components/StudioIntro.svelte';
	import { normalizeCurrency } from 'utils-shared/formatMoney';

	type Props = { children: Snippet };

	const props: Props = $props();

	setContext();

	let launchReady = $state(false);
	let local = $state(false);
	let connectionError = $state('');
	let studioIntro = $state(false);
	onMount(() => {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		studioIntro = !reduced && !stateUrlDerived.replay();
		const timer = studioIntro ? setTimeout(() => (studioIntro = false), 1790) : undefined;
		void initialize();
		return () => clearTimeout(timer);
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

<svelte:head>
	{#if studioIntro}<link rel="preload" as="image" href={branding.studio.logo} />{/if}
</svelte:head>

<GlobalStyle>
	{#if launchReady}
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
			<Game />
		</Authenticate>
	{/if}
</GlobalStyle>

{#if connectionError}
	<section class="clubhouse-loading failure" role="alert">
		<img src={branding.logo} alt={branding.title} />
		<p>{t(connectionError)}</p>
		<button onclick={() => window.location.reload()}>{t('RELOAD')}</button>
	</section>
{:else if studioIntro}
	<StudioIntro />
{:else if !stateApp.loaded}
	<div
		class="clubhouse-loading"
		role="status"
		aria-label={t('Loading {name}', { name: branding.title })}
	>
		{#if launchReady}<img src={branding.logo} alt={branding.title} />{/if}
		<span></span>
	</div>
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
		width: min(72vw, 420px, 93vh);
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

	.clubhouse-loading span {
		width: 66px;
		height: 4px;
		border-radius: 8px;
		background: #ffd465;
		transform-origin: left;
		animation: loading 1s ease-in-out infinite alternate;
	}
	@keyframes loading {
		from {
			transform: scaleX(0.26);
			opacity: 0.55;
		}
		to {
			transform: scaleX(1);
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.clubhouse-loading span {
			animation: none;
		}
	}
</style>
