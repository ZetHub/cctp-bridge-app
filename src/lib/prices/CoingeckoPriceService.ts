export type PriceSymbol =
	| "ETH"
	| "AVAX"
	| "POL"
	| "XLM"
	| "USDC"
	| "S"
	| "SEI"
	| "HYPE";

export type PriceMap = Partial<Record<PriceSymbol, number>>;

const COINGECKO_ID: Record<PriceSymbol, string> = {
	ETH: "ethereum",
	AVAX: "avalanche-2",
	POL: "matic-network",
	XLM: "stellar",
	USDC: "usd-coin",
	S: "sonic-3",
	SEI: "sei-network",
	HYPE: "hyperliquid",
};

export class CoingeckoPriceService {
	async getPrices(symbols: readonly PriceSymbol[]): Promise<PriceMap> {
		const ids = Array.from(new Set(symbols.map((s) => COINGECKO_ID[s]))).join(
			",",
		);
		if (!ids) return {};
		const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;
		try {
			const res = await fetch(url, {
				headers: { Accept: "application/json" },
				cache: "no-store",
			});
			if (!res.ok) return {};
			const body = (await res.json()) as Record<string, { usd?: number }>;
			const out: PriceMap = {};
			for (const sym of symbols) {
				const id = COINGECKO_ID[sym];
				const price = body[id]?.usd;
				if (typeof price === "number") out[sym] = price;
			}
			return out;
		} catch {
			return {};
		}
	}
}
