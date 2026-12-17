"use client";

import { createContext, type ReactNode, useContext, useMemo } from "react";
import {
	IrisAttestationService,
	NetworkService,
	ZetHubBridge,
	type Environment,
} from "@zethub/bridge";
import { wagmiConfig } from "@/lib/wagmiConfig";
import { rpcOverrides } from "@/lib/rpcOverrides";

import { WalletService } from "@/lib/wallet/WalletService";
import type { WalletConnector } from "@/lib/wallet/WalletConnector";
import { MetamaskConnector } from "@/lib/wallet/connectors/evm/MetamaskConnector";
import { BraveConnector } from "@/lib/wallet/connectors/evm/BraveConnector";
import { RabbyConnector } from "@/lib/wallet/connectors/evm/RabbyConnector";
import { PhantomConnector } from "@/lib/wallet/connectors/evm/PhantomConnector";
import { InjectedConnector } from "@/lib/wallet/connectors/evm/InjectedConnector";
import { WalletConnectConnector } from "@/lib/wallet/connectors/evm/WalletConnectConnector";
import { CoinbaseConnector } from "@/lib/wallet/connectors/evm/CoinbaseConnector";
import { StellarKitClient } from "@/lib/wallet/connectors/stellar/StellarKitClient";
import { FreighterConnector } from "@/lib/wallet/connectors/stellar/FreighterConnector";
import { LobstrConnector } from "@/lib/wallet/connectors/stellar/LobstrConnector";
import { AlbedoConnector } from "@/lib/wallet/connectors/stellar/AlbedoConnector";
import { XBullConnector } from "@/lib/wallet/connectors/stellar/XBullConnector";

import { GasService } from "@/lib/gas/GasService";
import { CoingeckoPriceService } from "@/lib/prices/CoingeckoPriceService";
import { BridgeExecutor } from "@/lib/bridge/BridgeExecutor";

import type { TransferRepository } from "@/lib/storage/TransferRepository";
import { createTransferRepository } from "@/lib/storage/createTransferRepository";
import { TransferService } from "@/lib/transfers/TransferService";
import { ResumeTransfer } from "@/lib/transfers/ResumeTransfer";
import { useEnvironment } from "@/presentation/providers/EnvironmentProvider";

export interface AppValue {
	environment: Environment;
	sdk: ZetHubBridge;
	networks: NetworkService;
	wallets: WalletService;
	irisHost: string;
	gas: GasService;
	prices: CoingeckoPriceService;
	bridge: BridgeExecutor;
	transferRepo: TransferRepository;
	transfers: TransferService;
	resumeTransfer: ResumeTransfer;
}

function build(environment: Environment): AppValue {
	new StellarKitClient(environment);
	const walletConnectors: WalletConnector[] = [
		new MetamaskConnector(wagmiConfig),
		new BraveConnector(wagmiConfig),
		new RabbyConnector(wagmiConfig),
		new PhantomConnector(wagmiConfig),
		new CoinbaseConnector(wagmiConfig),
		new WalletConnectConnector(wagmiConfig),
		new InjectedConnector(wagmiConfig),
		new FreighterConnector(),
		new LobstrConnector(),
		new AlbedoConnector(),
		new XBullConnector(),
	];
	const wallets = new WalletService(walletConnectors);
	const sdk = new ZetHubBridge({ environment, rpc: rpcOverrides() });
	const bridge = new BridgeExecutor(sdk, wallets, wagmiConfig);
	const transferRepo = createTransferRepository();
	const transfers = new TransferService(transferRepo);

	return {
		environment,
		sdk,
		networks: new NetworkService(),
		wallets,
		irisHost: new IrisAttestationService().host(environment),
		gas: new GasService(),
		prices: new CoingeckoPriceService(),
		bridge,
		transferRepo,
		transfers,
		resumeTransfer: new ResumeTransfer(transfers, bridge),
	};
}

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
	const { environment } = useEnvironment();
	const value = useMemo(() => build(environment), [environment]);
	return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
	const ctx = useContext(AppContext);
	if (!ctx) {
		throw new Error("useApp must be used inside AppProvider");
	}
	return ctx;
}

export const useSdk = () => {
	const { sdk, environment } = useApp();
	return { sdk, environment };
};
