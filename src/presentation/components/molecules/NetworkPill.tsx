"use client";

import * as React from "react";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { ChainIcon } from "../atoms/ChainIcon";
import { ChevronDown } from "../atoms/Icon";
import { cn } from "@/lib/utils";

interface NetworkPillProps
	extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
	network?: Network;
	ariaLabel: string;
}

export const NetworkPill = React.forwardRef<
	HTMLButtonElement,
	NetworkPillProps
>(({ network, ariaLabel, className, disabled, ...rest }, ref) => {
	const subtitle =
		network?.family === ChainFamily.EVM && network.evmChainId
			? `Chain ${network.evmChainId}`
			: null;

	return (
		<button
			ref={ref}
			type="button"
			disabled={disabled}
			aria-label={ariaLabel}
			className={cn(
				"group flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-foreground/20 hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
				className,
			)}
			{...rest}
		>
			<div className="flex items-center gap-2.5 min-w-0">
				{network ? (
					<ChainIcon network={network} size={26} />
				) : (
					<span className="h-[26px] w-[26px] rounded-full border border-dashed border-border" />
				)}
				<span className="truncate text-sm font-semibold text-foreground">
					{network?.name ?? "Select network"}
				</span>
			</div>
			<div className="flex items-center gap-2 shrink-0">
				{subtitle ? (
					<span className="hidden sm:inline text-[10px] uppercase tracking-wider text-muted-foreground mono">
						{subtitle}
					</span>
				) : null}
				<ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
			</div>
		</button>
	);
});
NetworkPill.displayName = "NetworkPill";
