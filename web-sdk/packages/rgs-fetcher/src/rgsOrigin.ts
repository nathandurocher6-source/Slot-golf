export function rgsEndpoint(host: string, path: string) {
	const value = host.trim();
	if (!value) return path;
	const origin = new URL(value.includes('://') ? value : `https://${value}`);
	if (origin.protocol !== 'https:' || origin.username || origin.password ||
		origin.pathname !== '/' || origin.search || origin.hash) {
		throw new Error('Invalid RGS address');
	}
	return `${origin.origin}${path}`;
}
