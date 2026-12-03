// Pixel coordinates on the supplied Beer We Go PNG. Crop the view, not the master.
export const DISPENSER_ART = {
	sourceWidth: 1024,
	sourceHeight: 1535,
	x: 36,
	y: 94,
	width: 951,
	height: 1312,
	anchorY: 0.998,
	domeImpactX: 184,
	domeImpactY: 458,
} as const;

export type DispenserPoint = { x: number; y: number };

export const dispenserArtPoint = (x: number, y: number): DispenserPoint => ({
	x: (x - DISPENSER_ART.x) / DISPENSER_ART.width,
	y: (y - DISPENSER_ART.y) / DISPENSER_ART.height,
});

// Outline of the lower body and the upper edge of the gold rim, behind the dome.
export const DISPENSER_RIM = [
	[38, 666],
	[87, 639],
	[91, 663],
	[112, 676],
	[168, 692],
	[245, 705],
	[352, 716],
	[458, 720],
	[555, 720],
	[667, 715],
	[770, 705],
	[858, 691],
	[911, 675],
	[930, 661],
	[931, 639],
	[984, 666],
] as const;

// Outer silhouette for the accessible hit region, including the handle and lid.
export const DISPENSER_HIT_AREA = [
	[432, 123],
	[466, 94],
	[551, 94],
	[586, 120],
	[596, 171],
	[576, 205],
	[697, 219],
	[746, 244],
	[769, 293],
	[834, 348],
	[887, 416],
	[924, 497],
	[936, 636],
	[978, 662],
	[987, 770],
	[978, 1330],
	[929, 1370],
	[815, 1391],
	[677, 1406],
	[340, 1406],
	[201, 1394],
	[90, 1376],
	[38, 1332],
	[36, 746],
	[39, 666],
	[85, 636],
	[85, 540],
	[113, 438],
	[169, 365],
	[247, 294],
	[266, 256],
	[309, 229],
	[443, 205],
	[426, 174],
]
	.map(([x, y]) => {
		const p = dispenserArtPoint(x, y);
		return `${p.x * 100}% ${p.y * 100}%`;
	})
	.join(', ');
