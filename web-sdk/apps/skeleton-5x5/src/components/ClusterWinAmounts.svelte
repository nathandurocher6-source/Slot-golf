<script lang="ts" module>
	import ClusterWinAmount, { type Win } from './ClusterWinAmount.svelte';
	import type { ClusterWinDisplay } from '../game/clusterWinDisplay';

	export type EmitterEventClusterWinAmounts = {
		type: 'showClusterWinAmounts';
		wins: ClusterWinDisplay[];
	};
</script>

<script lang="ts">
	import { waitForResolve } from 'utils-shared/wait';
	import { stateBet } from 'state-shared';

	import BoardContainer from './BoardContainer.svelte';
	import { getContext } from '../game/context';

	const context = getContext();

	let wins: Win[] = $state.raw([]);

	context.eventEmitter.subscribeOnMount({
		showClusterWinAmounts: async (emitterEvent) => {
			const current = emitterEvent.wins.map((rawWin) => ({ ...rawWin, oncomplete: () => {} }));
			wins = current;
			const maxTimeout = stateBet.isTurbo ? 500 : 1200;
			const getPromises = () =>
				current.map(async (win) => {
					await Promise.race([
						waitForResolve((resolve) => (win.oncomplete = resolve)),
						new Promise((resolve) => setTimeout(resolve, maxTimeout)),
					]);
				});
			await Promise.race([
				Promise.all(getPromises()),
				new Promise((resolve) => setTimeout(resolve, maxTimeout + 100)),
			]);
			if (wins === current) wins = [];
		},
	});
</script>

<BoardContainer>
	{#each wins as win (win)}
		<ClusterWinAmount {win} />
	{/each}
</BoardContainer>
