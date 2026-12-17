import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class RabbyConnector extends EvmConnectorBase {
	readonly id = "rabby";
	readonly name = "Rabby";
	readonly iconKey = "rabby";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find(
			(c) =>
				c.id === "rabby" ||
				c.id === "io.rabby" ||
				(c.id === "injected" && /rabby/i.test(c.name)),
		);
	}
}
