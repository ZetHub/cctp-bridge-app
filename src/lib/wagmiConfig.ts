import { http, fallback, createConfig } from "wagmi";
import {
	mainnet,
	arbitrum,
	base,
	avalanche,
	optimism,
	polygon,
	unichain,
	linea,
	codex,
	sonic,
	worldchain,
	sei,
	hyperEvm,
	sepolia,
	arbitrumSepolia,
	baseSepolia,
	avalancheFuji,
	optimismSepolia,
	polygonAmoy,
} from "wagmi/chains";
import { injected, walletConnect, coinbaseWallet } from "wagmi/connectors";
import { DEFAULT_NETWORKS, Environment } from "@zethub/bridge";

const WC_PROJECT_ID = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";

function transportFor(chainId: number) {
	const allNetworks = [
		...DEFAULT_NETWORKS[Environment.MAINNET],
		...DEFAULT_NETWORKS[Environment.TESTNET],
	];
	const net = allNetworks.find((n) => n.evmChainId === chainId);
	if (!net) {
		return http();
	}
	return fallback(
		net.rpcUrls.map((url) => http(url, { retryCount: 2, retryDelay: 250 })),
		{ rank: false, retryCount: 1 },
	);
}

const connectors = [
	injected({ target: "metaMask", shimDisconnect: true }),
	injected({ target: "braveWallet", shimDisconnect: true }),
	injected({ target: "rabby", shimDisconnect: true }),
	injected({ target: "phantom", shimDisconnect: true }),
	injected({ shimDisconnect: true }),
	coinbaseWallet({ appName: "CCTP Bridge" }),
	...(WC_PROJECT_ID
		? [walletConnect({ projectId: WC_PROJECT_ID, showQrModal: true })]
		: []),
];

export const wagmiConfig = createConfig({
	chains: [
		mainnet,
		arbitrum,
		base,
		avalanche,
		optimism,
		polygon,
		unichain,
		linea,
		codex,
		sonic,
		worldchain,
		sei,
		hyperEvm,
		sepolia,
		arbitrumSepolia,
		baseSepolia,
		avalancheFuji,
		optimismSepolia,
		polygonAmoy,
	],
	connectors,
	ssr: true,
	multiInjectedProviderDiscovery: true,
	transports: {
		[mainnet.id]: transportFor(mainnet.id),
		[arbitrum.id]: transportFor(arbitrum.id),
		[base.id]: transportFor(base.id),
		[avalanche.id]: transportFor(avalanche.id),
		[optimism.id]: transportFor(optimism.id),
		[polygon.id]: transportFor(polygon.id),
		[unichain.id]: transportFor(unichain.id),
		[linea.id]: transportFor(linea.id),
		[codex.id]: transportFor(codex.id),
		[sonic.id]: transportFor(sonic.id),
		[worldchain.id]: transportFor(worldchain.id),
		[sei.id]: transportFor(sei.id),
		[hyperEvm.id]: transportFor(hyperEvm.id),
		[sepolia.id]: transportFor(sepolia.id),
		[arbitrumSepolia.id]: transportFor(arbitrumSepolia.id),
		[baseSepolia.id]: transportFor(baseSepolia.id),
		[avalancheFuji.id]: transportFor(avalancheFuji.id),
		[optimismSepolia.id]: transportFor(optimismSepolia.id),
		[polygonAmoy.id]: transportFor(polygonAmoy.id),
	},
});

declare module "wagmi" {
	interface Register {
		config: typeof wagmiConfig;
	}
}
