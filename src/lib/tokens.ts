import { AssetSymbol, type TokenWithChainDetails, type ZetHubBridge } from "@zethub/bridge";
import { BridgeError } from "@/errors";

export async function usdcToken(
	sdk: ZetHubBridge,
	networkId: string,
): Promise<TokenWithChainDetails> {
	const tokens = await sdk.tokensByChain(networkId);
	const usdc = tokens.find((token) => token.symbol === AssetSymbol.USDC);
	if (!usdc) {
		throw new BridgeError("UNKNOWN", `USDC is not available on ${networkId}`);
	}
	return usdc;
}
