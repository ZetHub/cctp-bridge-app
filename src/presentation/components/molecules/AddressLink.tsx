"use client";

import { LinkExternal01 } from "../atoms/Icon";
import { cn, shortAddress } from "@/lib/utils";

interface AddressLinkProps {
	address?: string;
	href?: string;
	className?: string;
	short?: boolean;
}

export function AddressLink({
	address,
	href,
	className,
	short = true,
}: AddressLinkProps) {
	if (!address) return null;
	const display = short ? shortAddress(address) : address;
	const inner = (
		<span className="mono text-xs text-foreground/90">{display}</span>
	);
	if (!href) {
		return (
			<span className={cn("inline-flex items-center gap-1", className)}>
				{inner}
			</span>
		);
	}
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={cn(
				"inline-flex items-center gap-1 text-foreground/90 transition-colors hover:text-foreground",
				className,
			)}
		>
			{inner}
			<LinkExternal01 className="h-3 w-3 text-muted-foreground" />
		</a>
	);
}
