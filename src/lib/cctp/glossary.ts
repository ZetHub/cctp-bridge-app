export const GLOSSARY = {
	cctpDomain:
		"Circle's cross-chain domain ID. Each chain has a unique number used inside every CCTP message (Ethereum = 0, Avalanche = 1, OP = 2, Arbitrum = 3, Base = 6, Polygon = 7, Stellar = 27).",
	evmChainId:
		"EVM chain identifier (EIP-155). For example: 1 = Ethereum mainnet, 42161 = Arbitrum, 8453 = Base.",
	usdcToken:
		"The USDC token contract on this chain. ERC-20 on EVM, Stellar Asset Contract (SAC) on Stellar.",
	usdcIssuer:
		"Stellar G-account that issues the underlying USDC trustline. On mainnet this is Circle's official issuer.",
	usdcAssetCode:
		"Asset code used on Stellar, typically the 4-character ticker 'USDC'.",
	tokenMessenger:
		"Circle's V2 TokenMessenger contract. Called on the source chain to burn USDC and emit the cross-chain message.",
	messageTransmitter:
		"Verifies Circle's attestation on the destination chain and triggers the mint via receiveMessage().",
	cctpForwarder:
		"Stellar-only. mintRecipient + destinationCaller both point here; the forwarder mints USDC to itself and atomically forwards to the final recipient encoded in the hook data.",
	rpc: "JSON-RPC endpoint we hit for balance reads, simulations, and (on EVM) transaction receipts.",
	passphrase:
		"Stellar network identifier embedded into every signed transaction so the wallet knows which network it's signing for.",
	irisAttestationApi:
		"Circle's off-chain Iris service. Once your burn is finalized, Iris signs an attestation that the destination's MessageTransmitter will accept.",
	irisFeesApi:
		"Iris endpoint returning the minimum CCTP fee for a given source to destination pair, in basis points.",
	burnTxHash:
		"The source-chain transaction that burned your USDC and emitted the CCTP message.",
	cctpMessage:
		"Raw bytes of the cross-chain message Circle's contracts validate. Combine with the attestation to mint.",
	attestation:
		"Circle's signature over the message. The destination MessageTransmitter checks it before minting.",
	mintTxHash:
		"The destination-chain transaction that released USDC to the recipient.",
	networkFee:
		"Circle's burn fee, charged as a percentage of the amount you're bridging. Quoted in basis points (1 bp = 0.01%). Example: 1 bp on 1 USDC = 0.0001 USDC. Source: Iris /v2/burn/USDC/fees.",
	estimatedTime:
		"Approximate end-to-end time at the chosen finality threshold. Fast takes seconds. Standard takes from seconds to hours, depending on the source chain.",
	route:
		"The source chain to destination chain pair, including the CCTP domain IDs Circle's contracts use internally.",
	finality:
		"Fast Transfer (1000) finalizes in seconds for a small fee. Standard (2000) waits for full source-chain finality, charges no Circle fee. Some source chains only offer Standard.",
	memo: "Optional metadata attached to the source-chain transaction. Stellar supports text (28 chars max), uint64 id, 32-byte hash, or return.",
} as const;

export type GlossaryKey = keyof typeof GLOSSARY;
