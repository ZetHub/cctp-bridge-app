import { NetworkId, type NetworkIdInput } from "@zethub/bridge";

const OVERRIDES: Partial<Record<NetworkIdInput, string | undefined>> = {
	[NetworkId.ETHEREUM]: process.env.NEXT_PUBLIC_RPC_ETHEREUM,
	[NetworkId.ARBITRUM]: process.env.NEXT_PUBLIC_RPC_ARBITRUM,
	[NetworkId.BASE]: process.env.NEXT_PUBLIC_RPC_BASE,
	[NetworkId.AVALANCHE]: process.env.NEXT_PUBLIC_RPC_AVALANCHE,
	[NetworkId.OPTIMISM]: process.env.NEXT_PUBLIC_RPC_OPTIMISM,
	[NetworkId.POLYGON]: process.env.NEXT_PUBLIC_RPC_POLYGON,
	[NetworkId.STELLAR]: process.env.NEXT_PUBLIC_STELLAR_RPC_MAINNET,
	[NetworkId.ETHEREUM_SEPOLIA]: process.env.NEXT_PUBLIC_RPC_ETHEREUM_SEPOLIA,
	[NetworkId.ARBITRUM_SEPOLIA]: process.env.NEXT_PUBLIC_RPC_ARBITRUM_SEPOLIA,
	[NetworkId.BASE_SEPOLIA]: process.env.NEXT_PUBLIC_RPC_BASE_SEPOLIA,
	[NetworkId.AVALANCHE_FUJI]: process.env.NEXT_PUBLIC_RPC_AVALANCHE_FUJI,
	[NetworkId.OPTIMISM_SEPOLIA]: process.env.NEXT_PUBLIC_RPC_OPTIMISM_SEPOLIA,
	[NetworkId.POLYGON_AMOY]: process.env.NEXT_PUBLIC_RPC_POLYGON_AMOY,
	[NetworkId.STELLAR_TESTNET]: process.env.NEXT_PUBLIC_STELLAR_RPC_TESTNET,
};

export function rpcOverrides(): Partial<Record<NetworkIdInput, string[]>> {
	const entries = Object.entries(OVERRIDES).filter(
		(entry): entry is [NetworkIdInput, string] => Boolean(entry[1]),
	);
	return Object.fromEntries(entries.map(([id, url]) => [id, [url]]));
}
