"use client";

import { type ReactNode, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Wallet01, LinkExternal01 } from "../atoms/Icon";
import { Spinner } from "../atoms/Spinner";
import { ChainFamily } from "@zethub/bridge";
import { useWallet } from "../../hooks/useWallets";

interface ConnectWalletDialogProps {
	trigger: ReactNode;
	onlyFamily?: ChainFamily;
	defaultFamily?: ChainFamily;
}

const INSTALL_URLS: Record<string, { name: string; href: string }> = {
	freighter: { name: "Freighter", href: "https://www.freighter.app/" },
	lobstr: {
		name: "Lobstr Signer Extension",
		href: "https://chromewebstore.google.com/detail/lobstr-signer-extension/ldiagbjmlnafbcjblbceajidpfdghlha",
	},
	albedo: { name: "Albedo", href: "https://albedo.link/" },
	xbull: { name: "xBull", href: "https://xbull.app/" },
	metamask: { name: "MetaMask", href: "https://metamask.io/" },
	brave: { name: "Brave Wallet", href: "https://brave.com/wallet/" },
	rabby: { name: "Rabby", href: "https://rabby.io/" },
	phantom: { name: "Phantom", href: "https://phantom.app/" },
	coinbase: {
		name: "Coinbase Wallet",
		href: "https://www.coinbase.com/wallet",
	},
};

function isNotInstalledError(message: string): boolean {
	return /not connected|not installed|not available|not detected|no provider|undefined is not/i.test(
		message,
	);
}

export function ConnectWalletDialog({
	trigger,
	onlyFamily,
	defaultFamily = ChainFamily.EVM,
}: ConnectWalletDialogProps) {
	const [open, setOpen] = useState(false);
	const evm = useWallet(ChainFamily.EVM);
	const stellar = useWallet(ChainFamily.STELLAR);
	const [attemptedConnectorId, setAttemptedConnectorId] = useState<
		string | null
	>(null);

	const Section = ({
		title,
		wallet,
	}: {
		title: string;
		wallet: ReturnType<typeof useWallet>;
	}) => (
		<section className="space-y-2">
			<h4 className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
				{title}
			</h4>
			<div className="grid grid-cols-1 gap-1.5">
				{wallet.connectors.map((c) => {
					const isActive = wallet.connectorId === c.id;
					return (
						<Button
							key={c.id}
							variant="outline"
							size="lg"
							className="justify-between"
							onClick={async () => {
								setAttemptedConnectorId(c.id);
								const result = await wallet.connect(c.id);
								if (result.ok) setOpen(false);
							}}
							disabled={wallet.isConnecting}
						>
							<span className="flex items-center gap-2">
								<Wallet01 className="h-4 w-4 text-muted-foreground" />
								{c.name}
							</span>
							{wallet.isConnecting && attemptedConnectorId === c.id ? (
								<Spinner size={14} />
							) : isActive ? (
								<span className="text-[10px] uppercase tracking-wider text-success">
									Connected
								</span>
							) : null}
						</Button>
					);
				})}
			</div>
			{wallet.error ? (
				<WalletErrorPanel
					message={wallet.error}
					connectorId={attemptedConnectorId ?? undefined}
				/>
			) : null}
		</section>
	);

	const evmSection = { key: "evm", title: "EVM wallets", wallet: evm } as const;
	const stellarSection = {
		key: "stellar",
		title: "Stellar wallets",
		wallet: stellar,
	} as const;

	const sections =
		onlyFamily === ChainFamily.EVM
			? [evmSection]
			: onlyFamily === ChainFamily.STELLAR
				? [stellarSection]
				: defaultFamily === ChainFamily.STELLAR
					? [stellarSection, evmSection]
					: [evmSection, stellarSection];

	const isSingle = sections.length === 1;
	const title = isSingle
		? `Connect a ${sections[0] === stellarSection ? "Stellar" : "EVM"} wallet`
		: "Connect a wallet";
	const description = isSingle
		? sections[0] === stellarSection
			? "Pick a Stellar wallet. Required for any transfer that touches Stellar."
			: "Pick an EVM wallet for Ethereum, Arbitrum, Base, Avalanche, Optimism, or Polygon."
		: "Connect one EVM wallet (for Ethereum-side chains) and one Stellar wallet (for Stellar). You can use them at the same time.";

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) setAttemptedConnectorId(null);
			}}
		>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				{sections.map((s) => (
					<Section key={s.key} title={s.title} wallet={s.wallet} />
				))}
			</DialogContent>
		</Dialog>
	);
}

function WalletErrorPanel({
	message,
	connectorId,
}: {
	message: string;
	connectorId?: string;
}) {
	const meta = connectorId ? INSTALL_URLS[connectorId] : undefined;
	const notInstalled = isNotInstalledError(message);
	const isLobstrNotAuthorized =
		connectorId === "lobstr" &&
		/not connected|no wallet has been connected|permission|denied/i.test(
			message,
		);

	return (
		<div className="rounded-md border border-destructive/30 bg-destructive/[0.07] p-2.5 text-[11px] text-[hsl(0_70%_85%)]">
			<p>{message}</p>

			{isLobstrNotAuthorized ? (
				<div className="mt-2 space-y-1.5 text-muted-foreground">
					<p className="text-foreground/90">
						The Lobstr Signer Extension doesn't expose a programmatic connect.
						Authorize this site manually:
					</p>
					<ol className="list-decimal space-y-0.5 pl-4">
						<li>Click the Lobstr extension icon in your toolbar.</li>
						<li>
							Unlock the extension if needed, then approve this site (
							<code className="mono">
								{typeof window !== "undefined"
									? window.location.host
									: "this site"}
							</code>
							) when prompted.
						</li>
						<li>Come back and click Lobstr again.</li>
					</ol>
				</div>
			) : notInstalled && meta ? (
				<a
					href={meta.href}
					target="_blank"
					rel="noopener noreferrer"
					className="mt-1.5 inline-flex items-center gap-1 text-primary hover:underline"
				>
					Install {meta.name}
					<LinkExternal01 className="h-3 w-3" />
				</a>
			) : null}

			{!isLobstrNotAuthorized && connectorId === "lobstr" ? (
				<p className="mt-1.5 text-muted-foreground">
					Lobstr on web needs the Signer Extension, which is separate from the
					Lobstr mobile app.
				</p>
			) : null}
		</div>
	);
}
