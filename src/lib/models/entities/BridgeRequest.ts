import type { Amount } from "../value-objects/Amount";
import type { FinalityThreshold, MemoType, Network } from "@zethub/bridge";

export interface BridgeMemo {
	type: MemoType;
	value: string;
}

export interface BridgeRequestProps {
	readonly source: Network;
	readonly destination: Network;
	readonly amount: Amount;
	readonly recipient: string;
	readonly sender: string;
	readonly maxFee: bigint;
	readonly minFinalityThreshold: FinalityThreshold;
	readonly memo?: BridgeMemo;
	readonly feeBps?: number;
}

export class BridgeRequest implements BridgeRequestProps {
	readonly source: Network;
	readonly destination: Network;
	readonly amount: Amount;
	readonly recipient: string;
	readonly sender: string;
	readonly maxFee: bigint;
	readonly minFinalityThreshold: FinalityThreshold;
	readonly memo?: BridgeMemo;
	readonly feeBps?: number;

	constructor(props: BridgeRequestProps) {
		this.source = props.source;
		this.destination = props.destination;
		this.amount = props.amount;
		this.recipient = props.recipient;
		this.sender = props.sender;
		this.maxFee = props.maxFee;
		this.minFinalityThreshold = props.minFinalityThreshold;
		this.memo = props.memo;
		this.feeBps = props.feeBps;
	}
}
