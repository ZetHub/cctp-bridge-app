import type { Config, Connector } from "wagmi";
import {
	connect as wagmiConnect,
	disconnect as wagmiDisconnect,
	getAccount,
	watchAccount,
} from "wagmi/actions";
import { ChainFamily } from "@zethub/bridge";
import { WalletConnector, type ConnectedAccount } from "../../WalletConnector";

export abstract class EvmConnectorBase extends WalletConnector {
	abstract readonly id: string;
	abstract readonly name: string;
	readonly family = ChainFamily.EVM;
	abstract readonly iconKey: string;

	private _cached: ConnectedAccount | null = null;
	private listeners = new Set<(a: ConnectedAccount | null) => void>();
	private stopWatching: (() => void) | null = null;

	constructor(protected readonly wagmiConfig: Config) {
		super();
		this.refreshFromAccount();
		this.stopWatching = watchAccount(this.wagmiConfig, {
			onChange: () => this.refreshFromAccount(),
		});
	}

	protected abstract pickWagmiConnector(): Connector | undefined;

	async isAvailable(): Promise<boolean> {
		return Boolean(this.pickWagmiConnector());
	}

	async connect(): Promise<ConnectedAccount> {
		const connector = this.pickWagmiConnector();
		if (!connector) throw new Error(`${this.name} is not available`);
		const result = await wagmiConnect(this.wagmiConfig, { connector });
		const account: ConnectedAccount = {
			address: result.accounts[0],
			family: ChainFamily.EVM,
			connectorId: this.id,
			chainId: result.chainId,
		};
		this._cached = account;
		this.emit();
		return account;
	}

	async disconnect(): Promise<void> {
		const connector = this.pickWagmiConnector();
		await wagmiDisconnect(this.wagmiConfig, connector ? { connector } : {});
		this._cached = null;
		this.emit();
	}

	current(): ConnectedAccount | null {
		return this._cached;
	}

	subscribe(listener: (account: ConnectedAccount | null) => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private refreshFromAccount(): void {
		const account = getAccount(this.wagmiConfig);
		if (
			account.status === "connected" &&
			account.address &&
			account.connector?.id === this.pickWagmiConnector()?.id
		) {
			const next: ConnectedAccount = {
				address: account.address,
				family: ChainFamily.EVM,
				connectorId: this.id,
				chainId: account.chainId,
			};
			if (!this._cached || this._cached.address !== next.address) {
				this._cached = next;
				this.emit();
			}
			return;
		}
		if (this._cached) {
			this._cached = null;
			this.emit();
		}
	}

	protected emit(): void {
		for (const listener of this.listeners) listener(this._cached);
	}

	dispose(): void {
		this.stopWatching?.();
		this.listeners.clear();
	}
}
