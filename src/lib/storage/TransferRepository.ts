import type { Transfer } from "@/lib/models/entities/Transfer";

export abstract class TransferRepository {
	abstract put(transfer: Transfer): Promise<void>;
	abstract patch(
		id: string,
		partial: Partial<Transfer>,
	): Promise<Transfer | undefined>;
	abstract get(id: string): Promise<Transfer | undefined>;
	abstract list(): Promise<Transfer[]>;
	abstract delete(id: string): Promise<void>;
	abstract subscribe(
		listener: (transfers: Transfer[]) => void,
	): () => void;
}
