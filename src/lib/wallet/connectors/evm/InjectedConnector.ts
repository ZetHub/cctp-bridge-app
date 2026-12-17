import type { Connector } from "wagmi";
import { EvmConnectorBase } from "./EvmConnectorBase";

export class InjectedConnector extends EvmConnectorBase {
	readonly id = "injected";
	readonly name = "Browser wallet";
	readonly iconKey = "injected";

	protected pickWagmiConnector(): Connector | undefined {
		return this.wagmiConfig.connectors.find((c) => c.id === "injected");
	}
}
