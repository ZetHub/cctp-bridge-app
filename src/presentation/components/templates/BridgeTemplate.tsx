"use client";

import { Header } from "../organisms/Header";
import { BridgeCard } from "../organisms/BridgeCard";
import { TransferList } from "../organisms/TransferList";

export function BridgeTemplate() {
	return (
		<div className="min-h-screen w-full">
			<Header />
			<main className="mx-auto flex w-full max-w-6xl flex-col items-center px-6 pb-24 pt-6">
				<div className="mb-8 max-w-xl text-center">
					<h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-[34px]">
						Move native USDC across chains
					</h1>
					<p className="mt-2 text-sm text-muted-foreground">
						Burn on the source, get an attestation from Circle, mint on the
						destination. No wrapped tokens. Supports Ethereum, Arbitrum, Base,
						Avalanche, Optimism, Polygon and Stellar.
					</p>
				</div>
				<div className="grid w-full max-w-xl gap-5">
					<BridgeCard />
					<TransferList />
				</div>
			</main>
		</div>
	);
}
