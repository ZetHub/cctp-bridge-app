"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import type { Transfer } from "@/lib/models/entities/Transfer";
import type { BridgeTransactionState } from "@/lib/models/types";
import type { RecoverTransferInput } from "@/lib/transfers/TransferService";
import { useApp } from "./AppContext";

export interface TransfersValue {
	transfers: readonly Transfer[];
	get: (id: string) => Promise<Transfer | undefined>;
	remove: (id: string) => Promise<void>;
	recover: (input: RecoverTransferInput) => Promise<Transfer>;
	resume: (transfer: Transfer) => Promise<BridgeTransactionState>;
}

const TransfersContext = createContext<TransfersValue | null>(null);

export function TransfersProvider({ children }: { children: ReactNode }) {
	const { transfers: transferService, resumeTransfer } = useApp();
	const [items, setItems] = useState<readonly Transfer[]>([]);

	useEffect(() => {
		return transferService.subscribe((all) => setItems(all));
	}, [transferService]);

	const get = useCallback(
		(id: string) => transferService.get(id),
		[transferService],
	);
	const remove = useCallback(
		(id: string) => transferService.remove(id),
		[transferService],
	);
	const recover = useCallback(
		(input: RecoverTransferInput) => transferService.recover(input),
		[transferService],
	);
	const resume = useCallback(
		(transfer: Transfer) => resumeTransfer.run(transfer),
		[resumeTransfer],
	);

	const value = useMemo<TransfersValue>(
		() => ({ transfers: items, get, remove, recover, resume }),
		[items, get, remove, recover, resume],
	);

	return (
		<TransfersContext.Provider value={value}>
			{children}
		</TransfersContext.Provider>
	);
}

export function useTransfers(): TransfersValue {
	const ctx = useContext(TransfersContext);
	if (!ctx) {
		throw new Error("useTransfers must be used inside TransfersProvider");
	}
	return ctx;
}
