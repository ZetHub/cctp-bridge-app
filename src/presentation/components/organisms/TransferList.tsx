"use client";

import { useMemo, useState } from "react";
import { sileo } from "../ui/sileo";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { ChainIcon } from "../atoms/ChainIcon";
import { Spinner } from "../atoms/Spinner";
import { AddressLink } from "../molecules/AddressLink";
import {
	ArrowRight,
	RefreshCw01,
	XClose,
	CheckCircle,
	AlertCircle,
	Hourglass01,
	Plus,
	Download01,
	ChevronLeft,
	ChevronDown,
} from "../atoms/Icon";
import { RecoverTransferDialog } from "./RecoverTransferDialog";
import { TxTimeline } from "./TxTimeline";
import { Amount, BridgeStatus, BridgeStatusLabel } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import type { Transfer } from "@/lib/models/entities/Transfer";
import { useNetworks } from "../../hooks/useNetworks";
import { useTransfers } from "../../hooks/useTransfers";
import { useResumeTransfer } from "../../hooks/useResumeTransfer";
import { txExplorerLink } from "../../hooks/useExplorerLink";
import { FeeMath } from "@zethub/bridge";
import { downloadJson } from "@/lib/download";
import { cn } from "@/lib/utils";

const PAGE_SIZES = [5, 10, 15] as const;
type PageSize = (typeof PAGE_SIZES)[number];

export function TransferList() {
	const { items, remove } = useTransfers();
	const networks = useNetworks();
	const resume = useResumeTransfer();
	const [pageSize, setPageSize] = useState<PageSize>(5);
	const [page, setPage] = useState(0);

	const byId = useMemo(
		() => new Map(networks.map((n) => [n.id, n] as const)),
		[networks],
	);

	const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
	const safePage = Math.min(page, totalPages - 1);
	const pageItems = useMemo(
		() => items.slice(safePage * pageSize, safePage * pageSize + pageSize),
		[items, safePage, pageSize],
	);

	const handleExportAll = () => {
		if (!items.length) return;
		downloadJson(
			`cctp-transfers-${new Date().toISOString().slice(0, 10)}.json`,
			{
				exportedAt: new Date().toISOString(),
				count: items.length,
				transfers: items,
			},
		);
		sileo.success({
			title: "Exported",
			description: `${items.length} transfers`,
		});
	};

	return (
		<Card>
			<CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
				<CardTitle className="text-base">Your transfers</CardTitle>
				<div className="flex items-center gap-2">
					<span className="text-[10px] uppercase tracking-wider text-muted-foreground">
						Saved locally · {items.length}
					</span>
					<Button
						variant="outline"
						size="sm"
						className="gap-1.5"
						onClick={handleExportAll}
						disabled={!items.length}
					>
						<Download01 className="h-3.5 w-3.5" />
						Export all
					</Button>
					<RecoverTransferDialog
						trigger={
							<Button variant="outline" size="sm" className="gap-1.5">
								<Plus className="h-3.5 w-3.5" />
								Recover
							</Button>
						}
					/>
				</div>
			</CardHeader>
			<CardContent className="space-y-2">
				{items.length === 0 ? (
					<p className="text-[11px] text-muted-foreground">
						No transfers yet. Use Recover if you already have a burn tx hash
						from a previous session.
					</p>
				) : null}
				{pageItems.map((t) => (
					<TransferRow
						key={t.id}
						transfer={t}
						source={byId.get(t.sourceNetworkId)}
						destination={byId.get(t.destinationNetworkId)}
						onResume={async () => {
							try {
								await resume.run(t);
								sileo.success({ title: "Resumed successfully" });
							} catch (err) {
								sileo.error({
									title: "Resume failed",
									description: err instanceof Error ? err.message : String(err),
								});
							}
						}}
						isResuming={resume.busyId === t.id}
						onDelete={async () => {
							await remove(t.id);
							sileo.info({ title: "Removed from history" });
						}}
						onExport={() => {
							downloadJson(`cctp-transfer-${t.id.slice(0, 8)}.json`, t);
							sileo.success({ title: "Exported" });
						}}
					/>
				))}

				{items.length > pageSize ? (
					<Pagination
						page={safePage}
						pageSize={pageSize}
						total={items.length}
						totalPages={totalPages}
						onPageChange={setPage}
						onPageSizeChange={(s) => {
							setPageSize(s);
							setPage(0);
						}}
					/>
				) : null}
			</CardContent>
		</Card>
	);
}

function TransferRow({
	transfer,
	source,
	destination,
	onResume,
	onDelete,
	onExport,
	isResuming,
}: {
	transfer: Transfer;
	source?: Network;
	destination?: Network;
	onResume: () => void;
	onDelete: () => void;
	onExport: () => void;
	isResuming: boolean;
}) {
	const [showDetails, setShowDetails] = useState(false);
	const amount = Amount.fromRaw(
		BigInt(transfer.amountRaw),
		transfer.amountDecimals,
	);
	const status = transfer.state.status;
	const resumable =
		status !== BridgeStatus.COMPLETED &&
		status !== BridgeStatus.IDLE &&
		Boolean(transfer.state.burnTxHash);
	const isCompleted = status === BridgeStatus.COMPLETED;
	const isFailed = status === BridgeStatus.FAILED;
	const hasTimelineData =
		Boolean(source && destination) &&
		Boolean(
			(transfer.state.stages?.length ?? 0) > 0 ||
				transfer.state.burnTxHash ||
				transfer.state.mintTxHash ||
				(transfer.state.events?.length ?? 0) > 0,
		);

	const received = (() => {
		if (transfer.feeBps == null || amount.raw === 0n) return undefined;
		const amountIn6 = amount.scaleTo(6).raw;
		const fee = FeeMath.feeSubunits(amountIn6, transfer.feeBps);
		const net = amountIn6 > fee ? amountIn6 - fee : 0n;
		return Amount.fromRaw(net, 6).scaleTo(destination ? destination.token().decimals : 6);
	})();

	return (
		<div className="rounded-md border border-border bg-card p-3">
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-2 min-w-0">
					{source ? <ChainIcon network={source} size={22} /> : null}
					<ArrowRight className="h-3 w-3 text-muted-foreground" />
					{destination ? <ChainIcon network={destination} size={22} /> : null}
					<span className="text-sm font-medium text-foreground">
						{source?.name ?? transfer.sourceNetworkId}
						<span className="mx-1.5 text-muted-foreground">to</span>
						{destination?.name ?? transfer.destinationNetworkId}
					</span>
				</div>
				<StatusBadge status={status} />
			</div>

			<div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
				<Cell label="Sent">
					<span className="mono text-foreground">{amount.toHuman()} USDC</span>
				</Cell>
				<Cell label={isCompleted ? "Received" : "You receive"}>
					<span className="mono text-foreground">
						{received ? `${received.toHuman(6)} USDC` : "—"}
					</span>
				</Cell>
				<Cell label="Recipient">
					<AddressLink
						address={transfer.recipient}
						href={
							destination
								? `${destination.explorerUrl}/${destination.family === ChainFamily.EVM ? "address" : "account"}/${transfer.recipient}`
								: undefined
						}
					/>
				</Cell>
				{transfer.feeBps != null ? (
					<Cell label="Fee">
						<span className="mono text-foreground/90">
							{feeUsdcDisplay(transfer.feeBps, amount)}
						</span>
					</Cell>
				) : null}
			</div>

			{transfer.state.burnTxHash || transfer.state.mintTxHash ? (
				<div className="mt-3 space-y-1.5 rounded-md border border-border/60 bg-background/40 p-2.5 text-[11px]">
					{transfer.state.burnTxHash ? (
						<TxRow
							label="Burn"
							network={source}
							txHash={transfer.state.burnTxHash}
						/>
					) : null}
					{transfer.state.mintTxHash ? (
						<TxRow
							label="Mint"
							network={destination}
							txHash={transfer.state.mintTxHash}
						/>
					) : null}
				</div>
			) : null}

			{transfer.state.attestationDelayReason ? (
				<p className="mt-2 text-[11px] text-muted-foreground">
					<span className="uppercase tracking-wider text-muted-foreground/80">
						Delay
					</span>
					<span className="ml-1.5">
						{transfer.state.attestationDelayReason}
					</span>
				</p>
			) : null}

			<div className="mt-3 flex flex-wrap items-center justify-end gap-2">
				{hasTimelineData ? (
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setShowDetails((s) => !s)}
						className="gap-1.5 text-muted-foreground hover:text-foreground mr-auto"
					>
						<ChevronDown
							className={cn(
								"h-3.5 w-3.5 transition-transform",
								showDetails && "rotate-180",
							)}
						/>
						{showDetails ? "Hide details" : "Show details"}
					</Button>
				) : null}
				<Button
					variant="ghost"
					size="sm"
					onClick={onExport}
					className="gap-1.5 text-muted-foreground hover:text-foreground"
					title="Download this transfer as JSON"
				>
					<Download01 className="h-3.5 w-3.5" />
					Export
				</Button>
				{resumable ? (
					<Button
						variant="default"
						size="sm"
						onClick={onResume}
						disabled={isResuming}
						className="gap-1.5"
					>
						{isResuming ? (
							<Spinner size={13} />
						) : (
							<RefreshCw01 className="h-3.5 w-3.5" />
						)}
						{isResuming ? "Polling" : "Resume"}
					</Button>
				) : null}
				{isFailed && !transfer.state.burnTxHash ? (
					<RecoverTransferDialog
						initial={{
							sourceId: transfer.sourceNetworkId,
							destinationId: transfer.destinationNetworkId,
							recipient: transfer.recipient,
							existingId: transfer.id,
						}}
						trigger={
							<Button variant="default" size="sm" className="gap-1.5">
								<Plus className="h-3.5 w-3.5" />
								Add burn tx
							</Button>
						}
					/>
				) : null}
				{isCompleted || isFailed ? (
					<Button
						variant="ghost"
						size="sm"
						onClick={onDelete}
						className="gap-1.5 text-muted-foreground hover:text-foreground"
					>
						<XClose className="h-3.5 w-3.5" />
						Remove
					</Button>
				) : null}
			</div>

			{showDetails && source && destination ? (
				<div className="mt-3 border-t border-border pt-3">
					<TxTimeline
						state={transfer.state}
						source={source}
						destination={destination}
					/>
				</div>
			) : null}
		</div>
	);
}

function TxRow({
	label,
	network,
	txHash,
}: {
	label: string;
	network?: Network;
	txHash: string;
}) {
	return (
		<div className="flex items-center justify-between gap-3">
			<span className="flex items-center gap-2">
				<span className="uppercase tracking-wider text-muted-foreground/80">
					{label}
				</span>
				{network ? (
					<span className="text-muted-foreground">on {network.name}</span>
				) : null}
			</span>
			<AddressLink address={txHash} href={txExplorerLink(network, txHash)} />
		</div>
	);
}

function Pagination({
	page,
	pageSize,
	total,
	totalPages,
	onPageChange,
	onPageSizeChange,
}: {
	page: number;
	pageSize: PageSize;
	total: number;
	totalPages: number;
	onPageChange: (page: number) => void;
	onPageSizeChange: (size: PageSize) => void;
}) {
	const start = page * pageSize + 1;
	const end = Math.min(start + pageSize - 1, total);
	return (
		<div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
			<div className="flex items-center gap-2">
				<span>Show</span>
				<select
					value={pageSize}
					onChange={(e) => onPageSizeChange(Number(e.target.value) as PageSize)}
					className="cursor-pointer rounded-md border border-border bg-card px-1.5 py-0.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					{PAGE_SIZES.map((s) => (
						<option key={s} value={s}>
							{s}
						</option>
					))}
				</select>
				<span>
					{start} to {end} of {total}
				</span>
			</div>
			<div className="flex items-center gap-1">
				<Button
					variant="ghost"
					size="sm"
					onClick={() => onPageChange(Math.max(0, page - 1))}
					disabled={page === 0}
					className="h-7 gap-1 px-2"
				>
					<ChevronLeft className="h-3.5 w-3.5" />
					Prev
				</Button>
				<span className="px-1.5 text-foreground/80">
					{page + 1} / {totalPages}
				</span>
				<Button
					variant="ghost"
					size="sm"
					onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
					disabled={page >= totalPages - 1}
					className="h-7 gap-1 px-2"
				>
					Next
					<ArrowRight className="h-3.5 w-3.5" />
				</Button>
			</div>
		</div>
	);
}

function Cell({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex items-center gap-1.5">
			<span className="uppercase tracking-wider text-muted-foreground/80 text-[10px]">
				{label}
			</span>
			<span className="truncate text-foreground/90">{children}</span>
		</div>
	);
}

function feeUsdcDisplay(feeBps: number, amount: Amount): string {
	if (!feeBps) return "0 USDC";
	const fee = FeeMath.feeSubunits(amount.scaleTo(6).raw, feeBps);
	const pct = (feeBps / 100).toFixed(3);
	return `${Amount.fromRaw(fee, 6).toHuman(6)} USDC (${pct}%)`;
}

function StatusBadge({ status }: { status: BridgeStatus }) {
	const label = BridgeStatusLabel[status];
	const variant = (() => {
		if (status === BridgeStatus.COMPLETED) return "success" as const;
		if (status === BridgeStatus.FAILED) return "destructive" as const;
		if (status === BridgeStatus.IDLE) return "outline" as const;
		return "warning" as const;
	})();
	const Icon = (() => {
		if (status === BridgeStatus.COMPLETED) return CheckCircle;
		if (status === BridgeStatus.FAILED) return AlertCircle;
		if (status === BridgeStatus.IDLE) return Hourglass01;
		return Hourglass01;
	})();
	return (
		<Badge variant={variant} className={cn("shrink-0 gap-1")}>
			<Icon className="h-3 w-3" />
			{label}
		</Badge>
	);
}
