import type { ChainFamily } from "@zethub/bridge";

export interface ConnectedAccount {
	address: string;
	family: ChainFamily;
	connectorId: string;
	chainId?: number;
}

export abstract class WalletConnector {
	abstract readonly id: string;
	abstract readonly name: string;
	abstract readonly family: ChainFamily;
	abstract readonly iconKey?: string;

	abstract isAvailable(): Promise<boolean>;
	abstract connect(): Promise<ConnectedAccount>;
	abstract disconnect(): Promise<void>;
	abstract current(): ConnectedAccount | null;
	abstract subscribe(
		listener: (account: ConnectedAccount | null) => void,
	): () => void;
	signTransaction?(xdr: string, networkPassphrase: string): Promise<string>;
}
