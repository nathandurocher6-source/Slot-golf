import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { sampleMotion } from '../src/game/authoredMotion.ts';
import { HIT_CONTACT_MS, HIT_END_MS } from '../src/game/hitSoftTiming.ts';

const source = (name) =>
	JSON.parse(readFileSync(new URL('../src/game/' + name + '.json', import.meta.url), 'utf8'));
const hit = source('hitSoft');
const intro = source('studioIntro');

test('HIT_SOFT keeps the original tempo, poses and planted lower body', () => {
	assert.equal((hit.duration * 1000) / hit.fps, HIT_END_MS);
	assert.ok((HIT_CONTACT_MS * hit.fps) / 1000 > 33 && (HIT_CONTACT_MS * hit.fps) / 1000 < 34);
	for (const layer of hit.layers) {
		for (const property of ['x', 'y', 'rotation']) {
			assert.equal(
				sampleMotion(hit.tracks, layer.id, property, 0, layer[property]),
				sampleMotion(hit.tracks, layer.id, property, hit.duration, layer[property]),
			);
		}
	}
	const leftArm = hit.layers.find((layer) => layer.file === 'arm_left_driver.png');
	assert.equal(sampleMotion(hit.tracks, leftArm.id, 'rotation', 33, 0), leftArm.rotation);
	assert.ok(
		Math.abs(sampleMotion(hit.tracks, leftArm.id, 'rotation', 54, 0) - leftArm.rotation) > 0.3,
	);
	const legs = hit.layers.find((layer) => layer.file === 'lower_body.png');
	assert.equal(sampleMotion(hit.tracks, legs.id, 'x', 48, legs.x), 563.56207);
});

test('the shoulder correction stays local and keeps its original cubic interpolation', () => {
	const rightArm = hit.layers.find((layer) => layer.file === 'arm_right.png');
	const affected = rightArm.mesh.ids.filter((id) => hit.tracks[id]);
	assert.deepEqual(new Set(affected), new Set(['0:457', '0:411', '0:423', '0:424']));
	assert.equal(sampleMotion(hit.tracks, '0:457', 'y', 33, 0), -268);
	const midpoint = sampleMotion(hit.tracks, '0:457', 'y', 33.5, 0);
	assert.ok(midpoint < -268 && midpoint > sampleMotion(hit.tracks, '0:457', 'y', 34, 0));
	assert.equal(sampleMotion(hit.tracks, '0:457', 'y', 104, 0), -268);
});

test('studio intro keeps the five layers, clip reveals and 3.5 second timeline', () => {
	assert.equal(intro.duration / intro.fps, 3.5);
	assert.equal(intro.layers.length, 5);
	assert.equal(intro.layers.filter((layer) => layer.mask).length, 3);
	assert.equal(sampleMotion(intro.tracks, intro.root.id, 'opacity', intro.duration, 1), 0);
});

test('HIT_FINAL preserves the arms and club while posing the torso and sleeve', () => {
	const mascot = source('mascotMotion');
	const hitFinal = mascot.animations.HIT_FINAL;
	const seam = new Set(['0:4', '0:457', '0:411', '0:423', '0:424']);
	for (const [id, tracks] of Object.entries(hit.tracks)) {
		if (!seam.has(id)) assert.deepEqual(hitFinal.tracks[id], tracks);
	}
	const torso = mascot.layers.findIndex((layer) => layer.file === 'torso-seam.png');
	const driver = mascot.layers.findIndex((layer) => layer.file === 'arm_left_driver.png');
	assert.ok(torso >= 0 && driver > torso);
	for (const frame of [0, 33, 104]) {
		assert.equal(sampleMotion(hitFinal.tracks, '0:4', 'rotation', frame, 0), 0.2475);
	}
	assert.ok(sampleMotion(hitFinal.tracks, '0:4', 'rotation', 54, 0) > 0.31);
});

test('both eyes have distinct source art and stable clipping while face and body animate', () => {
	const mascot = source('mascotMotion');
	const { BLINK, LOOK, LOOK_BALL, HIT_FINAL } = mascot.animations;
	const files = ['iris-near.png', 'iris-far.png', 'lid-near.png', 'lid-far.png'];
	const parent = (id) => mascot.layers.find((layer) => layer.id === id);
	const clipParents = files
		.filter((file) => file.startsWith('lid-'))
		.map((file) => parent(mascot.layers.find((layer) => layer.file === file).parent));
	assert.deepEqual(
		new Set(clipParents.map((layer) => layer.clip)),
		new Set(mascot.masks.map((mask) => mask.id)),
	);
	assert.equal(sampleMotion(BLINK.tracks, '0:1002', 'y', 244, 0), 65);
	assert.equal(sampleMotion(BLINK.tracks, '0:1002', 'y', 251, 0), -36);
	const face = parent('0:1001');
	const torso = mascot.layers.findIndex((layer) => layer.file === 'torso-seam.png');
	for (const file of [...files, 'sclera-near.png', 'sclera-far.png']) {
		const index = mascot.layers.findIndex((layer) => layer.file === file);
		assert.ok(index >= 0 && index < torso, file + ' must draw through the torso aperture');
		let component = mascot.layers[index];
		if (file.startsWith('iris-')) assert.equal(parent(component.parent).clip, undefined);
		while (component.parent && component.parent !== face.id) component = parent(component.parent);
		assert.equal(component.parent, face.id, file + ' must inherit the face transform');
	}
	assert.equal(face.parent, '0:4');
	let towardBall = 0;
	let towardViewer = 0;
	let elsewhere = 0;
	for (let frame = 0; frame < LOOK.duration; frame++) {
		const x = sampleMotion(LOOK.tracks, '0:1007', 'x', frame, 0);
		const y = sampleMotion(LOOK.tracks, '0:1007', 'y', frame, 0);
		assert.ok(x >= -6 && x <= 7 && y >= 3 && y <= 13);
		if (x === 7 && y === 13) towardBall++;
		if (x === 1 && y === 3) towardViewer++;
		if (x === -6 && y === 7) elsewhere++;
	}
	assert.ok(towardBall > towardViewer && towardBall > elsewhere);
	assert.ok(towardViewer > 100 && elsewhere > 100);
	assert.equal(LOOK_BALL.duration, HIT_FINAL.duration);
	assert.equal(sampleMotion(LOOK_BALL.tracks, '0:1007', 'x', 33, 0), 7);
	assert.equal(sampleMotion(LOOK_BALL.tracks, '0:1007', 'y', 33, 0), 13.4);
	assert.ok(!HIT_FINAL.tracks['0:1002'] && !HIT_FINAL.tracks['0:1007']);
});

test('the gloved sleeve stays anchored to the torso between swing keys', () => {
	const mascot = source('mascotMotion');
	const layers = mascot.layers;
	const arm = layers.find((layer) => layer.id === '0:3');
	const bareArm = layers.find((layer) => layer.id === '0:5');
	const torso = layers.find((layer) => layer.id === '0:4');
	assert.equal(arm.file, 'arm_left_driver.png');
	const { tracks, duration } = mascot.animations.HIT_FINAL;
	assert.deepEqual(
		new Set(bareArm.mesh.ids.filter((id) => tracks[id])),
		new Set(['0:457', '0:411', '0:423', '0:424']),
	);
	assert.equal(sampleMotion(tracks, '0:457', 'y', 20, 0), -166);

	const pinned = ['0:454'];
	assert.deepEqual(
		new Set(arm.mesh.ids.filter((id) => tracks[id])),
		new Set([...pinned, '0:455', '0:456', '0:473', '0:481']),
	);

	const rotate = ([x, y], angle) => [
		x * Math.cos(angle) - y * Math.sin(angle),
		x * Math.sin(angle) + y * Math.cos(angle),
	];
	const relativeToTorso = (id, frame) => {
		const index = arm.mesh.ids.indexOf(id);
		const [x, y] = rotate(
			['x', 'y'].map(
				(axis, i) =>
					sampleMotion(tracks, id, axis, frame, arm.mesh.positions[index * 2 + i]) * arm.scale[i],
			),
			sampleMotion(tracks, arm.id, 'rotation', frame, arm.rotation),
		);
		return rotate(
			[
				x + sampleMotion(tracks, arm.id, 'x', frame, arm.x) - torso.x,
				y + sampleMotion(tracks, arm.id, 'y', frame, arm.y) - torso.y,
			],
			-sampleMotion(tracks, torso.id, 'rotation', frame, torso.rotation),
		);
	};
	for (const id of pinned) {
		const [restX, restY] = relativeToTorso(id, 0);
		for (let frame = 0; frame <= duration; frame += 0.25) {
			const [x, y] = relativeToTorso(id, frame);
			const drift = Math.hypot(x - restX, y - restY);
			assert.ok(drift < 7, `Upper seam drifted ${drift} at frame ${frame} (${id})`);
		}
	}
});
