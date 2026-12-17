import type { Transfer } from "@/lib/models/entities/Transfer";
import { TransferRepository } from "./TransferRepository";

const DB_NAME = "cctp-bridge";
const STORE = "transfers";
const VERSION = 1;
const STORE_BROADCAST_KEY = "cctp-bridge:transfers:changed";

export class IndexedDbTransferRepository extends TransferRepository {
	private dbPromise: Promise<IDBDatabase | null> | null = null;
	private listeners = new Set<(transfers: Transfer[]) => void>();

	constructor() {
		super();
		if (typeof window !== "undefined") {
			window.addEventListener("storage", (event) => {
				if (event.key === STORE_BROADCAST_KEY) void this.notify();
			});
		}
	}

	private getDb(): Promise<IDBDatabase | null> {
		if (typeof indexedDB === "undefined") return Promise.resolve(null);
		if (this.dbPromise) return this.dbPromise;
		this.dbPromise = new Promise((resolve) => {
			const req = indexedDB.open(DB_NAME, VERSION);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(STORE)) {
					db.createObjectStore(STORE, { keyPath: "id" });
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
			req.onblocked = () => resolve(null);
		});
		return this.dbPromise;
	}

	private async withStore<T>(
		mode: IDBTransactionMode,
		op: (store: IDBObjectStore) => Promise<T>,
	): Promise<T | null> {
		const db = await this.getDb();
		if (!db) return null;
		return new Promise<T | null>((resolve, reject) => {
			const tx = db.transaction(STORE, mode);
			const store = tx.objectStore(STORE);
			op(store).then(resolve, reject);
			tx.onerror = () => reject(tx.error);
			tx.onabort = () => reject(tx.error);
		});
	}

	async put(transfer: Transfer): Promise<void> {
		await this.withStore("readwrite", (store) =>
			promisify(store.put(transfer)).then(() => undefined),
		);
		this.broadcast();
		await this.notify();
	}

	async patch(
		id: string,
		partial: Partial<Transfer>,
	): Promise<Transfer | undefined> {
		const current = await this.get(id);
		if (!current) return undefined;
		const next: Transfer = { ...current, ...partial, updatedAt: Date.now() };
		await this.put(next);
		return next;
	}

	async get(id: string): Promise<Transfer | undefined> {
		const result = await this.withStore("readonly", (store) =>
			promisify<Transfer | undefined>(store.get(id)),
		);
		return result ?? undefined;
	}

	async list(): Promise<Transfer[]> {
		const all = await this.withStore("readonly", (store) =>
			promisify<Transfer[]>(store.getAll()),
		);
		return (all ?? []).sort((a, b) => b.createdAt - a.createdAt);
	}

	async delete(id: string): Promise<void> {
		await this.withStore("readwrite", (store) =>
			promisify(store.delete(id)).then(() => undefined),
		);
		this.broadcast();
		await this.notify();
	}

	subscribe(listener: (transfers: Transfer[]) => void): () => void {
		this.listeners.add(listener);
		void this.list().then(listener);
		return () => this.listeners.delete(listener);
	}

	private async notify(): Promise<void> {
		const all = await this.list();
		for (const listener of this.listeners) listener(all);
	}

	private broadcast(): void {
		if (typeof window === "undefined") return;
		try {
			window.localStorage.setItem(STORE_BROADCAST_KEY, String(Date.now()));
		} catch {
		}
	}
}

function promisify<T>(req: IDBRequest): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		req.onsuccess = () => resolve(req.result as T);
		req.onerror = () => reject(req.error);
	});
}
