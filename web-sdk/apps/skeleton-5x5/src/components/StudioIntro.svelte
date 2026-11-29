<script lang="ts">
	import { branding } from '../game/branding';
	import { t } from '../i18n/practiceI18n';
</script>

<div
	class="studio-intro clubhouse-loading"
	role="status"
	aria-label={t('Loading {name}', { name: branding.title })}
>
	<div class="mark" aria-hidden="true">
		<div class="parts">
			<div class="reveal first"><img src={branding.studio.logo} alt="" class="beer" /></div>
			<div class="reveal second"><img src={branding.studio.logo} alt="" class="wego" /></div>
			<img src={branding.studio.logo} alt="" class="mug" />
		</div>
		<img src={branding.studio.logo} alt="" class="complete" />
	</div>
</div>

<style>
	.studio-intro {
		position: fixed;
		inset: 0;
		z-index: 54;
		display: grid;
		place-items: center;
		background: #101413;
		animation: fade 180ms ease 1610ms both;
	}
	.mark {
		width: min(75vw, 535px, 120dvh);
		aspect-ratio: 1671 / 941;
		position: relative;
	}
	.parts {
		position: absolute;
		inset: 0;
		animation: complete 1ms step-end 1410ms reverse both;
	}
	.reveal,
	img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	img {
		display: block;
	}
	.first {
		animation: reveal 520ms cubic-bezier(0.35, 0.02, 0.28, 1) both;
	}
	.second {
		animation: reveal 520ms cubic-bezier(0.35, 0.02, 0.28, 1) 460ms both;
	}
	/* Paths pass between the existing strokes in the supplied master. */
	.beer {
		clip-path: polygon(0 0, 63% 0, 63% 36%, 62.6% 57%, 59% 59%, 39% 59.6%, 30% 59%, 0 60.4%);
	}
	.wego {
		clip-path: polygon(
			0 60.4%,
			30% 59%,
			39% 59.6%,
			59% 59%,
			62.6% 57%,
			61.5% 74%,
			60.6% 86%,
			63% 94%,
			63% 100%,
			0 100%
		);
	}
	.mug {
		clip-path: polygon(
			63% 0,
			100% 0,
			100% 100%,
			63% 100%,
			63% 94%,
			60.6% 86%,
			61.5% 74%,
			62.6% 57%,
			63% 36%
		);
		transform-origin: 77% 56%;
		animation: settle 640ms cubic-bezier(0.2, 0.72, 0.28, 1) 770ms both;
	}
	.complete {
		opacity: 0;
		animation: complete 1ms step-end 1410ms both;
	}
	@keyframes reveal {
		from {
			clip-path: inset(0 100% 0 0);
		}
		to {
			clip-path: inset(0);
		}
	}
	@keyframes settle {
		0% {
			opacity: 0;
			transform: rotate(-5deg) translateY(3%);
		}
		60% {
			opacity: 1;
			transform: rotate(1.4deg);
		}
		100% {
			opacity: 1;
			transform: rotate(0);
		}
	}
	@keyframes complete {
		to {
			opacity: 1;
		}
	}
	@keyframes fade {
		to {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.studio-intro,
		.complete {
			animation: none;
		}
		.reveal,
		.mug {
			display: none;
		}
		.complete {
			opacity: 1;
		}
	}
</style>
