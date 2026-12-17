"use client";

import { Button } from "../ui/button";
import { Wallet01, Copy01, LinkExternal01 } from "../atoms/Icon";
import { Spinner } from "../atoms/Spinner";
import { shortAddress } from "@/lib/utils";

interface WalletButtonProps {
	address?: string;
	isConnecting?: boolean;
	label: string;
	walletName?: string;
	onConnect: () => void;
	onDisconnect: () => void;
	onCopy?: () => void;
	explorerHref?: string;
}

export function WalletButton({
	address,
	isConnecting,
	label,
	walletName,
	onConnect,
	onDisconnect,
	onCopy,
	explorerHref,
}: WalletButtonProps) {
	if (!address) {
		return (
			<Button
				variant="outline"
				size="sm"
				onClick={onConnect}
				disabled={isConnecting}
				className="gap-1.5 whitespace-nowrap"
			>
				{isConnecting ? (
					<Spinner size={13} />
				) : (
					<Wallet01 className="h-3.5 w-3.5" />
				)}
				Connect {label}
			</Button>
		);
	}

	return (
		<div className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-border bg-card py-1 pr-1 pl-2.5">
			<span className="flex shrink-0 items-center gap-1.5">
				<span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
				<span className="text-[10px] uppercase tracking-wide text-muted-foreground">
					{walletName ?? label}
				</span>
			</span>
			<span className="mono shrink-0 text-xs font-medium text-foreground/90">
				{shortAddress(address)}
			</span>
			{onCopy ? (
				<button
					type="button"
					onClick={onCopy}
					className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
					aria-label="Copy address"
				>
					<Copy01 className="h-3.5 w-3.5" />
				</button>
			) : null}
			{explorerHref ? (
				<a
					href={explorerHref}
					target="_blank"
					rel="noopener noreferrer"
					className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
					aria-label="View on explorer"
				>
					<LinkExternal01 className="h-3.5 w-3.5" />
				</a>
			) : null}
			<button
				type="button"
				onClick={onDisconnect}
				className="shrink-0 rounded px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
			>
				Disconnect
			</button>
		</div>
	);
}
