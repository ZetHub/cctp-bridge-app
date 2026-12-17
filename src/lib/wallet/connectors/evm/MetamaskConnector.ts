import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class MetamaskConnector extends EvmConnectorBase {
	readonly id = "metamask";
	readonly name = "MetaMask";
	readonly iconKey = "metamask";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find(
			(c) =>
				c.id === "metaMaskSDK" ||
				c.id === "io.metamask" ||
				c.id === "metaMask" ||
				(c.id === "injected" && /metamask/i.test(c.name)),
		);
	}
}
