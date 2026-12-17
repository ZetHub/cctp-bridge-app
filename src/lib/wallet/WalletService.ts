import type { ChainFamily } from "@zethub/bridge";
import type { ConnectedAccount, WalletConnector } from "./WalletConnector";

export class WalletService {
	private active_: Map<ChainFamily, WalletConnector> = new Map();
	private listeners: Map<
		ChainFamily,
		Set<(a: ConnectedAccount | null) => void>
	> = new Map();
	private cleanupBySrc: Map<WalletConnector, () => void> = new Map();

	constructor(private readonly _connectors: readonly WalletConnector[]) {
		for (const c of _connectors) {
			const cleanup = c.subscribe((account) => {
				if (account) {
					this.active_.set(c.family, c);
				} else if (this.active_.get(c.family) === c) {
					this.active_.delete(c.family);
				}
				this.emit(c.family, account);
			});
			this.cleanupBySrc.set(c, cleanup);
			const current = c.current();
			if (current) this.active_.set(c.family, c);
		}
	}

	connectors(family?: ChainFamily): readonly WalletConnector[] {
		if (!family) return this._connectors;
		return this._connectors.filter((c) => c.family === family);
	}

	connector(id: string): WalletConnector | undefined {
		return this._connectors.find((c) => c.id === id);
	}

	active(family: ChainFamily): ConnectedAccount | null {
		return this.active_.get(family)?.current() ?? null;
	}

	async connect(connectorId: string): Promise<ConnectedAccount> {
		const connector = this.connector(connectorId);
		if (!connector) {
			throw new Error(`Unknown wallet connector: ${connectorId}`);
		}
		const account = await connector.connect();
		this.active_.set(connector.family, connector);
		this.emit(connector.family, account);
		return account;
	}

	async disconnect(family?: ChainFamily): Promise<void> {
		const targets: WalletConnector[] = [];
		if (family) {
			const target = this.active_.get(family);
			if (target) targets.push(target);
		} else {
			targets.push(...this.active_.values());
		}
		for (const target of targets) {
			try {
				await target.disconnect();
			} catch {
			}
			this.active_.delete(target.family);
			this.emit(target.family, null);
		}
	}

	subscribe(
		family: ChainFamily,
		listener: (account: ConnectedAccount | null) => void,
	): () => void {
		let listeners = this.listeners.get(family);
		if (!listeners) {
			listeners = new Set();
			this.listeners.set(family, listeners);
		}
		listeners.add(listener);
		return () => listeners.delete(listener);
	}

	activeConnector(family: ChainFamily): WalletConnector | undefined {
		return this.active_.get(family);
	}

	private emit(family: ChainFamily, account: ConnectedAccount | null): void {
		const listeners = this.listeners.get(family);
		if (!listeners) return;
		for (const listener of listeners) listener(account);
	}
}
