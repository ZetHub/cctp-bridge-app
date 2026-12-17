import type { ErrorCode } from "./codes";

export const ErrorMessage: Record<ErrorCode, string> = {
	AMOUNT_REQUIRED: "Enter an amount.",
	AMOUNT_INVALID: "Enter a valid number.",
	AMOUNT_TOO_SMALL: "Amount must be greater than zero.",
	AMOUNT_EXCEEDS_BALANCE: "Amount exceeds your USDC balance.",
	RECIPIENT_REQUIRED: "Enter a recipient address.",
	RECIPIENT_INVALID_EVM:
		"Recipient must be a 0x-prefixed Ethereum-style address (40 hex characters).",
	RECIPIENT_INVALID_STELLAR:
		"Recipient must be a Stellar address starting with G (account) or C (contract).",
	MEMO_INVALID_TEXT: "Memo text must be 28 bytes or fewer. Accents and emoji use more than one.",
	MEMO_INVALID_ID: "Memo ID must be an unsigned 64-bit integer.",
	MEMO_INVALID_HASH: "Memo hash/return must be 32 bytes (64 hex characters).",
	SAME_SOURCE_DESTINATION: "Source and destination must be different chains.",
	MISSING_SOURCE: "Pick a source chain.",
	MISSING_DESTINATION: "Pick a destination chain.",
	WALLET_NOT_AVAILABLE:
		"Wallet not detected. Install the extension or pick another wallet.",
	WALLET_NOT_CONNECTED: "Connect a wallet to continue.",
	WALLET_CONNECT_REJECTED: "Wallet connection was rejected.",
	WALLET_SIGN_REJECTED: "Transaction was rejected in the wallet.",
	WRONG_NETWORK: "Switch your wallet to the correct network.",
	UNKNOWN_CONNECTOR: "That wallet connector isn't registered.",
	MISSING_FORWARDER:
		"Stellar network is missing the CctpForwarder configuration.",
	RPC_ERROR: "RPC request failed. Check your network and retry.",
	RPC_TIMEOUT: "RPC request timed out. Retrying with a fallback endpoint.",
	ATTESTATION_TIMEOUT:
		"Timed out waiting for Circle to issue the attestation. Your transfer is safe; retry the mint step.",
	NO_BRIDGE_STRATEGY: "No bridge route is registered for this chain pair.",
	APPROVE_FAILED: "USDC approval failed. Try again.",
	BURN_FAILED: "Burn transaction failed on the source chain.",
	MINT_FAILED: "Mint transaction failed on the destination chain.",
	TX_REVERTED: "On-chain transaction reverted.",
	UNKNOWN: "Something went wrong. Check the developer console for details.",
};
