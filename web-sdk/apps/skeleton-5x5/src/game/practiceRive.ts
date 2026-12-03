// The current signed exports carry Rive's splash screen. Only the test build
// includes those files. In production the existing PixiJS and CSS paths run.
export const riveTestBuild = import.meta.env.VITE_PRACTICE_RIVE_TEST === '1';

const root = './assets/birdie-breakout/rive-test/';

type RiveEvent = { data?: unknown };
type RiveInstance = {
	cleanup(): void;
};
type RiveFile = { init(): Promise<void>; getInstance(): unknown; cleanup(): void };
type RiveRuntime = {
	RuntimeLoader: {
		setWasmUrl(url: string): void;
		setWasmFallbackUrl(url: string): void;
		setWasmThreadsUrl(url: null): void;
	};
	RiveFile: new (options: { src: string; enableRiveAssetCDN: false }) => RiveFile;
	Rive: new (options: {
		canvas: HTMLCanvasElement;
		riveFile: RiveFile;
		artboard: string;
		animations?: string;
		stateMachine?: string;
		autoplay: true;
		shouldDisableRiveListeners: true;
		onLoad?: () => void;
		onLoadError: () => void;
		onAdvance: (event: RiveEvent) => void;
	}) => RiveInstance;
};

let runtime: Promise<RiveRuntime> | undefined;
const files = new Map<'golfer' | 'studio', Promise<{ api: RiveRuntime; file: RiveFile }>>();

function loadRuntime() {
	return (runtime ??= new Promise<RiveRuntime>((resolve, reject) => {
		const script = document.createElement('script');
		script.src = root + 'rive.js';
		script.onload = () => {
			const api = (window as Window & { rive?: RiveRuntime }).rive;
			if (!api) return reject(new Error('Rive Canvas did not initialise'));
			api.RuntimeLoader.setWasmUrl(root + 'rive.wasm');
			api.RuntimeLoader.setWasmFallbackUrl(root + 'rive_fallback.wasm');
			api.RuntimeLoader.setWasmThreadsUrl(null);
			resolve(api);
		};
		script.onerror = () => reject(new Error('Could not load local Rive Canvas'));
		document.head.append(script);
	}));
}

export function prepareRive(asset: 'golfer' | 'studio') {
	const existing = files.get(asset);
	if (existing) return existing;
	const prepared = loadRuntime().then(async (api) => {
		const file = new api.RiveFile({ src: root + asset + '.riv', enableRiveAssetCDN: false });
		try {
			await file.init();
			// RiveFile.init reports decode failures through events. Keep one
			// reference so the instance cleanup after each HIT leaves the cache usable.
			if (!file.getInstance()) throw new Error('Could not decode local Rive file');
			return { api, file };
		} catch (error) {
			file.cleanup();
			throw error;
		}
	});
	files.set(asset, prepared);
	return prepared;
}

export function releaseRive(asset: 'golfer' | 'studio') {
	const cached = files.get(asset);
	files.delete(asset);
	void cached?.then(
		({ file }) => file.cleanup(),
		() => {},
	);
}

// The artboard uses a different raster assembly than the idle drawing. Fit to
// the shoe line first, then use the exact same scale as the station.
export const GOLFER_RIVE = {
	width: 1600,
	height: 1536,
	left: 280,
	floor: 1456,
	fps: 60,
	duration: 104,
	// First contact between the rendered club head and the existing tee ball,
	// measured between frames 33 and 34 with the shoe line registered.
	impact: 33.48,
} as const;
