"use client";

import { useQuery } from "@tanstack/react-query";
import type { Network } from "@zethub/bridge";
import { Amount } from "@/lib/models/types";
import { usdcToken } from "@/lib/tokens";
import { useApp } from "@/context/AppContext";

export function useBalance(
	network: Network | undefined,
	address: string | undefined,
) {
	const { sdk } = useApp();
	return useQuery({
		queryKey: [
			"usdc-balance",
			network?.environment,
			network?.id,
			address ?? null,
		],
		enabled: Boolean(network && address),
		queryFn: async (): Promise<Amount> => {
			if (!network || !address) {
				throw new Error("missing inputs");
			}
			const token = await usdcToken(sdk, network.id);
			const balance = await sdk.getTokenBalance({ token, address });
			return Amount.fromHuman(balance, token.decimals);
		},
		staleTime: 15_000,
		refetchInterval: 20_000,
	});
}
