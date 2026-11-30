import assert from 'node:assert/strict';
import test from 'node:test';
import { BREATH_DURATION, createGolferBreathing } from '../src/game/golferBreathing.ts';

test('the mesh completes a smooth cycle and uses the same buffers', () => {
	const rig = createGolferBreathing(925, 1342);
	const positions = rig.positions;
	const neutral = positions.slice();
	rig.pose(BREATH_DURATION / 2);
	assert.notDeepEqual(positions, neutral);
	rig.pose(BREATH_DURATION);
	assert.equal(rig.positions, positions);
	assert.deepEqual(positions, neutral);
});

test('the breath leaves the head, lower body, hands and club fixed', () => {
	const rig = createGolferBreathing(925, 1342);
	const neutral = rig.positions.slice();
	rig.pose(BREATH_DURATION / 2);
	let active = 0;
	for (let i = 0; i < neutral.length; i += 2) {
		const dx = rig.positions[i] - neutral[i];
		const dy = rig.positions[i + 1] - neutral[i + 1];
		if (!dx && !dy) continue;
		active++;
		const x = rig.uvs[i];
		const y = rig.uvs[i + 1];
		assert.ok(x > 0.08 && x < 0.566);
		assert.ok(y > 0.163 && y < 0.434);
		assert.ok(Math.abs(dx) < 3);
		assert.ok(dy <= 0 && dy >= -1342 * 0.005);
	}
	assert.ok(active > 0);
});
