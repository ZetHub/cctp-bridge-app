import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class WalletConnectConnector extends EvmConnectorBase {
	readonly id = "walletconnect";
	readonly name = "WalletConnect";
	readonly iconKey = "walletconnect";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find((c) => c.id === "walletConnect");
	}
}
