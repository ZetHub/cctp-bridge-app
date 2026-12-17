"use client";

import { useCallback, useState } from "react";
import { ChainFamily } from "@zethub/bridge";
import { useWallet as useWalletCtx } from "@/context/WalletContext";
import { stringifyError } from "@/lib/errorMessage";

export interface ConnectResult {
	ok: boolean;
	error?: string;
}

export function useWallet(family: ChainFamily) {
	const { accounts, connectors, connect, disconnect } = useWalletCtx();
	const account = accounts[family];
	const [isConnecting, setIsConnecting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const doConnect = useCallback(
		async (connectorId: string): Promise<ConnectResult> => {
			setError(null);
			setIsConnecting(true);
			try {
				await connect(connectorId);
				return { ok: true };
			} catch (e) {
				const message = stringifyError(e);
				setError(message);
				return { ok: false, error: message };
			} finally {
				setIsConnecting(false);
			}
		},
		[connect],
	);

	const doDisconnect = useCallback(() => disconnect(family), [disconnect, family]);

	return {
		account,
		address: account?.address,
		chainId: account?.chainId,
		connectorId: account?.connectorId,
		isConnected: Boolean(account),
		isConnecting,
		error,
		connectors: connectors(family),
		connect: doConnect,
		disconnect: doDisconnect,
	} as const;
}

export function useEvmWallet() {
	return useWallet(ChainFamily.EVM);
}

export function useStellarWallet() {
	return useWallet(ChainFamily.STELLAR);
}
