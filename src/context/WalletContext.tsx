"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { ChainFamily } from "@zethub/bridge";
import type { ConnectedAccount } from "@/lib/wallet/WalletConnector";
import type { WalletConnector } from "@/lib/wallet/WalletConnector";
import { useApp } from "./AppContext";

export interface WalletValue {
	accounts: Record<ChainFamily, ConnectedAccount | null>;
	connectors: (family?: ChainFamily) => readonly WalletConnector[];
	connect: (connectorId: string) => Promise<ConnectedAccount>;
	disconnect: (family?: ChainFamily) => Promise<void>;
}

const WalletContext = createContext<WalletValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
	const { wallets } = useApp();
	const [evmAccount, setEvmAccount] = useState<ConnectedAccount | null>(
		() => wallets.active(ChainFamily.EVM),
	);
	const [stellarAccount, setStellarAccount] = useState<ConnectedAccount | null>(
		() => wallets.active(ChainFamily.STELLAR),
	);

	useEffect(() => {
		const unsubEvm = wallets.subscribe(ChainFamily.EVM, setEvmAccount);
		const unsubStellar = wallets.subscribe(
			ChainFamily.STELLAR,
			setStellarAccount,
		);
		return () => {
			unsubEvm();
			unsubStellar();
		};
	}, [wallets]);

	const connect = useCallback(
		(connectorId: string) => wallets.connect(connectorId),
		[wallets],
	);
	const disconnect = useCallback(
		(family?: ChainFamily) => wallets.disconnect(family),
		[wallets],
	);
	const connectors = useCallback(
		(family?: ChainFamily) => wallets.connectors(family),
		[wallets],
	);

	const value = useMemo<WalletValue>(
		() => ({
			accounts: {
				[ChainFamily.EVM]: evmAccount,
				[ChainFamily.STELLAR]: stellarAccount,
			},
			connectors,
			connect,
			disconnect,
		}),
		[evmAccount, stellarAccount, connectors, connect, disconnect],
	);

	return (
		<WalletContext.Provider value={value}>{children}</WalletContext.Provider>
	);
}

export function useWallet(): WalletValue {
	const ctx = useContext(WalletContext);
	if (!ctx) {
		throw new Error("useWallet must be used inside WalletProvider");
	}
	return ctx;
}
