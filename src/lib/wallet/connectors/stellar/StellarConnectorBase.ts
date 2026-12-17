import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit";
import { ChainFamily } from "@zethub/bridge";
import { WalletConnector, type ConnectedAccount } from "../../WalletConnector";

export abstract class StellarConnectorBase extends WalletConnector {
	abstract readonly id: string;
	abstract readonly name: string;
	abstract readonly walletId: string;
	abstract readonly iconKey: string;
	readonly family = ChainFamily.STELLAR;

	private _cached: ConnectedAccount | null = null;
	private listeners = new Set<(a: ConnectedAccount | null) => void>();
	private pollHandle: ReturnType<typeof setInterval> | null = null;

	async isAvailable(): Promise<boolean> {
		return typeof window !== "undefined";
	}

	async connect(): Promise<ConnectedAccount> {
		StellarWalletsKit.setWallet(this.walletId);
		const { address } = await StellarWalletsKit.getAddress();
		if (!address) throw new Error(`${this.name} returned no address`);
		const account: ConnectedAccount = {
			address,
			family: ChainFamily.STELLAR,
			connectorId: this.id,
		};
		this._cached = account;
		this.emit();
		this.startPolling();
		return account;
	}

	async disconnect(): Promise<void> {
		try {
			await StellarWalletsKit.disconnect();
		} catch {
		}
		this._cached = null;
		this.stopPolling();
		this.emit();
	}

	current(): ConnectedAccount | null {
		return this._cached;
	}

	subscribe(listener: (a: ConnectedAccount | null) => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	async signTransaction(
		xdr: string,
		networkPassphrase: string,
	): Promise<string> {
		StellarWalletsKit.setWallet(this.walletId);
		const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
			networkPassphrase,
		});
		return signedTxXdr;
	}

	private emit(): void {
		for (const listener of this.listeners) listener(this._cached);
	}

	private startPolling(): void {
		if (this.pollHandle) return;
		this.pollHandle = setInterval(async () => {
			try {
				const { address } = await StellarWalletsKit.getAddress();
				if (!address && this._cached) {
					this._cached = null;
					this.emit();
				} else if (address && address !== this._cached?.address) {
					this._cached = {
						address,
						family: ChainFamily.STELLAR,
						connectorId: this.id,
					};
					this.emit();
				}
			} catch {
			}
		}, 5000);
	}

	private stopPolling(): void {
		if (this.pollHandle) {
			clearInterval(this.pollHandle);
			this.pollHandle = null;
		}
	}
}
