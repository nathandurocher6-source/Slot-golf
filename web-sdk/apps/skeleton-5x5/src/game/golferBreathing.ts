export const BREATH_DURATION = 4000;

const columns = [0, 0.08, ...Array.from({ length: 20 }, (_, i) => 0.1 + i * 0.025), 1];
const rows = [0, 0.15, ...Array.from({ length: 17 }, (_, i) => 0.17 + i * 0.018), 1];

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
	return {
		positions,
		uvs,
		indices,
		pose(time: number) {
			const breath = (1 - Math.cos((2 * Math.PI * time) / BREATH_DURATION)) / 2;
			for (let i = 0; i < positions.length; i++) positions[i] = rest[i] + breath * offsets[i];
		},
	};
}
