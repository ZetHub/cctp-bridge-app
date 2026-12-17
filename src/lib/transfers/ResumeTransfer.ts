import { BridgeStatus, type BridgeTransactionState } from "@/lib/models/types";
import type { Transfer } from "@/lib/models/entities/Transfer";
import type { TransferService } from "./TransferService";
import type { BridgeExecutor } from "@/lib/bridge/BridgeExecutor";
import { BridgeError } from "@/errors";

const ResumeError = {
	MISSING_BURN_HASH:
		"This transfer has no burn transaction hash — use Recover and paste it.",
	ALREADY_COMPLETED: "This transfer already minted on the destination.",
} as const;

export class ResumeTransfer {
	constructor(
		private readonly transfers: TransferService,
		private readonly bridge: BridgeExecutor,
	) {}

	async run(transfer: Transfer): Promise<BridgeTransactionState> {
		if (transfer.state.status === BridgeStatus.COMPLETED) {
			throw new BridgeError("UNKNOWN", ResumeError.ALREADY_COMPLETED);
		}
		const burnTxHash = transfer.state.burnTxHash;
		if (!burnTxHash) {
			throw new BridgeError("UNKNOWN", ResumeError.MISSING_BURN_HASH);
		}

		try {
			const state = await this.bridge.resume(
				{
					sourceNetworkId: transfer.sourceNetworkId,
					destinationNetworkId: transfer.destinationNetworkId,
					recipient: transfer.recipient,
					burnTxHash,
					state: transfer.state,
				},
				(next) => {
					void this.transfers.recordState(transfer.id, next);
				},
			);
			await this.transfers.recordState(transfer.id, state);
			return state;
		} catch (error) {
			const failed = await this.transfers.get(transfer.id);
			if (failed) {
				await this.transfers.recordState(transfer.id, {
					...failed.state,
					status: BridgeStatus.FAILED,
					failedAtStatus:
						failed.state.failedAtStatus ?? BridgeStatus.WAITING_ATTESTATION,
					error: error instanceof Error ? error.message : String(error),
				});
			}
			throw BridgeError.from(error);
		}
	}
}
