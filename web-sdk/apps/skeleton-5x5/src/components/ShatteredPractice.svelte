<script lang="ts">
	import { onMount } from 'svelte';
	import { stateBet } from 'state-shared';
	import { PIXI } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { DISPENSER_ART, dispenserArtPoint } from '../game/dispenserArt';
	import { getDispenserPlacement, getPracticeLayout } from '../game/practiceLayout';
	import { getStationGeometry } from '../game/golferStation';
	import { createDispenserPanic } from '../game/practiceGlass';
	import { dispenserEntryClock, SHATTER, type EntryPath } from '../game/shatteredPractice';
	import { studioTexture } from '../game/studioVisuals';

	const {
		onFrame,
		onReveal,
		onComplete,
	}: {
		onFrame: (time: number, startedAt: number) => void;
		onReveal: (duration: number) => void;
		onComplete: () => void;
	} = $props();
	const { stateApp, stateLayoutDerived } = getContext();

	let canvas: HTMLCanvasElement;
	onMount(() => {
		const app = stateApp.pixiApplication;
		if (!app || document.hidden) {
			onReveal(0);
			onComplete();
			return;
		}

		const overlay = new PIXI.Application();
		let disposed = false;
		let stop: (() => void) | undefined;
		const deadline = window.setTimeout(() => {
			if (!stop && !disposed) {
				onReveal(0);
				onComplete();
			}
		}, 6000);
		void overlay
			.init({
				canvas,
				width: app.renderer.screen.width,
				height: app.renderer.screen.height,
				resolution: Math.min(1.25, app.renderer.resolution),
				preference: 'webgl',
				antialias: false,
				powerPreference: 'high-performance',
				backgroundAlpha: 0,
				autoStart: false,
			})
			.then(() => {
				if (disposed) overlay.destroy();
				else stop = play(app, overlay);
			})
			.catch(() => {
				if (overlay.renderer) overlay.destroy();
				if (!disposed) {
					onReveal(0);
					onComplete();
				}
			});
		return () => {
			disposed = true;
			window.clearTimeout(deadline);
			stop?.();
		};
	});

	function play(app: PIXI.Application, overlay: PIXI.Application) {
		const { renderer, ticker } = app;
		const { width, height } = renderer.screen;
		const layout = getPracticeLayout(stateLayoutDerived.canvasSizes());
		const assets = stateApp.loadedAssets;
		const ballTexture = studioTexture(assets, 'golf-ball');
		const unit = Math.min(width, height);
		const compact = !layout.showDecor || !assets['golfer-address'] || !assets['ball-dispenser'];
		const path: EntryPath = {
			start: { x: width * 1.11, y: height * 0.59 },
			impact: { x: width * 0.99, y: height * 0.42 },
			startSize: unit * 0.044,
			endSize: unit * 0.037,
		};
		const place = getDispenserPlacement(layout);
		if (!compact) {
			const station = getStationGeometry(
				studioTexture(assets, 'golfer-address'),
				ballTexture,
				studioTexture(assets, 'tee-socket'),
				studioTexture(assets, 'retractable-tee'),
			);
			const scale = station.scale(
				layout.golfer.right - layout.golfer.left,
				layout.golfer.maxHeight,
			);
			const floor = layout.floor - layout.platformHeight * 0.18;
			path.start.x = layout.golfer.left + station.socketCenter.x * scale;
			path.start.y = floor + station.ballCenter * scale;
			path.startSize = station.ballWidth * scale;
			path.endSize = Math.min(path.startSize * 0.94, place.width * 0.17);
			const impact = dispenserArtPoint(DISPENSER_ART.domeImpactX, DISPENSER_ART.domeImpactY);
			path.impact.x = place.left + place.width * impact.x;
			path.impact.y = place.top + place.height * impact.y;
		}
		const duration = stateBet.isTurbo ? SHATTER.turboDuration : 1;
		const clock = dispenserEntryClock(compact, duration);
		const startedAt = performance.now();
		let ended = false;
		let revealed = false;
		const effects = createDispenserPanic(
			PIXI,
			ballTexture,
			studioTexture(assets, 'golf-ball-close'),
			studioTexture(assets, 'dispenser-glass'),
			path,
			{ width, height, floor: layout.floor },
			compact
				? undefined
				: {
						cracked: studioTexture(assets, 'dispenser-cracked'),
						broken: studioTexture(assets, 'dispenser-broken'),
						lid: studioTexture(assets, 'dispenser-lid'),
						place,
					},
		);
		effects.draw(clock.start);
		overlay.stage.addChild(effects.layer);
		overlay.render();
		const guard = window.setTimeout(finish, clock.total + 650);

		function dispose() {
			window.clearTimeout(guard);
			document.removeEventListener('visibilitychange', skipHidden);
			ticker.remove(draw);
			effects.destroy();
			overlay.destroy();
		}

		function finish() {
			if (ended) return;
			ended = true;
			onReveal(0);
			dispose();
			onComplete();
		}

		function skipHidden() {
			if (document.hidden) finish();
		}

		function draw() {
			if (renderer.screen.width !== width || renderer.screen.height !== height) {
				finish();
				return;
			}
			const time = clock.time(performance.now() - startedAt);
			if (time >= SHATTER.finish) {
				finish();
				return;
			}
			const covered = !revealed && time >= SHATTER.reveal;
			effects.draw(covered ? SHATTER.reveal : time);
			overlay.render();
			if (covered) {
				revealed = true;
				onReveal(0);
			}
			onFrame(covered ? SHATTER.reveal : time, compact ? -1 : startedAt);
		}

		document.addEventListener('visibilitychange', skipHidden);
		onFrame(clock.start, compact ? -1 : startedAt);
		ticker.add(draw, undefined, PIXI.UPDATE_PRIORITY.HIGH + 1);
		return () => {
			if (ended) return;
			ended = true;
			dispose();
		};
	}
</script>

<canvas bind:this={canvas} class="dispenser-panic-layer" data-practice-transition aria-hidden="true"
></canvas>

<style>
	canvas {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		z-index: 51;
		pointer-events: none;
	}
</style>
