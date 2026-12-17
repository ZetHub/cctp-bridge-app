"use client";

import { sileo } from "../ui/sileo";
import { Button } from "../ui/button";
import { EnvToggle } from "../molecules/EnvToggle";
import { WalletButton } from "../molecules/WalletButton";
import { ConnectWalletDialog } from "./ConnectWalletDialog";
import { UsdcBadge } from "../atoms/UsdcBadge";
import { Wallet01, Settings01, Calculator } from "../atoms/Icon";
import { BridgeCalculatorDialog } from "./BridgeCalculatorDialog";
import { ChainFamily } from "@zethub/bridge";
import { useEnvironment } from "../../providers/EnvironmentProvider";
import { useDevMode } from "../../providers/DevModeProvider";
import { useEvmWallet, useStellarWallet } from "../../hooks/useWallets";
import { useNetworks } from "../../hooks/useNetworks";
import { copyToClipboard, checksumEvm, cn } from "@/lib/utils";

export function Header() {
	const { environment, setEnvironment } = useEnvironment();
	const dev = useDevMode();
	const evm = useEvmWallet();
	const stellar = useStellarWallet();
	const networks = useNetworks();

	const evmExplorer = (() => {
		if (!evm.address || !evm.chainId) return undefined;
		const net = networks.find((n) => n.evmChainId === evm.chainId);
		return net
			? `${net.explorerUrl}/address/${checksumEvm(evm.address)}`
			: undefined;
	})();
	const stellarExplorer = (() => {
		if (!stellar.address) return undefined;
		const net = networks.find((n) => n.family === ChainFamily.STELLAR);
		return net ? `${net.explorerUrl}/account/${stellar.address}` : undefined;
	})();

	const copy = async (text?: string) => {
		if (!text) return;
		if (await copyToClipboard(text)) sileo.success({ title: "Address copied" });
	};

	return (
		<header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 pt-8 pb-3">
			<div className="flex shrink-0 items-center gap-3">
				<UsdcBadge size={28} withLabel={false} />
				<div className="leading-tight whitespace-nowrap">
					<p className="text-sm font-semibold text-foreground">CCTP Bridge</p>
					<p className="hidden text-[11px] text-muted-foreground sm:block">
						Circle Cross-Chain Transfer Protocol V2
					</p>
				</div>
			</div>

			<div className="flex flex-wrap items-center justify-end gap-2">
				<EnvToggle environment={environment} onChange={setEnvironment} />
				<div className="hidden items-center gap-1.5 md:flex">
					{evm.address ? (
						(() => {
							const evmAddress = evm.address;
							return (
								<WalletButton
									address={evmAddress}
									walletName={evm.account?.connectorId}
									label="EVM"
									onConnect={() => {}}
									onDisconnect={() => evm.disconnect()}
									onCopy={() => copy(checksumEvm(evmAddress))}
									explorerHref={evmExplorer}
								/>
							);
						})()
					) : (
						<ConnectWalletDialog
							onlyFamily={ChainFamily.EVM}
							trigger={
								<Button variant="outline" size="sm" className="gap-1.5">
									<Wallet01 className="h-3.5 w-3.5" />
									Connect EVM
								</Button>
							}
						/>
					)}
					{stellar.address ? (
						<WalletButton
							address={stellar.address}
							walletName={stellar.account?.connectorId}
							label="Stellar"
							onConnect={() => {}}
							onDisconnect={() => stellar.disconnect()}
							onCopy={() => copy(stellar.address)}
							explorerHref={stellarExplorer}
						/>
					) : (
						<ConnectWalletDialog
							onlyFamily={ChainFamily.STELLAR}
							trigger={
								<Button variant="outline" size="sm" className="gap-1.5">
									<Wallet01 className="h-3.5 w-3.5" />
									Connect Stellar
								</Button>
							}
						/>
					)}
				</div>
				<BridgeCalculatorDialog
					trigger={
						<Button variant="outline" size="sm" className="gap-1.5">
							<Calculator className="h-3.5 w-3.5" />
							Calculator
						</Button>
					}
				/>
				<ConnectWalletDialog
					trigger={
						<Button variant="default" size="sm" className="gap-1.5">
							<Wallet01 className="h-3.5 w-3.5" />
							Wallets
						</Button>
					}
				/>
				<Button
					variant={dev.enabled ? "secondary" : "ghost"}
					size="sm"
					onClick={dev.toggle}
					className={cn("gap-1.5", dev.enabled && "text-primary")}
					aria-pressed={dev.enabled}
					title="Toggle developer details"
				>
					<Settings01 className="h-3.5 w-3.5" />
					Dev
				</Button>
			</div>
		</header>
	);
}
