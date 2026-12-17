export const BridgeStatus = {
	IDLE: "idle",
	CHECKING_ALLOWANCE: "checking_allowance",
	APPROVING: "approving",
	BURNING: "burning",
	WAITING_ATTESTATION: "waiting_attestation",
	MINTING: "minting",
	COMPLETED: "completed",
	FAILED: "failed",
} as const;

export type BridgeStatus = (typeof BridgeStatus)[keyof typeof BridgeStatus];

export const BridgeStatusOrder: BridgeStatus[] = [
	BridgeStatus.APPROVING,
	BridgeStatus.BURNING,
	BridgeStatus.WAITING_ATTESTATION,
	BridgeStatus.MINTING,
	BridgeStatus.COMPLETED,
];

export const BridgeStatusLabel: Record<BridgeStatus, string> = {
	idle: "Idle",
	checking_allowance: "Checking allowance",
	approving: "Approving USDC",
	burning: "Burning on source",
	waiting_attestation: "Waiting for Circle attestation",
	minting: "Minting on destination",
	completed: "Completed",
	failed: "Failed",
};
