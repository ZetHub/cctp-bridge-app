import {
	type BridgeRequest,
	BridgeStatus,
	type BridgeTransactionState,
} from "@/lib/models/types";
import type { Transfer } from "@/lib/models/entities/Transfer";
import type { TransferRepository } from "@/lib/storage/TransferRepository";

export interface RecoverTransferInput {
	sourceNetworkId: string;
	destinationNetworkId: string;
	burnTxHash: string;
	recipient: string;
	sender?: string;
	existingId?: string;
}

export class TransferService {
	constructor(private readonly repo: TransferRepository) {}

	async create(request: BridgeRequest): Promise<Transfer> {
		const now = Date.now();
		const transfer: Transfer = {
			id: cryptoRandomId(),
			createdAt: now,
			updatedAt: now,
			sourceNetworkId: request.source.id,
			destinationNetworkId: request.destination.id,
			amountRaw: request.amount.raw.toString(),
			amountDecimals: request.amount.decimals,
			sender: request.sender,
			recipient: request.recipient,
			minFinalityThreshold: request.minFinalityThreshold,
			maxFeeRaw: request.maxFee.toString(),
			feeBps: request.feeBps,
			memo: request.memo,
			state: { status: BridgeStatus.IDLE, startedAt: now, events: [] },
		};
		await this.repo.put(transfer);
		return transfer;
	}

	async recover(input: RecoverTransferInput): Promise<Transfer> {
		const now = Date.now();
		if (input.existingId) {
			const current = await this.repo.get(input.existingId);
			if (current) {
				const patched: Transfer = {
					...current,
					sourceNetworkId: input.sourceNetworkId,
					destinationNetworkId: input.destinationNetworkId,
					recipient: input.recipient,
					sender: input.sender ?? current.sender,
					updatedAt: now,
					state: {
						...current.state,
						status: BridgeStatus.WAITING_ATTESTATION,
						burnTxHash: input.burnTxHash,
						error: undefined,
						failedAtStatus: undefined,
						startedAt: current.state.startedAt ?? now,
					},
				};
				await this.repo.put(patched);
				return patched;
			}
		}
		const transfer: Transfer = {
			id: cryptoRandomId(),
			createdAt: now,
			updatedAt: now,
			sourceNetworkId: input.sourceNetworkId,
			destinationNetworkId: input.destinationNetworkId,
			amountRaw: "0",
			amountDecimals: 6,
			sender: input.sender ?? "",
			recipient: input.recipient,
			minFinalityThreshold: 1000,
			maxFeeRaw: "0",
			state: {
				status: BridgeStatus.WAITING_ATTESTATION,
				startedAt: now,
				burnTxHash: input.burnTxHash,
				events: [],
			},
		};
		await this.repo.put(transfer);
		return transfer;
	}

	async recordState(id: string, state: BridgeTransactionState): Promise<void> {
		await this.repo.patch(id, { state, updatedAt: Date.now() });
	}

	list(): Promise<Transfer[]> {
		return this.repo.list();
	}

	get(id: string): Promise<Transfer | undefined> {
		return this.repo.get(id);
	}

	remove(id: string): Promise<void> {
		return this.repo.delete(id);
	}

	subscribe(listener: (transfers: Transfer[]) => void): () => void {
		return this.repo.subscribe(listener);
	}
}

function cryptoRandomId(): string {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
		return crypto.randomUUID();
	}
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
