<script lang="ts">
	const {
		name,
	}: { name: 'turbo' | 'menu' | 'info' | 'settings' | 'sound' | 'mute' | 'auto' | 'stop' } =
		$props();
</script>

<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if name === 'turbo'}
		<path d="m13.5 2-9 12h6l-1 8 10-12h-6l1-8Z" />
	{:else if name === 'menu'}
		<path d="M4 6h16M4 12h16M4 18h16" />
	{:else if name === 'info'}
		<circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" />
	{:else if name === 'settings'}
		<path d="M4 6h16M4 12h16M4 18h16" /><path d="M8 4v4m8 2v4m-6 2v4" stroke-width="2.6" />
	{:else if name === 'sound' || name === 'mute'}
		<path d="M3 9h4l5-4v14l-5-4H3Z" />
		{#if name === 'sound'}<path d="M16 9a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10" />{:else}<path
				d="m16 9 5 6m0-6-5 6"
			/>{/if}
	{:else if name === 'auto'}
		<path d="M20 9a8 8 0 1 0 0 6m0-11v5h-5" /><path
			d="m10 9 5 3-5 3Z"
			fill="currentColor"
			stroke="none"
		/>
	{:else}
		<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" stroke="none" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		width: 1.35em;
		height: 1.35em;
		flex: none;
	}
</style>
