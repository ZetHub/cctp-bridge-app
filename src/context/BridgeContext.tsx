"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import {
	type BridgeRequest,
	BridgeStatus,
	type BridgeTransactionState,
} from "@/lib/models/types";
import { useApp } from "./AppContext";

const INITIAL: BridgeTransactionState = { status: BridgeStatus.IDLE };

export interface BridgeValue {
	state: BridgeTransactionState;
	transferId: string | null;
	isRunning: boolean;
	run: (request: BridgeRequest) => Promise<void>;
	reset: () => void;
}

const BridgeContext = createContext<BridgeValue | null>(null);

export function BridgeProvider({ children }: { children: ReactNode }) {
	const { bridge, transfers } = useApp();
	const [state, setState] = useState<BridgeTransactionState>(INITIAL);
	const [transferId, setTransferId] = useState<string | null>(null);
	const [isRunning, setIsRunning] = useState(false);

	const run = useCallback(
		async (request: BridgeRequest) => {
			setIsRunning(true);
			const initial: BridgeTransactionState = {
				status: BridgeStatus.CHECKING_ALLOWANCE,
				startedAt: Date.now(),
				events: [],
			};
			setState(initial);
			const transfer = await transfers.create(request);
			setTransferId(transfer.id);
			await transfers.recordState(transfer.id, initial);
			try {
				await bridge.execute(request, (next) => {
					setState({ ...next });
					void transfers.recordState(transfer.id, next);
				});
			} finally {
				setIsRunning(false);
			}
		},
		[bridge, transfers],
	);

	const reset = useCallback(() => {
		setState(INITIAL);
		setTransferId(null);
	}, []);

	const value = useMemo<BridgeValue>(
		() => ({ state, transferId, isRunning, run, reset }),
		[state, transferId, isRunning, run, reset],
	);

	return (
		<BridgeContext.Provider value={value}>{children}</BridgeContext.Provider>
	);
}

export function useBridge(): BridgeValue {
	const ctx = useContext(BridgeContext);
	if (!ctx) {
		throw new Error("useBridge must be used inside BridgeProvider");
	}
	return ctx;
}
