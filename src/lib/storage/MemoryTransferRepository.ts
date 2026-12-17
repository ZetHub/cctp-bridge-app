import type { Transfer } from "@/lib/models/entities/Transfer";
import { TransferRepository } from "./TransferRepository";

export class MemoryTransferRepository extends TransferRepository {
	private items = new Map<string, Transfer>();
	private listeners = new Set<(transfers: Transfer[]) => void>();

	async put(transfer: Transfer): Promise<void> {
		this.items.set(transfer.id, transfer);
		this.emit();
	}

	async patch(
		id: string,
		partial: Partial<Transfer>,
	): Promise<Transfer | undefined> {
		const current = this.items.get(id);
		if (!current) return undefined;
		const next: Transfer = { ...current, ...partial, updatedAt: Date.now() };
		this.items.set(id, next);
		this.emit();
		return next;
	}

	async get(id: string): Promise<Transfer | undefined> {
		return this.items.get(id);
	}

	async list(): Promise<Transfer[]> {
		return [...this.items.values()].sort((a, b) => b.createdAt - a.createdAt);
	}

	async delete(id: string): Promise<void> {
		this.items.delete(id);
		this.emit();
	}

	subscribe(listener: (transfers: Transfer[]) => void): () => void {
		this.listeners.add(listener);
		void this.list().then(listener);
		return () => this.listeners.delete(listener);
	}

	private emit(): void {
		void this.list().then((all) => {
			for (const listener of this.listeners) listener(all);
		});
	}
}
