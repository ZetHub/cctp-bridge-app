import type { BridgeStatus } from "../enums/BridgeStatus";

export interface BridgeEventRecord {
	name: string;
	side: "source" | "destination";
	txHash?: string;
	block?: number;
	observedAt: number;
}

export interface BridgeStageRecord {
	step: BridgeStatus;
	label: string;
	startedAt: number;
	completedAt?: number;
}

export interface BridgeTransactionState {
	status: BridgeStatus;
	burnTxHash?: string;
	mintTxHash?: string;
	messageHex?: string;
	attestationHex?: string;
	error?: string;
	startedAt?: number;
	completedAt?: number;
	events?: BridgeEventRecord[];
	attestationPolls?: number;
	attestationDelayReason?: string;
	failedAtStatus?: BridgeStatus;
	stages?: BridgeStageRecord[];
}

export interface BridgeQuote {
	feeBps: number;
	minFinalityThreshold: number;
	estimatedSeconds: number;
}
