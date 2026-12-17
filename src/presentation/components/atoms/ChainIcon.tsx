import type { Network } from "@zethub/bridge";
import { cn } from "@/lib/utils";

const CHAIN_LOGO_BY_ID: Record<string, string> = {
	ethereum: "/chains/ethereum.svg",
	arbitrum: "/chains/arbitrum.svg",
	optimism: "/chains/optimism.svg",
	base: "/chains/base.svg",
	avalanche: "/chains/avalanche.svg",
	polygon: "/chains/polygon.svg",
	stellar: "/chains/stellar.svg",
	unichain: "/chains/unichain.svg",
	linea: "/chains/linea.svg",
	codex: "/chains/codex.svg",
	sonic: "/chains/sonic.svg",
	worldchain: "/chains/worldchain.svg",
	sei: "/chains/sei.svg",
	hyperevm: "/chains/hyperevm.svg",
};

const CHAIN_BG_BY_ID: Record<string, string> = {
	stellar: "#FFFFFF",
	linea: "#FFFFFF",
	hyperevm: "#072723",
	sei: "#FFFFFF",
	sonic: "#FFFFFF",
	worldchain: "#FFFFFF",
};

const CHAIN_PAD_RATIO_BY_ID: Record<string, number> = {
	linea: 0.18,
	hyperevm: 0.16,
	sei: 0.18,
	sonic: 0.16,
	worldchain: 0.14,
};

function baseId(id: string): string {
	return id.replace(/-(sepolia|fuji|amoy|testnet)$/, "");
}

function logoFor(id: string): string | undefined {
	return CHAIN_LOGO_BY_ID[baseId(id)];
}

function bgFor(id: string): string | undefined {
	return CHAIN_BG_BY_ID[baseId(id)];
}

function padRatioFor(id: string): number {
	return CHAIN_PAD_RATIO_BY_ID[baseId(id)] ?? 0;
}

export function ChainIcon({
	network,
	size = 28,
	className,
}: {
	network: Network;
	size?: number;
	className?: string;
}) {
	const src = logoFor(network.id);
	const bg = bgFor(network.id);
	const initials = network.shortName.slice(0, 3).toUpperCase();
	const padFromBg = src && bg ? size * 0.08 : 0;
	const padFromChain = src ? size * padRatioFor(network.id) : 0;
	const pad = Math.round(Math.max(padFromBg, padFromChain));
	return (
		<span
			role="img"
			aria-label={network.name}
			className={cn(
				"relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-card",
				className,
			)}
			style={{
				width: size,
				height: size,
				minWidth: size,
				minHeight: size,
				flexShrink: 0,
				backgroundColor: bg ?? undefined,
				padding: pad || undefined,
			}}
		>
			{src ? (
				// biome-ignore lint/performance/noImgElement: static SVG from /public, no next/image optimization needed
				<img
					src={src}
					alt={network.name}
					width={size}
					height={size}
					className="h-full w-full object-contain"
				/>
			) : (
				<span
					className="font-semibold leading-none text-foreground/85"
					style={{ fontSize: Math.max(9, Math.floor(size * 0.34)) }}
				>
					{initials}
				</span>
			)}
		</span>
	);
}
