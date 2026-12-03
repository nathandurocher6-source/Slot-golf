<script lang="ts" module>
	export type EmitterEventTransition = { type: 'transition'; freeSpinEntry?: boolean };
</script>

<script lang="ts">
	import { onDestroy } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { stateUrlDerived } from 'state-shared';
	import TransitionAnimation from './TransitionAnimation.svelte';
	import ShatteredPractice from './ShatteredPractice.svelte';
	import { getContext } from '../game/context';

	const {
		onEntryFrame,
		onEntryReveal,
	}: {
		onEntryFrame: (time: number, startedAt: number) => void;
		onEntryReveal: (duration: number) => void;
	} = $props();
	const { eventEmitter } = getContext();
	const reduced = new MediaQuery('(prefers-reduced-motion: reduce)');
	let pending: { covered: () => void; shatter: boolean } | undefined = $state.raw();

	function complete(request: NonNullable<typeof pending>) {
		if (request !== pending) return;
		if (request.shatter) onEntryFrame(-1, -1);
		pending = undefined;
		request.covered();
	}

	export function skip() {
		if (!pending?.shatter) return;
		onEntryReveal(0);
		complete(pending);
	}

	$effect(() => {
		if (reduced.current) skip();
	});

	eventEmitter.subscribeOnMount({
		transition: ({ freeSpinEntry }) =>
			new Promise<void>((resolve) => {
				if (pending) complete(pending);
				pending = {
					covered: resolve,
					shatter: !!freeSpinEntry && !stateUrlDerived.replay() && !reduced.current,
				};
			}),
	});

	onDestroy(() => pending?.covered());
</script>

{#each pending ? [pending] : [] as transition (transition)}
	{#if transition.shatter}
		<ShatteredPractice
			onFrame={onEntryFrame}
			onReveal={onEntryReveal}
			onComplete={() => complete(transition)}
		/>
	{:else}
		<TransitionAnimation oncovered={transition.covered} oncomplete={() => complete(transition)} />
	{/if}
{/each}
