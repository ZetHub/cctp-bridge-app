import {
	getPublicKey,
	isConnected,
	signTransaction,
} from "@lobstrco/signer-extension-api";
import { LOBSTR_ID } from "@creit.tech/stellar-wallets-kit/modules/lobstr";
import { ChainFamily } from "@zethub/bridge";
import { WalletConnector, type ConnectedAccount } from "../../WalletConnector";

export class LobstrConnector extends WalletConnector {
	readonly id = "lobstr";
	readonly name = "Lobstr";
	readonly walletId = LOBSTR_ID;
	readonly iconKey = "lobstr";
	readonly family = ChainFamily.STELLAR;

	private _cached: ConnectedAccount | null = null;
	private listeners = new Set<(a: ConnectedAccount | null) => void>();
	private pollHandle: ReturnType<typeof setInterval> | null = null;

	async isAvailable(): Promise<boolean> {
		if (typeof window === "undefined") return false;
		try {
			return await isConnected();
		} catch {
			return false;
		}
	}

	async connect(): Promise<ConnectedAccount> {
		if (typeof window === "undefined") {
			throw new Error("Lobstr is only available in the browser");
		}
		try {
			await isConnected();
		} catch {
		}
		const address = await getPublicKey();
		if (!address) throw new Error("Lobstr returned no address");
		this._cached = {
			address,
			family: ChainFamily.STELLAR,
			connectorId: this.id,
		};
		this.emit();
		this.startPolling();
		return this._cached;
	}

	async disconnect(): Promise<void> {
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

	async signTransaction(xdr: string): Promise<string> {
		return signTransaction(xdr);
	}

	private emit(): void {
		for (const listener of this.listeners) listener(this._cached);
	}

	private startPolling(): void {
		if (this.pollHandle) return;
		this.pollHandle = setInterval(async () => {
			try {
				const ok = await isConnected();
				if (!ok && this._cached) {
					this._cached = null;
					this.emit();
				}
			} catch {
			}
		}, 8000);
	}

	private stopPolling(): void {
		if (this.pollHandle) {
			clearInterval(this.pollHandle);
			this.pollHandle = null;
		}
	}
}
