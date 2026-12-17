import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class CoinbaseConnector extends EvmConnectorBase {
	readonly id = "coinbase";
	readonly name = "Coinbase Wallet";
	readonly iconKey = "coinbase";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find((c) => c.id === "coinbaseWallet");
	}
}
