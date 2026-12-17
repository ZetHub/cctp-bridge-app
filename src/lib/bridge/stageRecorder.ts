import type { BridgeStatus } from "@/lib/models/types";
import type {
	BridgeStageRecord,
	BridgeTransactionState,
} from "@/lib/models/entities/BridgeTransaction";

export class StageRecorder {
	constructor(
		private readonly state: BridgeTransactionState,
		private readonly emit: () => void,
	) {}

	start(step: BridgeStatus, label: string): void {
		const now = Date.now();
		const arr = (this.state.stages ?? []).slice();
		const last = arr[arr.length - 1];
		if (last && !last.completedAt) {
			arr[arr.length - 1] = { ...last, completedAt: now };
		}
		arr.push({ step, label, startedAt: now });
		this.state.stages = arr;
		this.emit();
	}

	update(label: string): void {
		const arr = this.state.stages;
		if (!arr?.length) return;
		const last = arr[arr.length - 1];
		if (last && !last.completedAt) {
			const next = arr.slice();
			next[next.length - 1] = { ...last, label };
			this.state.stages = next;
			this.emit();
		}
	}

	finish(): void {
		const arr = this.state.stages;
		if (!arr?.length) return;
		const last = arr[arr.length - 1];
		if (last && !last.completedAt) {
			const next = arr.slice();
			next[next.length - 1] = { ...last, completedAt: Date.now() };
			this.state.stages = next;
			this.emit();
		}
	}
}

export function stagesFor(
	state: BridgeTransactionState,
	step: BridgeStatus,
): BridgeStageRecord[] {
	return (state.stages ?? []).filter((s) => s.step === step);
}
