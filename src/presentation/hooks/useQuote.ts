"use client";

import { useQuery } from "@tanstack/react-query";
import { FinalityThreshold, type Network } from "@zethub/bridge";
import { usdcToken } from "@/lib/tokens";
import { useEnvironment } from "../providers/EnvironmentProvider";
import { useApp } from "@/context/AppContext";

export function useQuote(
	source: Network | undefined,
	destination: Network | undefined,
	minFinalityThreshold: number,
) {
	const { environment } = useEnvironment();
	const { sdk } = useApp();
	return useQuery({
		queryKey: [
			"cctp-quote",
			environment,
			source?.id,
			destination?.id,
			minFinalityThreshold,
		],
		enabled: Boolean(source && destination),
		queryFn: async () => {
			if (!source || !destination) {
				throw new Error("missing inputs");
			}
			const [sourceToken, destinationToken] = await Promise.all([
				usdcToken(sdk, source.id),
				usdcToken(sdk, destination.id),
			]);
			return sdk.bridge.quote({
				sourceToken,
				destinationToken,
				minFinalityThreshold:
					minFinalityThreshold === FinalityThreshold.STANDARD
						? FinalityThreshold.STANDARD
						: FinalityThreshold.FAST,
			});
		},
		staleTime: 60_000,
	});
}
