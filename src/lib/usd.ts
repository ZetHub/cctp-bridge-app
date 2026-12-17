import { Amount } from "@/lib/models/value-objects/Amount";

const NATIVE_DECIMALS: Record<string, number> = {
	ETH: 18,
	AVAX: 18,
	POL: 18,
	XLM: 7,
	USDC: 6,
	S: 18,
	SEI: 18,
	HYPE: 18,
};

export function decimalsFor(currency: string): number {
	return NATIVE_DECIMALS[currency] ?? 18;
}

export function nativeToUsd(
	amountSubunits: bigint,
	currency: string,
	usdPerToken: number | undefined,
): string | undefined {
	if (!usdPerToken || amountSubunits <= 0n) return undefined;
	const decimals = decimalsFor(currency);
	const a = Amount.fromRaw(amountSubunits, decimals);
	const asNumber = Number(a.toHuman()) || 0;
	const usd = asNumber * usdPerToken;
	if (usd === 0) return "$0.00";
	if (usd < 0.01) return `<$0.01`;
	if (usd < 1) return `$${usd.toFixed(4)}`;
	return `$${usd.toFixed(2)}`;
}

export function usdcAmountToUsd(
	amount: Amount,
	usdPerUsdc: number | undefined,
): string | undefined {
	if (!usdPerUsdc) return undefined;
	const n = Number(amount.toHuman()) || 0;
	const usd = n * usdPerUsdc;
	if (usd === 0) return "$0.00";
	if (usd < 0.01) return "<$0.01";
	if (usd < 1) return `$${usd.toFixed(4)}`;
	return `$${usd.toFixed(2)}`;
}
