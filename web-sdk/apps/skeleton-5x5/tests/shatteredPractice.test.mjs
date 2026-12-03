import assert from 'node:assert/strict';
import test from 'node:test';
import { HIT_CONTACT_MS } from '../src/game/hitSoftTiming.ts';
import {
	crackPattern,
	dispenserEntryClock,
	dispenserFlight,
	lensBallPose,
	LENS_BALL_START,
	makeBallPose,
	makeBurstPose,
	burstParticle,
	burstPose,
	showIntactDispenser,
	SHATTER,
} from '../src/game/shatteredPractice.ts';

const area = (points) =>
	Math.abs(
		points.reduce((sum, p, i) => {
			const next = points[(i + 1) % points.length];
			return sum + p.x * next.y - p.y * next.x;
		}, 0),
	) / 2;

test('the irregular pieces tile the sampled glass surface', () => {
	for (const [w, h, spokes, rings] of [
		[1440, 900, 10, 3],
		[425, 812, 7, 2],
		[400, 225, 7, 2],
	]) {
		const { pieces } = crackPattern(w, h, { x: w * 0.58, y: h * 0.42 }, spokes, rings);
		assert.equal(pieces.length, spokes * rings);
		assert.ok(pieces.every((p) => area(p) > 0));
		assert.ok(Math.abs(pieces.reduce((sum, p) => sum + area(p), 0) - w * h) < 1e-6);
	}
});

test('the incoming shot leaves the tee at impact and reaches the actual dome contact', () => {
	const path = {
		start: { x: 400, y: 760 },
		impact: { x: 835, y: 380 },
		startSize: 24,
		endSize: 22,
	};
	for (const compact of [true, false]) {
		const startTime = compact ? SHATTER.compactStart : SHATTER.strike;
		const pose = makeBallPose();
		dispenserFlight(startTime, path, compact, pose);
		assert.deepEqual(pose, { ...path.start, size: 24 });
		dispenserFlight((startTime + SHATTER.impact) / 2, path, compact, pose);
		assert.ok(pose.y < (path.start.y + path.impact.y) / 2);
		dispenserFlight(SHATTER.impact, path, compact, pose);
		assert.deepEqual(pose, { ...path.impact, size: 22 });
	}
});

test('the dome remains detached until the sunset and intact image have blended in', () => {
	assert.equal(showIntactDispenser(-1), true);
	assert.equal(showIntactDispenser(SHATTER.impact - 1), true);
	assert.equal(showIntactDispenser(SHATTER.impact), false);
	assert.equal(showIntactDispenser(SHATTER.fracture), false);
	assert.equal(showIntactDispenser(SHATTER.restore - 1), false);
	assert.equal(showIntactDispenser(SHATTER.restore), true);
	assert.ok(SHATTER.uncover < SHATTER.finish);
	assert.ok(SHATTER.fracture + SHATTER.fall < SHATTER.finish);
});

test('the burst includes foreground and bouncing balls that fade by the end', () => {
	const pose = makeBurstPose();
	const origin = { x: 1200, y: 610 };
	const near = burstParticle(0, 1440, 900, origin, false, false, 750);
	const far = burstParticle(7, 1440, 900, origin, false, false, 750);
	burstPose(-1, near, 1, pose);
	assert.equal(pose.alpha, 0);
	burstPose(near.delay + near.duration * 0.7, near, 1, pose);
	assert.ok(pose.scale > near.scale * 4);
	for (let t = 0; t < 1500; t += 5) {
		burstPose(t, far, 1, pose);
		assert.ok(pose.y <= far.floor);
	}
	burstPose(1500, near, 1, pose);
	assert.equal(pose.alpha, 0);
});

test('desktop ball release follows the authored contact without extending Turbo or compact entry', () => {
	for (const speed of [1, SHATTER.turboDuration]) {
		const desktop = dispenserEntryClock(false, speed);
		assert.equal(desktop.time(0), 0);
		assert.ok(desktop.time(HIT_CONTACT_MS - 1) < SHATTER.strike);
		assert.equal(desktop.time(HIT_CONTACT_MS), SHATTER.strike);
		assert.ok(desktop.time(HIT_CONTACT_MS + 1) > SHATTER.strike);
		assert.equal(desktop.total, SHATTER.finish * speed);
		assert.ok(Math.abs(desktop.time(desktop.total) - SHATTER.finish) < 1e-8);
		const compact = dispenserEntryClock(true, speed);
		assert.equal(compact.time(0), SHATTER.compactStart);
		assert.ok(Math.abs(compact.time(compact.total) - SHATTER.finish) < 1e-8);
	}
});

test('the foreground ball passes across the lens while the entire sunset switch stays covered', () => {
	const pose = makeBurstPose();
	for (const [width, height] of [
		[1440, 900],
		[1024, 576],
		[390, 844],
		[844, 390],
		[400, 225],
		[2560, 720],
	]) {
		const origin = { x: width * 0.9, y: height * 0.5 };
		lensBallPose(LENS_BALL_START - 1, width, height, origin, pose);
		assert.equal(pose.alpha, 0);
		lensBallPose(LENS_BALL_START, width, height, origin, pose);
		assert.deepEqual([pose.x, pose.y], [origin.x, origin.y]);
		for (let t = SHATTER.cover; t <= SHATTER.uncover; t += 4) {
			lensBallPose(t, width, height, origin, pose);
			assert.equal(pose.alpha, 1);
			for (const px of [0, width]) {
				for (const py of [0, height]) {
					assert.ok(Math.hypot(pose.x - px, pose.y - py) < pose.scale * 0.44);
				}
			}
		}
		const { x, y } = pose;
		lensBallPose(SHATTER.uncover + 200, width, height, origin, pose);
		assert.ok(pose.x < x && pose.y > y);
		lensBallPose(SHATTER.finish, width, height, origin, pose);
		assert.equal(pose.alpha, 0);
	}
	assert.ok(SHATTER.cover < SHATTER.reveal && SHATTER.reveal < SHATTER.uncover);
});
