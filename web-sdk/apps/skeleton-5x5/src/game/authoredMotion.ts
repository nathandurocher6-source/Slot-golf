type Ease = 'linear' | number[];
export type MotionTracks = Readonly<Record<string, Readonly<Record<string, unknown>>>>;
const path = './assets/birdie-breakout/authored-motion/';
export const motionAssetUrl = (file: string) => path + file;

function bezier(at: number, a: number, b: number) {
	const inv = 1 - at;
	return 3 * inv * inv * at * a + 3 * inv * at * at * b + at * at * at;
}

export function sampleMotion(
	tracks: MotionTracks,
	id: string,
	property: string,
	frame: number,
	rest: number,
) {
	const keys = tracks[id]?.[property] as [number, number, Ease?][] | undefined;
	if (!keys?.length) return rest;
	if (frame <= keys[0][0]) return keys[0][1];
	for (let i = 1; i < keys.length; i++) {
		const [end, target] = keys[i];
		if (frame === end) return target;
		if (frame > end) continue;
		const [start, value, ease] = keys[i - 1];
		if (!ease) return value;
		const fraction = (frame - start) / (end - start);
		if (ease === 'linear') return value + (target - value) * fraction;
		let lo = 0;
		let hi = 1;
		for (let j = 0; j < 20; j++) {
			const midpoint = (lo + hi) / 2;
			if (bezier(midpoint, ease[0], ease[2]) < fraction) lo = midpoint;
			else hi = midpoint;
		}
		return value + (target - value) * bezier((lo + hi) / 2, ease[1], ease[3]);
	}
	return keys[keys.length - 1][1];
}
