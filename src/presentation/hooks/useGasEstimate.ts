"use client";

import { useQuery } from "@tanstack/react-query";
import type { BridgeRequest } from "@/lib/models/types";
import { useApp } from "@/context/AppContext";

export function useGasEstimate(request: BridgeRequest | undefined) {
	const { gas } = useApp();
	return useQuery({
		queryKey: [
			"gas-estimate",
			request?.source.id,
			request?.destination.id,
			request?.sender,
			request?.amount.raw.toString() ?? "0",
			request?.minFinalityThreshold,
		],
		enabled: Boolean(request),
		queryFn: async () => {
			if (!request) throw new Error("missing request");
			return gas.estimate(request);
		},
		staleTime: 15_000,
		refetchInterval: 20_000,
	});
}
