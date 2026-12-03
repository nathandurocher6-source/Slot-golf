import { PRACTICE_ART } from './practiceLayout.ts';

type ImageSize = { width: number; height: number };

export function getStationGeometry(
	golfer: ImageSize,
	ball: ImageSize,
	socket: ImageSize,
	tee: ImageSize,
	depth = 0.028,
) {
	const { height } = golfer;
	const top = -height * PRACTICE_ART.golfer.shoes;
	const faceX = golfer.width * PRACTICE_ART.golfer.driverFaceX;
	const faceY = top + height * PRACTICE_ART.golfer.driverFaceY;
	const ballWidth = height * 0.059;
	const ballHeight = ballWidth * (ball.height / ball.width);
	const socketWidth = ballWidth * 1.79;
	const socketHeight = socketWidth * (socket.height / socket.width);
	const teeWidth = ballWidth * 0.74;
	const teeFullHeight = teeWidth * (tee.height / tee.width);
	const teeHeight = teeFullHeight * PRACTICE_ART.tee.exposed;
	const socketCenter = { x: faceX + ballWidth * 0.26, y: faceY + height * depth };
	const ballSeat = socketCenter.y - teeHeight + teeFullHeight * PRACTICE_ART.tee.seat;
	const ballCenter = ballSeat - ballHeight / 2;
	// In this view the club meets the lower, nearer curve of the ball.
	const contactX = socketCenter.x - ballWidth * 0.36 - faceX;
	const contactY = ballCenter + ballHeight * 0.347 - faceY;

	return {
		height,
		top,
		socketCenter,
		socketWidth,
		socketHeight,
		teeWidth,
		teeHeight,
		ballWidth,
		ballHeight,
		ballSeat,
		ballCenter,
		contactX,
		contactY,
		scale(maxWidth: number, maxHeight: number) {
			// Keep the established golfer footprint when moving the equipment within it.
			const stationWidth = faceX + ballWidth * 0.59 + socketWidth * (1 - PRACTICE_ART.socket.holeX);
			return Math.max(0, Math.min(maxWidth / stationWidth, maxHeight / height));
		},
	};
}
