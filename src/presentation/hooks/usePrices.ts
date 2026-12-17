"use client";

import { useQuery } from "@tanstack/react-query";
import type { PriceSymbol } from "@/lib/prices/CoingeckoPriceService";
import { useApp } from "@/context/AppContext";

export function usePrices(symbols: readonly PriceSymbol[]) {
	const { prices } = useApp();
	const sortedKey = [...new Set(symbols)].sort().join(",");
	return useQuery({
		queryKey: ["coingecko-prices", sortedKey],
		enabled: symbols.length > 0,
		queryFn: () => prices.getPrices(symbols),
		staleTime: 60_000,
		refetchInterval: 120_000,
	});
}
