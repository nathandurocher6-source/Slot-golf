import type { PIXI } from 'pixi-svelte';
import { DISPENSER_ART, dispenserArtPoint } from './dispenserArt';
import {
	burstParticle,
	burstPose,
	clampUnit,
	dispenserFlight,
	lensBallPose,
	makeBallPose,
	makeBurstPose,
	noise,
	SHATTER,
	type EntryPath,
} from './shatteredPractice';

type Placement = { left: number; top: number; width: number; height: number };
type Dispenser = {
	cracked: PIXI.Texture;
	broken: PIXI.Texture;
	lid: PIXI.Texture;
	place: Placement;
};

export function createDispenserPanic(
	pixi: typeof PIXI,
	ballTexture: PIXI.Texture,
	closeBallTexture: PIXI.Texture,
	glassAtlas: PIXI.Texture,
	path: EntryPath,
	screen: { width: number; height: number; floor: number },
	dispenser?: Dispenser,
) {
	const { width, height, floor } = screen;
	const compact = !dispenser;
	const layer = new pixi.Container({ label: 'Dispenser Panic transition', eventMode: 'none' });
	const ball = new pixi.Sprite({ texture: ballTexture, label: 'Incoming golf ball', anchor: 0.5 });
	const wake = Array.from(
		{ length: 3 },
		() => new pixi.Sprite({ texture: ballTexture, anchor: 0.5 }),
	);
	const aim = makeBallPose();
	const pose = makeBurstPose();
	const body = new pixi.Container({ eventMode: 'none' });
	const fragments = new pixi.Container({ label: 'Dome glass fragments' });
	const scattered = new pixi.Container({ label: 'Dispenser golf balls' });
	const front = new pixi.Container({ label: 'Projection towards camera' });
	const lensBall = new pixi.Sprite({
		texture: closeBallTexture,
		anchor: 0.5,
		label: 'Golf ball crossing the lens',
	});
	const fissures = new pixi.Graphics({ label: 'Fracture at the point of impact' });
	layer.addChild(body, ...wake, ball, fissures, fragments, scattered, front, lensBall);
	let origin = path.impact;
	let cracked: PIXI.Mesh | undefined;
	let crackMesh: PIXI.MeshGeometry | undefined;
	let crackPositions: Float32Array | undefined;
	let broken: PIXI.Sprite | undefined;
	let lid: PIXI.Sprite | undefined;
	let lidWidth = 0;
	let lidX = 0;
	let lidY = 0;

	if (dispenser) {
		const { place } = dispenser;
		const options = { x: place.left, y: place.top, width: place.width, height: place.height };
		const rim = options.height * 0.46;
		crackPositions = new Float32Array([
			0,
			0,
			options.width,
			0,
			0,
			rim,
			options.width,
			rim,
			0,
			options.height,
			options.width,
			options.height,
		]);
		crackMesh = new pixi.MeshGeometry({
			positions: crackPositions,
			uvs: new Float32Array([0, 0, 1, 0, 0, 0.46, 1, 0.46, 0, 1, 1, 1]),
			indices: new Uint32Array([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]),
		});
		cracked = new pixi.Mesh({
			texture: dispenser.cracked,
			geometry: crackMesh,
			x: options.x,
			y: options.y,
			label: 'Dome cracks',
		});
		broken = new pixi.Sprite({
			...options,
			texture: dispenser.broken,
			label: 'Intact Beer We Go base',
		});
		lid = new pixi.Sprite({ texture: dispenser.lid, anchor: 0.5, label: 'Dislodged gold lid' });
		lidWidth = place.width * 0.57;
		lid.width = lidWidth;
		lid.height = (lidWidth * dispenser.lid.height) / dispenser.lid.width;
		lidX = place.left + 0.5 * place.width;
		lidY = place.top + 0.11 * place.height;
		const nozzle = dispenserArtPoint(DISPENSER_ART.sourceWidth * 0.5, 550);
		origin = { x: place.left + nozzle.x * place.width, y: place.top + nozzle.y * place.height };
		body.addChild(cracked, broken, lid);
	}

	const unit = Math.min(width, height);
	const impactRadius = dispenser ? dispenser.place.width * 0.23 : unit * 0.115;
	fissures.position.set(path.impact.x, path.impact.y);
	// Fine irregular rays emerge through the highlights in the cracked PNG.
	for (let i = 0; i < 7; i++) {
		const angle = i * 0.45 + noise(i + 195) * 0.24 - 1.49 + (compact ? Math.PI : 0);
		const r = impactRadius * (0.32 + noise(i + 197) * 0.68);
		const x = Math.cos(angle) * r;
		const y = Math.sin(angle) * r;
		const kink = (noise(i + 200) - 0.5) * 0.28;
		fissures
			.moveTo(0, 0)
			.lineTo(x * 0.43 - y * kink, y * 0.46 + x * kink)
			.lineTo(x, y);
	}
	fissures.stroke({ color: 0xe9f7f8, width: Math.max(0.7, unit * 0.0014), alpha: 0.64 });
	const atlasCell = glassAtlas.width / 4;
	const glassTextures = Array.from(
		{ length: 16 },
		(_, i) =>
			new pixi.Texture({
				source: glassAtlas.source,
				frame: new pixi.Rectangle(
					(i % 4) * atlasCell,
					Math.floor(i / 4) * atlasCell,
					atlasCell,
					atlasCell,
				),
			}),
	);
	const glassCount = compact ? (unit < 300 ? 56 : 92) : 184;
	const ballCount = (compact ? (unit < 300 ? 40 : 64) : 120) - 1;
	const aspect = ballTexture.height / ballTexture.width;
	const glass = Array.from({ length: glassCount }, (_, index) => {
		const piece = new pixi.Sprite({
			texture: glassTextures[index % 16],
			anchor: 0.5,
			label: 'Glass fragment',
		});
		const motion = burstParticle(index, width, height, origin, compact, true, floor);
		motion.x += (noise(240 + index) - 0.5) * unit * 0.074;
		motion.y -= noise(268 + index) * unit * 0.082;
		motion.scale = unit * (0.008 + noise(index + 144) ** 2 * (motion.near ? 0.012 : 0.088));
		motion.vx *= 0.45 + noise(index + 301) * 0.8;
		motion.vy *= 0.45 + noise(index + 309) * 0.95;
		motion.duration = (0.79 + noise(380 + index) * 0.2) * SHATTER.fall - motion.delay;
		(motion.near ? front : fragments).addChild(piece);
		return { piece, motion, flip: noise(index + 420) * 6.28 };
	});
	const balls = Array.from({ length: ballCount }, (_, index) => {
		const motion = burstParticle(index, width, height, origin, compact, false, floor);
		const texture = motion.near ? closeBallTexture : ballTexture;
		const piece = new pixi.Sprite({ texture, anchor: 0.5, label: 'Projected golf ball' });
		motion.x += (noise(190 + index) - 0.5) * unit * 0.092;
		motion.y += (noise(222 + index) - 0.5) * unit * 0.098;
		motion.scale *= 0.55 + noise(index + 87) * 0.61;
		motion.vx *= 0.4 + noise(index + 267) * 0.98;
		motion.vy *= 0.31 + noise(index + 288) * 0.98;
		if (motion.near) {
			motion.duration += 235;
			motion.scale *= 1.16 + noise(index + 776) * 0.68;
		}
		(motion.near ? front : scattered).addChild(piece);
		return { piece, motion, ratio: texture.height / texture.width };
	});

	function paint(piece: PIXI.Sprite, ratio: number) {
		const radius = pose.scale * Math.max(1, ratio) * 0.74;
		piece.visible =
			pose.alpha > 0 &&
			pose.x > -radius &&
			pose.x < width + radius &&
			pose.y > -radius &&
			pose.y < height + radius;
		if (!piece.visible) return;
		piece.position.set(pose.x, pose.y);
		piece.width = pose.scale;
		piece.height = pose.scale * ratio;
		piece.rotation = pose.rotation;
		piece.alpha = pose.alpha;
	}

	return {
		layer,
		draw(time: number) {
			const launch = compact ? SHATTER.compactStart : SHATTER.strike;
			ball.visible = time >= launch && time < SHATTER.impact;
			for (let i = 0; i < wake.length; i++) {
				const ghost = wake[i];
				const earlier = time - (wake.length - i) * 10;
				ghost.visible = ball.visible && earlier >= launch;
				if (!ghost.visible) continue;
				dispenserFlight(earlier, path, compact, aim);
				ghost.position.set(aim.x, aim.y);
				ghost.width = aim.size * (0.72 + i * 0.06);
				ghost.height = ghost.width * aspect;
				ghost.alpha = 0.05 + i * 0.1;
			}
			if (ball.visible) {
				dispenserFlight(time, path, compact, aim);
				ball.position.set(aim.x, aim.y);
				ball.width = aim.size;
				ball.height = aim.size * aspect;
				ball.rotation = (time - launch) * 0.013;
			}
			const age = time - SHATTER.fracture;
			const collision = time - SHATTER.impact;
			fissures.visible = collision >= 0 && age < 25;
			if (fissures.visible) {
				fissures.scale.set(0.64 + clampUnit(collision / 87) * 0.36);
				fissures.alpha = 0.62 * (1 - clampUnit((collision - 38) / 160));
			}
			if (cracked && crackPositions && crackMesh && broken && lid && dispenser) {
				cracked.visible = collision >= 0 && age < 0;
				if (cracked.visible) {
					const recoil =
						Math.sin(collision / 25) * Math.exp(-collision / 72) * dispenser.place.width * 0.043;
					crackPositions[0] = recoil;
					crackPositions[2] = dispenser.place.width + recoil;
					crackMesh.getBuffer('aPosition').update();
				}
				broken.visible = age >= 0 && time < SHATTER.restore;
				const lidTravel = clampUnit(age / 1130);
				lid.visible = age >= 0 && lidTravel < 1;
				if (lid.visible) {
					lid.position.set(
						lidX - lidTravel * width * 0.32,
						lidY + height * (1.65 * lidTravel ** 2 - 1.28 * lidTravel),
					);
					lid.width = lidWidth * (1 + lidTravel * 0.75);
					lid.height =
						((lid.width * dispenser.lid.height) / dispenser.lid.width) *
						(0.44 + Math.abs(Math.cos(lidTravel * 7.3)) * 0.56);
					lid.rotation = -lidTravel * 3.75;
					lid.alpha = 1 - clampUnit((lidTravel - 0.81) / 0.19);
				}
			}
			fragments.visible = scattered.visible = front.visible = age >= 0;
			lensBall.visible = false;
			if (age < 0) return;
			for (const { piece, motion, flip } of glass) {
				burstPose(age, motion, 1, pose);
				const face = Math.abs(Math.cos(flip + (age - motion.delay) * 0.013));
				pose.alpha *= 0.52 + face * 0.48;
				paint(piece, 1);
				if (piece.visible) piece.width *= 0.18 + face * 0.82;
			}
			for (const { piece, motion, ratio } of balls) {
				burstPose(age, motion, 1, pose);
				paint(piece, ratio);
			}
			lensBallPose(time, width, height, origin, pose);
			paint(lensBall, closeBallTexture.height / closeBallTexture.width);
		},
		destroy() {
			layer.destroy({ children: true });
			crackMesh?.destroy();
			for (const texture of glassTextures) texture.destroy(false);
		},
	};
}
