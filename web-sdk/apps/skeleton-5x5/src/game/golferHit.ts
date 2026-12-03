import { PIXI } from 'pixi-svelte';
import motion from './mascotMotion.json';
import { motionAssetUrl, sampleMotion, type MotionTracks } from './authoredMotion';
import { HIT_END_MS } from './hitSoftTiming';

type Art = (typeof motion.layers)[number];
const images = motion.layers.flatMap((layer) => (layer.file ? [layer.file] : []));
const hitTracks: MotionTracks = motion.animations.HIT_FINAL.tracks;
// In the two unscaled, pivot-relative PNGs this is the same point on the handle.
const clubGrip = { x: 61, y: 474 };
const rightGrip = { x: 503.250167, y: 1051.1478 };
let pending: Promise<PIXI.Texture[]> | undefined;

export function loadGolferHit() {
	return (pending ??= Promise.all(
		images.map((file) => PIXI.Assets.load<PIXI.Texture>(motionAssetUrl(file))),
	).catch((error) => {
		pending = undefined;
		throw error;
	}));
}

export function createGolferHit(textures: PIXI.Texture[]) {
	const group = new PIXI.Container({ label: 'Golfer rig', eventMode: 'none', visible: false });
	const parents = new Map<string, PIXI.Container>();
	const layerByFile = new Map(images.map((file, i) => [file, textures[i]]));
	const parent = (id: string | null) => (id && parents.get(id)) || group;
	const fitted = motion.layers.map((art) => {
		const texture = art.file && layerByFile.get(art.file);
		const skin = art.mesh;
		const positions = skin && new Float32Array(skin.positions);
		const geometry =
			skin &&
			new PIXI.MeshGeometry({
				positions,
				uvs: new Float32Array(skin.uvs),
				indices: new Uint32Array(skin.indices),
			});
		const image =
			texture &&
			(geometry
				? new PIXI.Mesh({ texture, geometry })
				: new PIXI.Sprite({ texture, anchor: { x: art.origin[0], y: art.origin[1] } }));
		const node = image || new PIXI.Container();
		node.label = art.name;
		node.position.set(art.x, art.y);
		node.scale.set(art.scale[0], art.scale[1]);
		node.rotation = art.rotation;
		parent(art.parent).addChild(node);
		parents.set(art.id, node);
		const animatedVertices = skin?.ids.flatMap((id, i) => (hitTracks[id] ? [{ id, i }] : []));
		return { art, node, image, geometry, positions, animatedVertices };
	});

	const masks = new Map(
		motion.masks.map((path) => {
			const points = path.points.map(([x, y, radius]) => ({ x, y, radius }));
			const shape = new PIXI.Graphics().roundShape(points, 0).fill(0xffffff);
			shape.position.set(path.x, path.y);
			shape.eventMode = 'none';
			parent(path.parent).addChild(shape);
			return [path.id, shape] as const;
		}),
	);
	for (const { art, node } of fitted) {
		if (art.clip) node.mask = masks.get(art.clip) ?? null;
	}

	const upper = parents.get('0:1000')!;
	const club = parents.get('0:3')!;
	const rightArm = parents.get('0:5')!;
	const lids = parents.get('0:1002')!;
	const gaze = parents.get('0:1007')!;
	const ballGaze = motion.animations.LOOK_BALL.tracks;
	const ballGazeX = sampleMotion(ballGaze, '0:1007', 'x', 0, gaze.x);
	const ballGazeY = sampleMotion(ballGaze, '0:1007', 'y', 0, gaze.y);
	const swingLayers = fitted.filter(
		({ art, animatedVertices }) =>
			(art.id !== '0:1000' && hitTracks[art.id]) || animatedVertices?.length,
	);
	let lastHitFrame = -1;

	function move(node: PIXI.Container, tracks: MotionTracks, frame: number, fallback: Art) {
		const id = fallback.id;
		node.position.set(
			sampleMotion(tracks, id, 'x', frame, fallback.x),
			sampleMotion(tracks, id, 'y', frame, fallback.y),
		);
		node.rotation = sampleMotion(tracks, id, 'rotation', frame, fallback.rotation);
	}

	function pose(phase: number, hitTime: number) {
		const { BLINK, LOOK, IDLE_LIFE, HIT_FINAL } = motion.animations;
		const hitting = hitTime >= 0;
		group.label = hitting ? 'HIT_FINAL' : 'Golfer rig';
		const faceFrame = ((phase * BLINK.fps) / 1000) % BLINK.duration;
		const lookFrame = ((phase * LOOK.fps) / 1000) % LOOK.duration;
		// Blend the idle group offsets out and back in without altering any hit key.
		const blend = hitting ? 1 - Math.min(1, hitTime / 100, (HIT_END_MS - hitTime) / 115) : 1;
		lids.y = sampleMotion(BLINK.tracks, '0:1002', 'y', faceFrame, -36);
		gaze.position.set(
			ballGazeX +
				(sampleMotion(LOOK.tracks, '0:1007', 'x', lookFrame, ballGazeX) - ballGazeX) * blend,
			ballGazeY +
				(sampleMotion(LOOK.tracks, '0:1007', 'y', lookFrame, ballGazeY) - ballGazeY) * blend,
		);

		const idleFrame = ((phase * IDLE_LIFE.fps) / 1000) % IDLE_LIFE.duration;
		upper.y = blend * sampleMotion(IDLE_LIFE.tracks, '0:1000', 'y', idleFrame, 0);
		upper.rotation = blend * sampleMotion(IDLE_LIFE.tracks, '0:1000', 'rotation', idleFrame, 0);
		const frame = hitting ? (Math.min(HIT_END_MS, hitTime) * HIT_FINAL.fps) / 1000 : 0;
		if (lastHitFrame === frame) return;
		lastHitFrame = frame;
		for (const { art, node, geometry, positions, animatedVertices } of swingLayers) {
			move(node, hitTracks, frame, art);
			// Remove interpolation drift between the two independent arm tracks.
			// The driver and glove stay rigid; only the right arm follows the grip.
			let sleeveX = 0;
			let sleeveY = 0;
			if (node === rightArm) {
				const a = Math.cos(club.rotation);
				const b = Math.sin(club.rotation);
				const c = Math.cos(node.rotation);
				const d = Math.sin(node.rotation);
				const dx =
					club.x +
					clubGrip.x * club.scale.x * a -
					clubGrip.y * club.scale.y * b -
					(node.x + rightGrip.x * node.scale.x * c - rightGrip.y * node.scale.y * d);
				const dy =
					club.y +
					clubGrip.x * club.scale.x * b +
					clubGrip.y * club.scale.y * a -
					(node.y + rightGrip.x * node.scale.x * d + rightGrip.y * node.scale.y * c);
				node.position.set(node.x + dx, node.y + dy);
				sleeveX = (dx * c + dy * d) / node.scale.x;
				sleeveY = (-dx * d + dy * c) / node.scale.y;
			}
			if (!art.mesh || !positions || !geometry || !animatedVertices?.length) continue;
			for (const { id, i } of animatedVertices) {
				positions[2 * i] =
					sampleMotion(hitTracks, id, 'x', frame, art.mesh.positions[2 * i]) - sleeveX;
				positions[2 * i + 1] =
					sampleMotion(hitTracks, id, 'y', frame, art.mesh.positions[2 * i + 1]) - sleeveY;
			}
			geometry.getBuffer('aPosition').update();
		}
	}

	function tint(color: number) {
		for (const { image } of fitted) if (image) image.tint = color;
	}

	function destroy() {
		group.destroy({ children: true });
		for (const { geometry } of fitted) geometry?.destroy();
	}

	pose(0, -1);
	return { group, pose, tint, destroy };
}

export type GolferHit = ReturnType<typeof createGolferHit>;
