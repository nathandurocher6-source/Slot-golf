import assert from 'node:assert/strict';
import test from 'node:test';
import { createGolferBreathing } from '../src/game/golferBreathing.ts';
import {
	flightPose,
	SHOT,
	SHOT_END,
	TEE_REFILL,
	swing,
	teeExtension,
} from '../src/game/practiceShot.ts';

const width = 925;
const height = 1342;

function vertex(rig, x, y) {
	for (let i = 0; i < rig.uvs.length; i += 2) {
		if (Math.abs(rig.uvs[i] - x) < 1e-5 && Math.abs(rig.uvs[i + 1] - y) < 1e-5) {
			return [rig.positions[i], rig.positions[i + 1]];
		}
	}
	throw new Error('Calibration vertex missing');
}

test('idle and shot preserve the shaft length and keep both soles fixed', () => {
	const rig = createGolferBreathing(width, height);
	const shaft = () => {
		const a = vertex(rig, 0.6, 0.63);
		const b = vertex(rig, 0.85, 0.88);
		return Math.hypot(a[0] - b[0], a[1] - b[1]);
	};
	const length = shaft();
	const feet = () => [vertex(rig, 0.1, 1), vertex(rig, 0.475, 0.915)];
	const soles = feet();
	const grip = vertex(rig, 0.55, 0.6);
	rig.pose(1400, -1, 0, 0, 1, 1);
	assert.notDeepEqual(vertex(rig, 0.55, 0.6), grip);
	for (const t of [0, 150, SHOT.anticipation, SHOT.impact, SHOT.follow, SHOT.recovery]) {
		rig.pose(1400, t, 7.5, -12.5, 1, 1);
		assert.ok(Math.abs(shaft() - length) < 0.001, `shaft changed at ${t}`);
		assert.deepEqual(feet(), soles);
	}
});

test('the strike passes through calibrated contact and returns to address', () => {
	const rig = createGolferBreathing(width, height);
	const tiltedAxis = vertex(rig, 0.95, 0.915);
	rig.pose(0, SHOT.impact, 8, -13);
	const contactPoint = vertex(rig, 0.95, 0.915);
	const angle = -0.016;
	const relativeX = width * (0.95 - 0.984);
	const relativeY = height * (0.915 - 0.949);
	assert.ok(
		Math.abs(
			contactPoint[0] -
				(width * 0.984 + 8 + relativeX * Math.cos(angle) - relativeY * Math.sin(angle)),
		) < 0.001,
	);
	assert.ok(
		Math.abs(
			contactPoint[1] -
				(height * 0.949 - 13 + relativeX * Math.sin(angle) + relativeY * Math.cos(angle)),
		) < 0.001,
	);
	rig.pose(0, SHOT.recovery);
	assert.deepEqual(vertex(rig, 0.95, 0.915), tiltedAxis);
	assert.ok(swing(SHOT.anticipation) < 0 && swing(SHOT.follow) > 0);
});

test('the ball shrinks into the fairway while the tee retracts and reloads', () => {
	const start = flightPose(0, 400, 700, 280, 400, 500);
	const finish = flightPose(1, 400, 700, 280, 400, 500);
	assert.deepEqual(start, { x: 400, y: 700, scale: 1, alpha: 1 });
	assert.deepEqual(finish, { x: 280, y: 400, scale: 0.12, alpha: 0 });
	assert.equal(teeExtension(0), 1);
	assert.equal(teeExtension(SHOT.teeDown), 0);
	assert.equal(TEE_REFILL - SHOT.teeDown, 500);
	assert.equal(teeExtension(TEE_REFILL - 1), 0);
	assert.equal(teeExtension(TEE_REFILL), 0);
	assert.ok(teeExtension(TEE_REFILL + 100) > 0 && teeExtension(TEE_REFILL + 100) < 1);
	assert.equal(teeExtension(SHOT_END - SHOT.impact), 1);
	assert.ok(SHOT_END > SHOT.recovery);
});
