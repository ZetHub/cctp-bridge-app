import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class PhantomConnector extends EvmConnectorBase {
	readonly id = "phantom";
	readonly name = "Phantom";
	readonly iconKey = "phantom";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find(
			(c) =>
				c.id === "phantom" ||
				c.id === "app.phantom" ||
				(c.id === "injected" && /phantom/i.test(c.name)),
		);
	}
}
