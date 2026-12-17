"use client";

import { useCallback, useState } from "react";
import type { Transfer } from "@/lib/models/entities/Transfer";
import { useTransfers as useTransfersCtx } from "@/context/TransfersContext";

export function useResumeTransfer() {
	const { resume } = useTransfersCtx();
	const [busyId, setBusyId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const run = useCallback(
		async (transfer: Transfer) => {
			setBusyId(transfer.id);
			setError(null);
			try {
				return await resume(transfer);
			} catch (err) {
				setError(err instanceof Error ? err.message : String(err));
				throw err;
			} finally {
				setBusyId(null);
			}
		},
		[resume],
	);

	return { run, busyId, isBusy: busyId !== null, error } as const;
}
