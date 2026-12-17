import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class BraveConnector extends EvmConnectorBase {
	readonly id = "brave";
	readonly name = "Brave Wallet";
	readonly iconKey = "brave";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find(
			(c) =>
				c.id === "braveWallet" ||
				c.id === "com.brave.wallet" ||
				(c.id === "injected" && /brave/i.test(c.name)),
		);
	}
}
