<script lang="ts">
	import { Popup } from 'components-shared';
	import { zIndex } from 'constants-shared/zIndex';
	import { stateI18nDerived, stateModal } from 'state-shared';
	import { playerRgsError } from 'rgs-requests';

	import BaseContent from './BaseContent.svelte';
</script>

{#if stateModal.modal?.name === 'error'}
	<Popup zIndex={zIndex.modal} onclose={() => (stateModal.modal = null)}>
		<BaseContent maxWidth="100%">
			<p class="scrollY error-text" role="alert">
				{stateI18nDerived.translate(playerRgsError(stateModal.modal.error))}
			</p>
		</BaseContent>
	</Popup>
{/if}

<style lang="scss">
	.error-text {
		max-height: 100px;
		max-width: 480px;
		border-radius: 8px;
		border: 1px solid red;
		white-space: normal;
		padding: 1rem;
	}
</style>
