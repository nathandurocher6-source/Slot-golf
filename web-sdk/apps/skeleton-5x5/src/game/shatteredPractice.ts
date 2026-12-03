import { smooth } from './practiceShot.ts';
import { HIT_CONTACT_MS } from './hitSoftTiming.ts';
import type { DispenserPoint as Point } from './dispenserArt.ts';

export const SHATTER = {
	anticipation: 315,
	strike: 555,
	impact: 1010,
	fracture: 1170,
	cover: 2020,
	reveal: 2070,
	restore: 2070,
	uncover: 2180,
	fall: 1430,
	finish: 3200,
	compactStart: 700,
	turboDuration: 0.48,
} as const;

// Reserved sync markers for licensed sound cues. The sequence itself is silent.
export const DISPENSER_AUDIO_CUES = {
	driverStrike: SHATTER.strike,
	dispenserImpact: SHATTER.impact,
	glassBreak: SHATTER.fracture,
	ballBounce: SHATTER.fracture + 610,
	fragmentsLand: SHATTER.fracture + SHATTER.fall - 160,
} as const;

export const clampUnit = (value: number) => Math.max(0, Math.min(1, value));

export function dispenserEntryClock(compact: boolean, duration: number) {
	const start = compact ? SHATTER.compactStart : 0;
	const total = (SHATTER.finish - start) * duration;
	// Keep the full-speed golfer and the original transition total, including Turbo.
	const afterContact = compact
		? duration
		: (total - HIT_CONTACT_MS) / (SHATTER.finish - SHATTER.strike);
	return {
		start,
		total,
		afterContact,
		time(elapsed: number) {
			if (compact) return start + elapsed / duration;
			if (elapsed <= HIT_CONTACT_MS) return (elapsed / HIT_CONTACT_MS) * SHATTER.strike;
			return SHATTER.strike + (elapsed - HIT_CONTACT_MS) / afterContact;
		},
	};
}

export const showIntactDispenser = (time: number) =>
	time < SHATTER.impact || time >= SHATTER.restore;

export type EntryPath = { start: Point; impact: Point; startSize: number; endSize: number };

export function dispenserFlight(
	time: number,
	path: EntryPath,
	compact: boolean,
	out: BallPose,
	arc = 1,
) {
	const begin = compact ? SHATTER.compactStart : SHATTER.strike;
	const t = clampUnit((time - begin) / (SHATTER.impact - begin));
	const p = t ** 0.86;
	out.x = path.start.x + (path.impact.x - path.start.x) * p;
	out.y =
		path.start.y +
		(path.impact.y - path.start.y) * p -
		Math.abs(path.impact.x - path.start.x) * 0.112 * arc * 4 * t * (1 - t);
	out.size = path.startSize + (path.endSize - path.startSize) * smooth(t);
}

export const noise = (seed: number) => {
	const value = Math.sin(seed * 78.233 + 19.19) * 43758.5453;
	return value - Math.floor(value);
};

export type BallPose = { x: number; y: number; size: number };
export const makeBallPose = (): BallPose => ({ x: 0, y: 0, size: 0 });

type BurstPose = {
	x: number;
	y: number;
	scale: number;
	rotation: number;
	alpha: number;
};
export type BurstParticle = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	gravity: number;
	delay: number;
	duration: number;
	rotation: number;
	scale: number;
	near: boolean;
	floor: number;
	bounce: boolean;
};
export const makeBurstPose = (): BurstPose => ({ x: 0, y: 0, scale: 1, rotation: 0, alpha: 0 });

export const LENS_BALL_START = SHATTER.fracture + 125;

// One continuous foreground pass hides the cut. Allow room for the transparent
// edge and keep the sphere moving as it crosses the lens.
export function lensBallPose(
	time: number,
	width: number,
	height: number,
	origin: Point,
	out: BurstPose,
) {
	const approach = clampUnit((time - LENS_BALL_START) / (SHATTER.cover - LENS_BALL_START));
	const crossing = clampUnit((time - SHATTER.cover) / (SHATTER.uncover - SHATTER.cover));
	const departure = clampUnit((time - SHATTER.uncover) / 490);
	const diameter = 1.46 * Math.hypot(width, height);
	const startSize = 0.04 * Math.min(width, height);
	const across = approach ** 1.3;
	const fall = departure ** 1.55;
	out.x = origin.x + (width * 0.56 - origin.x) * across - width * (0.085 * crossing + 0.48 * fall);
	out.y =
		origin.y +
		(height * 0.47 - origin.y) * across -
		height * 0.21 * 4 * approach * (1 - approach) +
		height * 0.105 * crossing +
		(height + diameter) * fall;
	out.scale =
		startSize +
		(diameter - startSize) * approach ** 5.2 * (1 + crossing * 0.045 + departure * 0.05);
	out.rotation = -0.58 * approach - crossing * 0.11 - departure * 0.44;
	out.alpha = time >= LENS_BALL_START && departure < 1 ? 1 : 0;
}

export function burstParticle(
	index: number,
	width: number,
	height: number,
	origin: Point,
	compact: boolean,
	glass: boolean,
	floor: number,
): BurstParticle {
	const salt = index * 11 + (glass ? 137 : 0);
	const rand = (offset: number) => noise(salt + offset);
	const near = index < (compact ? 3 : 6);
	const unit = Math.min(width, height);
	const direction = compact || index % 5 !== 4 ? -1 : 1;
	const lift = near ? 0.22 + rand(6) * 0.52 : 0.18 + rand(6) * 0.72;
	return {
		x: origin.x,
		y: origin.y,
		vx: near ? -(0.52 + rand(4) * 0.98) * width : direction * (0.17 + rand(4) * 0.72) * width,
		vy: -lift * height,
		gravity: (near ? 0.78 + rand(2) * 0.52 : 1.35 + rand(2) * 0.78) * height,
		delay: near ? 85 + index * 49 : rand(3) ** 2 * 188,
		duration: near ? 860 + rand(5) * 280 : 980 + rand(5) * 305,
		rotation: (rand(8) - 0.5) * (glass ? 13 : 4),
		scale: glass ? 0.35 + rand(10) * 0.54 : unit * (0.018 + rand(10) * 0.022),
		near,
		floor,
		bounce: !glass && !near && index % 3 !== 0,
	};
}

export function burstPose(age: number, particle: BurstParticle, speed: number, out: BurstPose) {
	const elapsed = (age - particle.delay) * speed;
	const p = clampUnit(elapsed / particle.duration);
	const t = Math.max(0, elapsed) / 1000;
	const { y, vy, gravity, floor } = particle;
	out.x = particle.x + particle.vx * t;
	out.y = y + vy * t + (gravity * t * t) / 2;
	if (particle.bounce && out.y > floor && vy + gravity * t > 0) {
		const contact = (-vy + Math.sqrt(vy * vy + 2 * gravity * (floor - y))) / gravity;
		const dt = t - contact;
		out.y = Math.min(floor, floor - (vy + gravity * contact) * 0.32 * dt + (gravity * dt * dt) / 2);
	}
	out.scale = particle.scale * (particle.near ? 1 + p ** 3.6 * 15 : 0.88 + p * 0.36);
	out.rotation = particle.rotation * t;
	out.alpha = elapsed < 0 || p === 1 ? 0 : smooth(p * 28) * (1 - smooth((p - 0.68) / 0.32));
}

export function crackPattern(
	width: number,
	height: number,
	impact: Point,
	spokes: number,
	rings: number,
) {
	const corners = [
		[0, 0],
		[width, 0],
		[width, height],
		[0, height],
	];
	const angles = corners.map(([x, y]) => Math.atan2(y - impact.y, x - impact.x));
	for (let i = 0; i < spokes - 4; i++) {
		angles.push(-Math.PI + (2 * Math.PI * (i + 0.18 + noise(i) * 0.56)) / (spokes - 4));
	}
	angles.sort((a, b) => a - b);
	const rays = angles.map((angle, i) => {
		const dx = Math.cos(angle);
		const dy = Math.sin(angle);
		const limit = Math.min(
			((dx < 0 ? 0 : width) - impact.x) / dx,
			((dy < 0 ? 0 : height) - impact.y) / dy,
		);
		const row = [impact];
		const previous = i ? angles[i - 1] : angles.at(-1)! - 2 * Math.PI;
		const next = i + 1 < angles.length ? angles[i + 1] : angles[0] + 2 * Math.PI;
		const kink = Math.min(0.12, (angle - previous) * 0.23, (next - angle) * 0.23);
		for (let r = 1; r <= rings; r++) {
			const fraction = r === rings ? 1 : (r + (noise(r + i * 11) - 0.5) * 0.62) / rings;
			const bend = r === rings ? angle : angle + kink * (noise(i * 7 + r * 19) - 0.5) * 2;
			row.push({
				x: Math.max(0, Math.min(width, impact.x + Math.cos(bend) * limit * fraction)),
				y: Math.max(0, Math.min(height, impact.y + Math.sin(bend) * limit * fraction)),
			});
		}
		return row;
	});
	const pieces: Point[][] = [];
	for (let i = 0; i < rays.length; i++) {
		const a = rays[i];
		const b = rays[(i + 1) % rays.length];
		pieces.push([impact, a[1], b[1]]);
		for (let r = 1; r < rings; r++) pieces.push([a[r], a[r + 1], b[r + 1], b[r]]);
	}
	return { rays, pieces };
}
