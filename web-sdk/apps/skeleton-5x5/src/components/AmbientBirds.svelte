<script lang="ts">
	import { onDestroy } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { PIXI, getContextParent } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { getPracticeBackdrop } from '../game/practiceLayout';
	import { PRACTICE_PLANES } from '../game/practicePlanes';
	import { studioTexture } from '../game/studioVisuals';

	const {
		enabled = true,
		sunset,
		bonus = false,
	}: { enabled?: boolean; sunset: number; bonus?: boolean } = $props();
	const SETTINGS = {
		firstPass: 3700,
		pause: [2600, 7100],
		duration: [5300, 7200],
		maxBirds: 5,
		frameWidth: 32,
		frameHeight: 20,
		frameCount: 3,
	};

	const context = getContext();
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	const screen = $derived(context.stateLayoutDerived.canvasSizes());
	const atlas = studioTexture(context.stateApp.loadedAssets, 'practice-ambient-birds');
	const frames = Array.from(
		{ length: SETTINGS.frameCount },
		(_, index) =>
			new PIXI.Texture({
				source: atlas.source,
				frame: new PIXI.Rectangle(
					index * SETTINGS.frameWidth,
					0,
					SETTINGS.frameWidth,
					SETTINGS.frameHeight,
				),
			}),
	);
	const flock = new PIXI.Container({
		label: 'Ambient birds',
		zIndex: PRACTICE_PLANES.skyLife,
		visible: false,
	});
	const sprites = Array.from({ length: SETTINGS.maxBirds }, (_, index) => {
		const bird = new PIXI.Sprite({
			texture: frames[0],
			anchor: 0.5,
			label: `Ambient bird ${index + 1}`,
		});
		flock.addChild(bird);
		return bird;
	});
	const parent = getContextParent();
	const sky = new PIXI.Graphics({ label: 'Practice sky opening' });
	parent.addToParent(sky);
	parent.addToParent(flock);
	flock.mask = sky;
	const heights = new Float32Array(SETTINGS.maxBirds);
	const speeds = new Float32Array(SETTINGS.maxBirds);
	const depths = new Float32Array(SETTINGS.maxBirds);
	const wingRates = new Float32Array(SETTINGS.maxBirds);

	const backdrop = $derived.by(() => {
		// The two approved backdrops share the timber silhouette. Trace the sky
		// side of the sloped roof, with a slight margin over its sunlit edge.
		const source = studioTexture(context.stateApp.loadedAssets, 'background');
		const projection = getPracticeBackdrop(screen, source);
		const width = source.width * projection.scale;
		const height = source.height * projection.scale;
		const x = projection.x - width / 2;
		const y = projection.y - height / 2;
		return { x, y, width, height };
	});

	$effect(() => {
		const { x, y, width, height } = backdrop;
		sky
			.clear()
			.poly([
				x + width * 0.065,
				y,
				x + width,
				y,
				x + width,
				y + height * 0.365,
				x + width * 0.266,
				y + height * 0.365,
				x + width * 0.266,
				y + height * 0.208,
			])
			.fill(0xffffff);
	});

	const randomBetween = (min: number, max: number) => min + (max - min) * Math.random();
	const wingCycle = [0, 1, 2, 1];
	let inView = $state(true);
	let activeCount = 0;
	let delay: ReturnType<typeof setTimeout>;
	let duration = 0;
	let elapsed = 0;
	let flyRight = true;
	let flightY = 0;
	let flightCurve = 0;

	$effect(() => {
		flock.tint = sunset > 0.5 ? 0x45313d : 0x364b54;
	});

	$effect(() => {
		const app = context.stateApp.pixiApplication;
		if (!app) return;
		const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
		observer.observe(app.canvas);
		return () => observer.disconnect();
	});

	$effect(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || !enabled || reduced.current || !inView) return;
		const ticker = app.ticker;

		function stop() {
			clearTimeout(delay);
			ticker.remove(draw);
			flock.visible = false;
		}
		function schedule(wait: number) {
			if (!document.hidden) delay = setTimeout(launch, wait);
		}
		function launch() {
			activeCount = 2 + Math.floor(Math.random() * (SETTINGS.maxBirds - 1));
			flyRight = Math.random() < 0.55;
			flightY = randomBetween(0.095, 0.231);
			flightCurve = randomBetween(0.011, 0.034);
			duration = randomBetween(SETTINGS.duration[0], SETTINGS.duration[1]);
			elapsed = 0;
			for (let i = 0; i < sprites.length; i++) {
				sprites[i].visible = i < activeCount;
				sprites[i].alpha = randomBetween(0.44, 0.67);
				heights[i] = randomBetween(-0.014, 0.017);
				speeds[i] = randomBetween(0.94, 1.07);
				depths[i] = randomBetween(0.75, 1.06);
				wingRates[i] = randomBetween(104, 156);
			}
			flock.visible = true;
			ticker.add(draw);
		}
		function draw(tick: PIXI.Ticker) {
			elapsed += tick.deltaMS;
			if (elapsed >= duration) {
				stop();
				schedule(randomBetween(SETTINGS.pause[0], SETTINGS.pause[1]));
				return;
			}
			const progress = elapsed / duration;
			const direction = flyRight ? 1 : -1;
			const size = Math.min(18, Math.max(9, screen.width * 0.014));
			for (let i = 0; i < activeCount; i++) {
				const bird = sprites[i];
				const x =
					(progress + Math.sin(Math.PI * progress) * (speeds[i] - 1)) *
						(screen.width + 160 + i * size * 1.38) -
					52 -
					i * size * 1.38;
				bird.position.set(
					flyRight ? x : screen.width - x,
					screen.height * (flightY + heights[i] - flightCurve * Math.sin(Math.PI * progress)) +
						i * size * 0.34 +
						Math.sin(progress * 7 + i) * 2,
				);
				const scale = (size * depths[i] * (1 - i * 0.044)) / SETTINGS.frameWidth;
				bird.scale.set(scale * direction, scale);
				bird.rotation = direction * (0.055 - progress * 0.095);
				bird.texture =
					frames[wingCycle[Math.floor(elapsed / wingRates[i] + 2 * i) % wingCycle.length]];
			}
		}
		function visibilityChanged() {
			stop();
			schedule(SETTINGS.firstPass);
		}
		document.addEventListener('visibilitychange', visibilityChanged);
		schedule(SETTINGS.firstPass);
		return () => {
			stop();
			document.removeEventListener('visibilitychange', visibilityChanged);
		};
	});

	const BONUS_FLOCKS = 14;
	const BIRDS_PER_FLOCK = 7;
	const extraFlocks = Array.from({ length: BONUS_FLOCKS }, (_, index) => ({
		index,
		sprites: Array.from({ length: BIRDS_PER_FLOCK }, () => ({
			sprite: new PIXI.Sprite({ texture: frames[0], anchor: 0.5, visible: false }),
			height: 0,
			speed: 0,
			depth: 0,
			wingRate: 0,
			phase: 0,
		})),
		count: 0,
		elapsed: 0,
		duration: 0,
		direction: 1,
		lane: 0,
		curve: 0,
		slope: 0,
		drift: 0,
		depth: 1,
		appearance: 0,
	}));
	const extra = new PIXI.Container({
		label: 'Free Spins sky flocks',
		zIndex: PRACTICE_PLANES.skyLife,
		tint: 0x45313d,
	});
	parent.addToParent(extra);
	extra.mask = sky;
	for (const group of extraFlocks) {
		for (const bird of group.sprites) extra.addChild(bird.sprite);
	}

	$effect(() => {
		const app = context.stateApp.pixiApplication;
		if (!app || !enabled || reduced.current || !inView) return;
		let running = false;
		let elapsed = 0;
		let nextPass = 0;
		let launchCount = 0;
		function visibleFlockLimit() {
			if (screen.width < 600 || screen.height < 420) return 5;
			if (screen.width < 950 || screen.height < 500) return 9;
			return BONUS_FLOCKS;
		}

		function clear() {
			for (const group of extraFlocks) {
				group.count = 0;
				for (const bird of group.sprites) bird.sprite.visible = false;
			}
			elapsed = nextPass = launchCount = 0;
		}

		function launch(group: (typeof extraFlocks)[number], compact: boolean, initial: boolean) {
			// Distance tiers use the same silhouettes. The closest birds are
			// fewer, quicker and do wider banking turns.
			const tier = group.index % 5;
			group.depth = tier < 2 ? 0.68 : tier < 4 ? 0.92 : 1.16;
			group.count =
				group.index % 7 === 5 || (compact && group.index === 4)
					? 1
					: Math.floor(randomBetween(compact ? 4 : 6, compact ? 7 : 8));
			group.duration = randomBetween(6500, 10400) / group.depth;
			group.elapsed = initial ? group.duration * randomBetween(0.13, 0.52) : 0;
			group.appearance = 0;
			group.direction = Math.random() < 0.5 ? 1 : -1;
			// Spread early groups over several heights so the first wave
			// occupies the whole sky as the sunset appears.
			group.lane = 0.15 + ((group.index * 5) % 13) * 0.052 + randomBetween(-0.02, 0.02);
			group.slope = randomBetween(-0.26, 0.26);
			group.curve = randomBetween(-0.18, 0.18);
			group.drift = tier === 4 || group.count === 1 ? randomBetween(0.07, 0.13) : 0.025;
			for (let i = 0; i < group.count; i++) {
				const bird = group.sprites[i];
				bird.height = randomBetween(-0.05, 0.05);
				bird.speed = randomBetween(0.89, 1.1);
				bird.depth = randomBetween(0.83, 1.17);
				bird.wingRate = randomBetween(96, 166);
				bird.phase = randomBetween(0, 4);
			}
		}

		function draw(tick: PIXI.Ticker) {
			const dt = Math.min(tick.deltaMS, 50);
			elapsed += dt;
			const slots = visibleFlockLimit();
			if (bonus && nextPass <= elapsed) {
				const initial = launchCount < slots;
				for (let i = 0; i < slots; i++) {
					const group = extraFlocks[i];
					if (group.count) continue;
					launch(group, slots < BONUS_FLOCKS, initial);
					launchCount++;
					break;
				}
				nextPass = elapsed + (initial ? 110 : randomBetween(330, 620));
			}
			let inFlight = false;
			const { width, height } = screen;
			const size = Math.min(18, Math.max(9, width * 0.013));
			const skyTop = Math.max(0, backdrop.y);
			const skyBottom = Math.min(height * 0.23, backdrop.y + backdrop.height * 0.365);
			const flightHeight = Math.max(0, skyBottom - skyTop);
			for (const group of extraFlocks) {
				if (!group.count) continue;
				group.elapsed += dt;
				group.appearance = Math.min(1, group.appearance + dt / 630);
				const progress = group.elapsed / group.duration;
				if (progress >= 1) {
					for (let i = 0; i < group.count; i++) group.sprites[i].sprite.visible = false;
					group.count = 0;
					continue;
				}
				inFlight = true;
				const wave = Math.sin(progress * Math.PI);
				const bank = Math.sin(progress * Math.PI * 3);
				const fade = group.appearance * Math.min(1, (1 - progress) * 8);
				for (let i = 0; i < group.count; i++) {
					const bird = group.sprites[i];
					const spread = (i - (group.count - 1) / 2) * size * (0.9 + bird.depth * 0.32);
					const along =
						progress * (width + 124) -
						62 +
						wave * ((bird.speed - 1) * width + spread) +
						bank * wave * width * group.drift;
					const x = group.direction > 0 ? along : width - along;
					const y =
						skyTop +
						flightHeight *
							(group.lane +
								bird.height +
								(progress - 0.5) * group.slope +
								wave * group.curve +
								bank * group.drift * 0.32) +
						i * size * 0.21;
					// Skip texture and transform writes while the sprite is
					// outside the visible sky. The shared mask clips its edges.
					const roofEdge =
						backdrop.x +
						backdrop.width *
							(0.065 +
								0.201 * Math.min(1, Math.max(0, (y - backdrop.y) / (backdrop.height * 0.208))));
					bird.sprite.visible =
						x > Math.max(-size, roofEdge - size) &&
						x < width + size &&
						y > skyTop - size &&
						y < skyBottom + size;
					if (!bird.sprite.visible) continue;
					bird.sprite.position.set(x, y);
					const scale = (size * group.depth * bird.depth) / SETTINGS.frameWidth;
					bird.sprite.scale.set(scale * group.direction, scale);
					bird.sprite.alpha = (0.47 + group.depth * 0.16) * fade;
					bird.sprite.rotation = group.direction * (group.slope * 0.4 + bank * 0.11);
					const frame =
						frames[
							wingCycle[Math.floor(group.elapsed / bird.wingRate + bird.phase) % wingCycle.length]
						];
					if (bird.sprite.texture !== frame) bird.sprite.texture = frame;
				}
			}
			if (!bonus && !inFlight) stop();
		}

		function stop() {
			app?.ticker.remove(draw);
			running = false;
		}
		function sync() {
			if (document.hidden) {
				stop();
				clear();
			} else if (bonus && !running) {
				clear();
				app?.ticker.add(draw);
				running = true;
			}
		}
		// Track the mode without tearing down birds still crossing the sky.
		$effect(() => sync());
		document.addEventListener('visibilitychange', sync);
		return () => {
			stop();
			clear();
			document.removeEventListener('visibilitychange', sync);
		};
	});

	onDestroy(() => {
		for (const child of [...extra.children, ...flock.children]) child.destroy();
		for (const frame of frames) frame.destroy(false);
	});
</script>
