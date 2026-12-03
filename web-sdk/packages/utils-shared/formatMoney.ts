const formats: Record<string, [string, number, 'before' | 'after']> = {
	USD: ['$', 2, 'before'],
	EUR: ['€', 2, 'before'],
	CAD: ['CA$', 2, 'before'],
	MXN: ['MX$', 2, 'before'],
	JPY: ['¥', 0, 'before'],
	USDT: ['USDT', 2, 'after'],
	BTC: ['BTC', 6, 'after'],
	XSC: ['SC', 2, 'after'],
	XGC: ['GC', 2, 'after'],
	XEC: ['SC', 2, 'after'],
};

const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function normalizeCurrency(value: string, fallback = 'USD') {
	const code = value.trim().toUpperCase();
	return /^[A-Z]{3,5}$/.test(code) ? code : fallback;
}

export function formatMoneyUnits(
	units: number,
	currency: string,
	locale = 'en-US',
	fixedDecimals?: number,
) {
	if (!Number.isFinite(units)) return '—';
	const code = normalizeCurrency(currency);
	const known = formats[code];
	const decimals = known?.[1] ?? 0;
	const key =
		locale + ':' + (known ? 'number:' + decimals : code) + ':' + (fixedDecimals ?? 'auto');
	let formatter = currencyFormatters.get(key);
	if (!formatter) {
		if (!known && code.length === 3) {
			const standard = new Intl.NumberFormat(locale, { style: 'currency', currency: code });
			formatter = new Intl.NumberFormat(locale, {
				style: 'currency',
				currency: code,
				minimumFractionDigits: fixedDecimals ?? standard.resolvedOptions().minimumFractionDigits,
				maximumFractionDigits: fixedDecimals ?? 6,
			});
		} else {
			formatter = new Intl.NumberFormat(locale, {
				minimumFractionDigits: fixedDecimals ?? (known ? decimals : 2),
				maximumFractionDigits: fixedDecimals ?? 6,
			});
		}
		currencyFormatters.set(key, formatter);
	}
	const amount = Math.round(units) / 1_000_000;
	if (!known)
		return code.length === 3 ? formatter.format(amount) : `${formatter.format(amount)} ${code}`;
	const [symbol, , placement] = known;
	const number = formatter.format(Math.abs(amount));
	return `${amount < 0 ? '-' : ''}${placement === 'before' ? symbol + number : number + ' ' + symbol}`;
}
