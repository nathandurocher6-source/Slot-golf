const terms: Record<string, string> = {
	'at the cost of': 'for',
	'be awarded to player’s accounts': 'appear in players’ accounts',
	"be awarded to player's accounts": "appear in players' accounts",
	'place your bets': 'join the game',
	'bonus buy': 'bonus feature',
	'buy bonus': 'get bonus',
	'cost of': 'available for',
	'total bet': 'total play',
	'win feature': 'play feature',
	'pay table': 'symbol values',
	'paid out': 'won',
	'pay out': 'win',
	'pays out': 'wins',
	paytable: 'symbol values',
	paying: 'value',
	payout: 'return',
	payouts: 'returns',
	'bet/s': 'play/s',
	betting: 'playing',
	bet: 'play',
	bets: 'plays',
	bought: 'instantly triggered',
	buy: 'play',
	purchase: 'play',
	wager: 'play',
	funds: 'balance',
	fund: 'balance',
	cash: 'coins',
	credit: 'balance',
	credited: 'added to the balance',
	currency: 'token',
	deposit: 'get coins',
	gamble: 'play',
	money: 'coins',
	paid: 'won',
	pay: 'win',
	payer: 'winner',
	pays: 'wins',
	rebet: 'respin',
	stake: 'play amount',
	withdraw: 'redeem',
};

const restrictedTerms = new RegExp(
	`\\b(${Object.keys(terms)
		.sort((a, b) => b.length - a.length)
		.join('|')})\\b`,
	'gi',
);

// Only player-facing strings use this table. RGS mode keys remain untouched.
export function socialCopy(text: string) {
	return text.replace(restrictedTerms, (original) => {
		const replacement = terms[original.toLowerCase()];
		return original === original.toUpperCase() ? replacement.toUpperCase() : replacement;
	});
}
