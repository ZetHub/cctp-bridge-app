"use client";

import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { checksumEvm } from "@/lib/utils";

export function addressExplorerLink(
	network: Network | undefined,
	address: string | undefined,
): string | undefined {
	if (!network || !address) return undefined;
	if (network.family === ChainFamily.EVM) {
		return `${network.explorerUrl}/address/${checksumEvm(address)}`;
	}
	if (/^G[A-Z2-7]{55}$/.test(address)) {
		return `${network.explorerUrl}/account/${address}`;
	}
	if (/^C[A-Z2-7]{55}$/.test(address)) {
		return `${network.explorerUrl}/contract/${address}`;
	}
	return undefined;
}

export function txExplorerLink(
	network: Network | undefined,
	txHash: string | undefined,
): string | undefined {
	if (!network || !txHash) return undefined;
	return `${network.explorerUrl}/tx/${txHash}`;
}
