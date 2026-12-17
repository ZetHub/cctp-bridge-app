import type { TransferRepository } from "./TransferRepository";
import { IndexedDbTransferRepository } from "./IndexedDbTransferRepository";
import { MemoryTransferRepository } from "./MemoryTransferRepository";

export function createTransferRepository(): TransferRepository {
	if (typeof window === "undefined" || typeof indexedDB === "undefined") {
		return new MemoryTransferRepository();
	}
	return new IndexedDbTransferRepository();
}
