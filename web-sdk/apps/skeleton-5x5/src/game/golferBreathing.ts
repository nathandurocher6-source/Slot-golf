import { strikeMix, swing } from './practiceShot.ts';

export const BREATH_DURATION = 4000;

const columns = [
	0,
	0.08,
	...Array.from({ length: 20 }, (_, i) => 0.1 + i * 0.025),
	0.6,
	0.65,
	0.7,
	0.75,
	0.8,
	0.85,
	0.9,
	0.95,
	1,
];
const rows = [
	0,
	0.15,
	...Array.from({ length: 17 }, (_, i) => 0.17 + i * 0.018),
	0.48,
	0.515,
	0.55,
	0.575,
	0.6,
	0.63,
	0.69,
	0.8,
	0.88,
	0.915,
	1,
];

function smoothStep(start: number, end: number, value: number) {
	const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
	return t * t * (3 - 2 * t);
}

export function createGolferBreathing(width: number, height: number) {
	const count = columns.length * rows.length;
	const uvs = new Float32Array(count * 2);
	const rest = new Float32Array(count * 2);
	const offsets = new Float32Array(count * 2);
	const indices = new Uint32Array((columns.length - 1) * (rows.length - 1) * 6);
	let vertex = 0;
	let face = 0;

	for (const [row, y] of rows.entries()) {
		for (const [column, x] of columns.entries()) {
			// Measurements on golfer_address.png. Keep the jaw, belt and skin below
			// the sleeves out of the deformation, including the far arm.
			const neckline = 0.18 + 0.045 * smoothStep(0.265, 0.37, x);
			const lowerShirt = 0.38 + 0.04 * smoothStep(0.14, 0.275, x);
			const sleeve = 0.082 * smoothStep(0.28, 0.42, x);
			const chestWeight =
				smoothStep(neckline, neckline + 0.048, y) *
				(1 - smoothStep(lowerShirt - sleeve - 0.057, lowerShirt - sleeve, y)) *
				smoothStep(0.08, 0.13, x) *
				(1 - smoothStep(0.526, 0.566, x));
			const shoulderWeight = 1 - smoothStep(0.239, 0.347, y);
			uvs.set([x, y], vertex * 2);
			rest.set([x * width, y * height], vertex * 2);
			offsets.set(
				[
					width * (x - 0.319) * 0.011 * chestWeight,
					-height * 0.0048 * chestWeight * shoulderWeight,
				],
				vertex * 2,
			);
			if (row && column) {
				const top = vertex - columns.length - 1;
				indices.set([top, top + 1, vertex - 1, top + 1, vertex, vertex - 1], face);
				face += 6;
			}
			vertex++;
		}
	}

	const positions = rest.slice();
	const pelvis = new Float32Array(count);
	const torso = new Float32Array(count);
	const head = new Float32Array(count);
	const grip = new Float32Array(count);
	const gripX = width * 0.522;
	const gripY = height * 0.59;
	const faceX = width * 0.984;
	const faceY = height * 0.949;
	for (let i = 0; i < count; i++) {
		const x = uvs[2 * i];
		const y = uvs[2 * i + 1];
		pelvis[i] = smoothStep(0.23, 0.47, y) * (1 - smoothStep(0.49, 0.905, y));
		torso[i] = smoothStep(0.07, 0.21, y) * (1 - smoothStep(0.33, 0.49, y));
		head[i] = 1 - smoothStep(0.19, 0.242, y);
		grip[i] = smoothStep(0.395, 0.575, y) * smoothStep(0.325, 0.435, x);
		// A single rigid transform covers the shaft and clubhead. The arm blends
		// into it above the grip; the trousers are outside this weight field.
		if (y >= 0.6) grip[i] *= smoothStep(0.4 + (y - 0.6) * 0.52, 0.49 + (y - 0.6) * 0.52, x);
	}

	return {
		positions,
		uvs,
		indices,
		pose(
			time: number,
			shotTime = -1,
			contactX = 0,
			contactY = 0,
			strength = 1,
			idle = 0,
			amplitude = 1,
			misHit = false,
		) {
			const breath = (1 - Math.cos((2 * Math.PI * time) / BREATH_DURATION)) / 2;
			const blend = strikeMix(shotTime) * strength;
			const push = swing(shotTime) * strength * amplitude * (misHit ? 1.13 : 1);
			const counter = idle * amplitude * (1 - blend);
			const weight = counter * (Math.sin(time * 0.00075) + 0.23 * Math.sin(time * 0.00115));
			const waggle = counter * (0.5 - 0.5 * Math.cos(time * 0.00197));
			const angle = waggle * 0.029 - push * 0.088 - blend * 0.016;
			const sin = Math.sin(angle);
			const cos = Math.cos(angle);
			const impactSin = Math.sin(-0.016);
			const impactCos = Math.cos(-0.016);
			const impactX = gripX + (faceX - gripX) * impactCos - (faceY - gripY) * impactSin;
			const impactY = gripY + (faceX - gripX) * impactSin + (faceY - gripY) * impactCos;
			const shiftX = blend * (faceX + contactX - impactX) + push * width * 0.006;
			const shiftY =
				blend * (faceY + contactY - impactY) -
				waggle * height * 0.003 +
				(misHit ? Math.max(0, push) * height * 0.009 : 0);
			const headAngle = weight * 0.013 + push * 0.018;
			const headSin = Math.sin(headAngle);
			const headCos = Math.cos(headAngle);
			for (let j = 0; j < count; j++) {
				const i = 2 * j;
				const x = rest[i];
				const y = rest[i + 1];
				const dx = x - gripX;
				const dy = y - gripY;
				const neckX = x - width * 0.428;
				const neckY = y - height * 0.191;
				const flex = 1 - grip[j];
				const body = 1 - head[j];
				positions[i] =
					x +
					grip[j] * (dx * cos - dy * sin - dx + shiftX) +
					flex *
						(breath * offsets[i] +
							height *
								body *
								(weight * (0.005 * pelvis[j] + 0.006 * torso[j]) +
									push * (0.016 * pelvis[j] + 0.02 * torso[j])) +
							head[j] * (neckX * headCos - neckY * headSin - neckX + height * push * 0.007));
				positions[i + 1] =
					y +
					grip[j] * (dx * sin + dy * cos - dy + shiftY) +
					flex *
						(breath * offsets[i + 1] +
							height * body * (weight * 0.0013 * pelvis[j] - push * 0.002 * torso[j]) +
							head[j] * (neckX * headSin + neckY * headCos - neckY));
			}
		},
	};
}
