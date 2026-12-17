"use client";

import { useTransfers as useTransfersCtx } from "@/context/TransfersContext";

export function useTransfers() {
	const { transfers, remove } = useTransfersCtx();
	return { items: transfers, remove } as const;
}
