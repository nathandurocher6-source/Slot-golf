import { motionAssetUrl, sampleMotion } from './authoredMotion';
import motion from './studioIntro.json';

export const introDuration = 1950;

function introFrame(elapsed: number) {
	// The artwork is still between source frames 150 and 193.
	if (elapsed <= 1520) return (elapsed / 1520) * 150;
	if (elapsed <= 1760) return 150 + ((elapsed - 1520) / 240) * 43;
	return 193 + Math.min(1, (elapsed - 1760) / (introDuration - 1760)) * (motion.duration - 193);
}

export async function loadIntroLayers() {
	const layers = motion.layers.map((layer) => ({ layer, image: new Image() }));
	for (const { layer, image } of layers) image.src = motionAssetUrl(layer.image.file);
	await Promise.all(layers.map(({ image }) => image.decode()));
	return layers;
}

export function drawStudioIntro(
	ctx: CanvasRenderingContext2D,
	layers: Awaited<ReturnType<typeof loadIntroLayers>>,
	elapsed: number,
) {
	const frame = introFrame(elapsed);
	const original = motion.root;
	const opacity = sampleMotion(motion.tracks, original.id, 'opacity', frame, 1);
	ctx.fillStyle = motion.background;
	ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
	ctx.save();
	ctx.scale(ctx.canvas.width / motion.width, ctx.canvas.height / motion.height);
	ctx.translate(original.x, original.y);
	ctx.scale(original.scale[0], original.scale[1]);
	for (const { layer, image } of layers) {
		ctx.save();
		ctx.globalAlpha = opacity * sampleMotion(motion.tracks, layer.id, 'opacity', frame, 1);
		if (layer.mask) {
			const { id, x, y, width, height } = layer.mask;
			ctx.beginPath();
			ctx.rect(x, y, sampleMotion(motion.tracks, id, 'width', frame, width), height);
			ctx.clip();
		}
		ctx.translate(layer.x, sampleMotion(motion.tracks, layer.id, 'y', frame, layer.y));
		ctx.rotate(sampleMotion(motion.tracks, layer.id, 'rotation', frame, layer.rotation));
		ctx.drawImage(image, layer.image.x, layer.image.y);
		ctx.restore();
	}
	ctx.restore();
}
