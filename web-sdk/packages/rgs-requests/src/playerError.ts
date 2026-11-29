export function rgsErrorCode(error: unknown): string {
	if (!error || typeof error !== 'object' || !('error' in error)) return '';
	return typeof error.error === 'string' ? error.error : rgsErrorCode(error.error);
}

const messages: Record<string, string> = {
	ERR_VAL: 'Your session or request is invalid. Reload the game to reconnect.',
	ERR_IPB: 'Your balance is too low for this play. Select a lower amount.',
	ERR_GLE: 'A play limit was reached. Check your account limits.',
	ERR_ACT: 'The game service is busy. Wait a moment before trying again.',
	ERR_GEN: 'The game service could not confirm the request. Reload to recover your round.',
	INVALID_AMOUNT: 'This amount is unavailable for the selected mode. Choose another amount.',
};

export function playerRgsError(error: unknown) {
	return messages[rgsErrorCode(error)] ?? 'Could not reach the game service. Reload to check your round.';
}
