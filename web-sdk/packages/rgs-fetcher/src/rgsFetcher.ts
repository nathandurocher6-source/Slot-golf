import type { paths } from './schema';
import { fetcher } from 'utils-fetcher';
import { rgsEndpoint } from './rgsOrigin';

export const rgsFetcher = {
	post: async function post<
		T extends keyof paths,
		TResponse = paths[T]['post']['responses'][200]['content']['application/json'],
	>(options: {
		url: T;
		rgsUrl: string;
		variables?: paths[T]['post']['requestBody']['content']['application/json'];
	}): Promise<TResponse> {
		const endpoint = rgsEndpoint(options.rgsUrl, options.url);
		const response = await fetcher({
			method: 'POST',
			variables: options.variables,
			endpoint,
		});

		const data = await response.json();
		if (!response.ok && !data?.error) throw new Error('RGS request failed');
		return data as TResponse;
	},
	get: async function get<
		T extends keyof paths,
		TResponse = paths[T]['get']['responses'][200]['content']['application/json'],
	>(options: { url: T; rgsUrl: string }): Promise<TResponse> {
		const endpoint = rgsEndpoint(options.rgsUrl, options.url);
		const response = await fetcher({
			method: 'GET',
			endpoint,
		});

		if (!response.ok) throw new Error('Replay request failed');
		const data = await response.json();
		return data as TResponse;
	},
};
