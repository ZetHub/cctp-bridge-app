"use client";

import { BridgeStatus, type BridgeTransactionState } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { TimelineStep, type StepState } from "../molecules/TimelineStep";
import { AddressLink } from "../molecules/AddressLink";
import { EventList } from "../molecules/EventList";
import { StageList } from "../molecules/StageList";
import { ErrorPanel } from "../molecules/ErrorPanel";
import { txExplorerLink } from "../../hooks/useExplorerLink";
import { stagesFor } from "@/lib/bridge/stageRecorder";

interface TxTimelineProps {
	state: BridgeTransactionState;
	source: Network;
	destination: Network;
}

const STEP_BY_STATUS: Record<BridgeStatus, number> = {
	idle: -1,
	checking_allowance: 0,
	approving: 0,
	burning: 1,
	waiting_attestation: 2,
	minting: 3,
	completed: 4,
	failed: -1,
};

const STEP_STATUSES: BridgeStatus[] = [
	BridgeStatus.APPROVING,
	BridgeStatus.BURNING,
	BridgeStatus.WAITING_ATTESTATION,
	BridgeStatus.MINTING,
];

export function TxTimeline({ state, source, destination }: TxTimelineProps) {
	const failed = state.status === BridgeStatus.FAILED;
	const failedIdx = failed
		? state.failedAtStatus != null
			? STEP_BY_STATUS[state.failedAtStatus]
			: -1
		: -1;
	const currentIdx = failed ? failedIdx : STEP_BY_STATUS[state.status];
	const events = state.events ?? [];

	const sourceEvents = events.filter((e) => e.side === "source");
	const destEvents = events.filter((e) => e.side === "destination");

	const steps = [
		{
			title: "Approve USDC",
			description:
				source.family === ChainFamily.EVM
					? "Grants the TokenMessenger permission to burn your USDC."
					: "Stellar doesn't need a separate approval step.",
		},
		{
			title: `Burn on ${source.name}`,
			description: "Locks the source USDC and emits a CCTP message.",
			txHash: state.burnTxHash,
			network: source,
			events: sourceEvents,
		},
		{
			title: "Circle attestation",
			description: describeAttestationStep(state),
		},
		{
			title: `Mint on ${destination.name}`,
			description:
				destination.family === ChainFamily.STELLAR
					? "CctpForwarder mints USDC and forwards to your account atomically."
					: "MessageTransmitter releases the destination USDC to your wallet.",
			txHash: state.mintTxHash,
			network: destination,
			events: destEvents,
		},
	];

	return (
		<ol>
			{steps.map((step, idx) => {
				const stepState: StepState = failed
					? idx === Math.max(failedIdx, 0)
						? "error"
						: failedIdx > idx
							? "done"
							: "pending"
					: currentIdx > idx
						? "done"
						: currentIdx === idx
							? "active"
							: "pending";
				const stepStages = stagesFor(state, STEP_STATUSES[idx]);
				return (
					<TimelineStep
						key={step.title}
						index={idx + 1}
						title={step.title}
						description={step.description}
						state={stepState}
						last={idx === steps.length - 1}
						meta={
							step.txHash && step.network ? (
								<AddressLink
									address={step.txHash}
									href={txExplorerLink(step.network, step.txHash)}
								/>
							) : null
						}
					>
						{stepStages.length > 0 ? (
							<StageList stages={stepStages} active={stepState === "active"} />
						) : null}
						{step.events && step.events.length > 0 ? (
							<div className="mt-2">
								<EventList events={step.events} />
							</div>
						) : null}
					</TimelineStep>
				);
			})}
			{failed && state.error ? (
				<li className="mt-2">
					<ErrorPanel message={state.error} />
				</li>
			) : null}
		</ol>
	);
}

function describeAttestationStep(state: BridgeTransactionState): string {
	if (state.attestationDelayReason === "insufficient_fee") {
		return "Iris won't issue a Fast attestation because the burn maxFee was below Circle's minimum for this route. The attestation will arrive once the source chain reaches Standard finality (typically 13 to 20 minutes).";
	}
	if (state.attestationDelayReason === "pending_confirmations") {
		return "Iris is waiting for source-chain finality before signing.";
	}
	if (state.attestationDelayReason) {
		return `Iris delay reason: ${state.attestationDelayReason}.`;
	}
	return "Iris verifies the burn and signs an attestation.";
}
