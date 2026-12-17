"use client";

import type { ReactNode } from "react";
import { Environment } from "@zethub/bridge";
import { EnvironmentProvider } from "./EnvironmentProvider";
import { WagmiProviders } from "./WagmiProviders";
import { AppProvider } from "@/context/AppContext";
import { WalletProvider } from "@/context/WalletContext";
import { TransfersProvider } from "@/context/TransfersContext";
import { BridgeProvider } from "@/context/BridgeContext";
import { DevModeProvider } from "./DevModeProvider";
import { TooltipProvider } from "../components/ui/tooltip";

export function AppProviders({ children }: { children: ReactNode }) {
	return (
		<EnvironmentProvider defaultEnvironment={Environment.TESTNET}>
			<WagmiProviders>
				<AppProvider>
					<WalletProvider>
						<TransfersProvider>
							<BridgeProvider>
								<DevModeProvider>
									<TooltipProvider
										delayDuration={150}
										skipDelayDuration={250}
									>
										{children}
									</TooltipProvider>
								</DevModeProvider>
							</BridgeProvider>
						</TransfersProvider>
					</WalletProvider>
				</AppProvider>
			</WagmiProviders>
		</EnvironmentProvider>
	);
}
