import type { BridgeMemo } from "./BridgeRequest";
import type { BridgeTransactionState } from "./BridgeTransaction";

export interface Transfer {
	id: string;
	createdAt: number;
	updatedAt: number;
	sourceNetworkId: string;
	destinationNetworkId: string;
	amountRaw: string;
	amountDecimals: number;
	sender: string;
	recipient: string;
	minFinalityThreshold: number;
	maxFeeRaw: string;
	feeBps?: number;
	memo?: BridgeMemo;
	state: SerialisableBridgeState;
}

export type SerialisableBridgeState = BridgeTransactionState;
