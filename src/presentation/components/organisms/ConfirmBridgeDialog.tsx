"use client";

import { useEffect, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";
import { Spinner } from "../atoms/Spinner";
import { UsdcBadge } from "../atoms/UsdcBadge";
import { InfoHint } from "../atoms/InfoHint";
import { ChainIcon } from "../atoms/ChainIcon";
import { AddressLink } from "../molecules/AddressLink";
import { ArrowRight, ArrowDown, Hourglass01, CheckCircle } from "../atoms/Icon";
import { Amount, type BridgeRequest } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import { GLOSSARY } from "@/lib/cctp/glossary";
import { FeeMath } from "@zethub/bridge";
import { CctpEvent, CctpEventDescription } from "@/lib/cctp/events";
import { useGasEstimate } from "../../hooks/useGasEstimate";
import { useQuote } from "../../hooks/useQuote";
import { addressExplorerLink } from "../../hooks/useExplorerLink";
import { cn } from "@/lib/utils";

interface ConfirmBridgeDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	request: BridgeRequest | undefined;
	onConfirm: () => Promise<void> | void;
}

const NATIVE_DECIMALS: Record<string, number> = {
	ETH: 18,
	AVAX: 18,
	POL: 18,
	XLM: 7,
};

function formatNative(amount: bigint, currency: string): string {
	const decimals = NATIVE_DECIMALS[currency] ?? 18;
	const a = Amount.fromRaw(amount, decimals);
	return `${a.toHuman(currency === "XLM" ? 4 : 6)} ${currency}`;
}

export function ConfirmBridgeDialog({
	open,
	onOpenChange,
	request,
	onConfirm,
}: ConfirmBridgeDialogProps) {
	const gas = useGasEstimate(open ? request : undefined);
	const quote = useQuote(
		request?.source,
		request?.destination,
		request?.minFinalityThreshold ?? 1000,
	);
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		if (!open) setSubmitting(false);
	}, [open]);

	if (!request) return null;
	const { source, destination, amount, sender, recipient, memo } = request;
	const isStellarDestination = destination.family === ChainFamily.STELLAR;
	const isStellarSource = source.family === ChainFamily.STELLAR;

	const feeBps = quote.data?.feeBps ?? 0;
	const sourceCctpAmount = amount.scaleTo(6).raw;
	const feeAmount = FeeMath.feeSubunits(sourceCctpAmount, feeBps);
	const feeUsdc = Amount.fromRaw(feeAmount, 6);
	const youReceive = (() => {
		const net =
			sourceCctpAmount > feeAmount ? sourceCctpAmount - feeAmount : 0n;
		return Amount.fromRaw(net, 6).scaleTo(destination.token().decimals);
	})();

	const etaSeconds = quote.data?.estimatedSeconds;
	const etaText = etaSeconds
		? etaSeconds < 90
			? `${etaSeconds} seconds`
			: `${Math.round(etaSeconds / 60)} minutes`
		: "calculating";

	const senderLink = addressExplorerLink(source, sender);
	const recipientLink = addressExplorerLink(destination, recipient);

	const expectedEvents: { name: string; side: "source" | "destination" }[] = [];
	if (source.family === ChainFamily.EVM) {
		expectedEvents.push(
			{ name: CctpEvent.EVM_DEPOSIT_FOR_BURN, side: "source" },
			{ name: CctpEvent.EVM_MESSAGE_SENT, side: "source" },
		);
	} else {
		expectedEvents.push({
			name: CctpEvent.STELLAR_DEPOSIT_FOR_BURN,
			side: "source",
		});
	}
	if (destination.family === ChainFamily.EVM) {
		expectedEvents.push(
			{ name: CctpEvent.EVM_MESSAGE_RECEIVED, side: "destination" },
			{ name: CctpEvent.EVM_MINT_AND_WITHDRAW, side: "destination" },
		);
	} else {
		expectedEvents.push({
			name: CctpEvent.STELLAR_MINT_AND_FORWARD,
			side: "destination",
		});
	}

	const contractsToCall: {
		side: "source" | "destination";
		label: string;
		address: string;
	}[] = [];
	if (source.family === ChainFamily.EVM) {
		contractsToCall.push(
			{ side: "source", label: "USDC.approve()", address: source.token().address },
			{
				side: "source",
				label: isStellarDestination
					? "TokenMessenger.depositForBurnWithHook()"
					: "TokenMessenger.depositForBurn()",
				address: source.tokenMessenger,
			},
		);
	} else {
		contractsToCall.push({
			side: "source",
			label: "TokenMessenger.deposit_for_burn()",
			address: source.tokenMessenger,
		});
	}
	if (destination.family === ChainFamily.EVM) {
		contractsToCall.push({
			side: "destination",
			label: "MessageTransmitter.receiveMessage()",
			address: destination.messageTransmitter,
		});
	} else {
		contractsToCall.push({
			side: "destination",
			label: "CctpForwarder.mint_and_forward()",
			address: destination.cctpForwarder ?? "",
		});
	}

	const handleConfirm = async () => {
		setSubmitting(true);
		try {
			await onConfirm();
		} finally {
			onOpenChange(false);
			setSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Confirm transfer</DialogTitle>
					<DialogDescription>
						Review every step before signing. Your wallet will prompt you for
						each on-chain transaction.
					</DialogDescription>
				</DialogHeader>

				<section className="space-y-3 rounded-lg border border-border bg-card p-3.5">
					<div className="flex items-center justify-between">
						<ChainColumn
							label="From"
							network={source}
							address={sender}
							addressLink={senderLink}
						/>
						<ArrowRight className="h-4 w-4 text-muted-foreground" />
						<ChainColumn
							label="To"
							network={destination}
							address={recipient}
							addressLink={recipientLink}
							alignRight
						/>
					</div>
					<Separator />
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2">
							<UsdcBadge size={20} />
							<span className="text-[11px] uppercase tracking-wider text-muted-foreground">
								You send
							</span>
						</div>
						<span className="mono text-base font-semibold text-foreground">
							{amount.toHuman()}
						</span>
					</div>
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-2">
							<span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-border text-muted-foreground">
								<ArrowDown className="h-3 w-3" />
							</span>
							<span className="text-[11px] uppercase tracking-wider text-muted-foreground">
								You receive
							</span>
						</div>
						<span className="mono text-base font-semibold text-foreground">
							{youReceive.toHuman()} USDC
						</span>
					</div>
				</section>

				<section className="space-y-1 text-xs">
					<SummaryRow
						label="Circle network fee"
						hint={GLOSSARY.networkFee}
						value={
							quote.isFetching
								? "calculating"
								: feeBps
									? `${feeUsdc.toHuman(6)} USDC (${(feeBps / 100).toFixed(3)}%)`
									: "0 USDC (free)"
						}
					/>
					<SummaryRow
						label={
							isStellarSource ? "Stellar resource fee" : "Source gas (estimate)"
						}
						hint={
							isStellarSource
								? "Sum of the simulated Soroban resource fee and the base inclusion fee."
								: "Gas units the source-chain transaction is expected to use, multiplied by the current gas price."
						}
						value={
							gas.isFetching ? (
								<Spinner size={11} />
							) : gas.data ? (
								formatNative(gas.data.sourceCostNative, gas.data.sourceCurrency)
							) : (
								"calculating"
							)
						}
					/>
					{!isStellarDestination ? (
						<SummaryRow
							label="Destination gas"
							hint="Mint-side gas. Anyone can submit the mint, so this is paid by whoever delivers the attestation."
							value={"covered by destination caller"}
						/>
					) : (
						<SummaryRow
							label="Destination call"
							hint="CctpForwarder atomically mints and forwards to your recipient."
							value={"single atomic call"}
						/>
					)}
					<SummaryRow
						label="Estimated time"
						hint={GLOSSARY.estimatedTime}
						value={
							<span className="inline-flex items-center gap-1">
								<Hourglass01 className="h-3 w-3 text-muted-foreground" />
								{etaText}
							</span>
						}
					/>
					{memo ? (
						<SummaryRow
							label={`Memo (${memo.type})`}
							hint={GLOSSARY.memo}
							value={memo.value || "(empty)"}
						/>
					) : null}
				</section>

				<section className="space-y-2">
					<header className="flex items-center justify-between">
						<h4 className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
							Contracts you'll call
						</h4>
					</header>
					<ul className="space-y-1.5">
						{contractsToCall.map((c) => {
							const net = c.side === "source" ? source : destination;
							return (
								<li
									key={`${c.side}-${c.label}`}
									className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs"
								>
									<div className="flex items-center gap-2 min-w-0">
										<ChainIcon network={net} size={18} />
										<code className="mono truncate text-foreground/90">
											{c.label}
										</code>
									</div>
									<AddressLink
										address={c.address}
										href={addressExplorerLink(net, c.address)}
									/>
								</li>
							);
						})}
					</ul>
				</section>

				<section className="space-y-2">
					<h4 className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
						Events the timeline will surface
					</h4>
					<ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
						{expectedEvents.map((e) => {
							const desc =
								CctpEventDescription[
									e.name as keyof typeof CctpEventDescription
								];
							return (
								<li
									key={e.name + e.side}
									className="flex items-start gap-2 rounded-md border border-border bg-card px-2 py-1.5 text-[11px]"
								>
									<CheckCircle className="mt-0.5 h-3 w-3 text-muted-foreground" />
									<div className="min-w-0">
										<code className="mono text-foreground/90">{e.name}</code>
										{desc ? (
											<p className="mt-0.5 text-[10px] text-muted-foreground">
												{desc}
											</p>
										) : null}
									</div>
								</li>
							);
						})}
					</ul>
				</section>

				<DialogFooter className="gap-2 sm:gap-2">
					<Button
						variant="outline"
						onClick={() => onOpenChange(false)}
						disabled={submitting}
					>
						Cancel
					</Button>
					<Button onClick={handleConfirm} disabled={submitting}>
						{submitting ? (
							<>
								<Spinner size={14} />
								Submitting
							</>
						) : (
							<>
								Confirm and sign
								<ArrowRight className="h-4 w-4" />
							</>
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function ChainColumn({
	label,
	network,
	address,
	addressLink,
	alignRight,
}: {
	label: string;
	network: {
		name: string;
		shortName: string;
		evmChainId?: number;
	} & Parameters<typeof ChainIcon>[0]["network"];
	address: string;
	addressLink?: string;
	alignRight?: boolean;
}) {
	return (
		<div
			className={cn(
				"flex items-center gap-2",
				alignRight && "flex-row-reverse text-right",
			)}
		>
			<ChainIcon network={network} size={28} />
			<div className={cn("min-w-0", alignRight && "items-end")}>
				<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
					{label}
				</div>
				<div className="text-sm font-medium text-foreground truncate">
					{network.name}
				</div>
				<AddressLink address={address} href={addressLink} />
			</div>
		</div>
	);
}

function SummaryRow({
	label,
	hint,
	value,
}: {
	label: string;
	hint?: string;
	value: React.ReactNode;
}) {
	return (
		<div className="flex items-center justify-between rounded-md px-2 py-1">
			<span className="flex items-center gap-1.5 text-muted-foreground">
				{label}
				{hint ? <InfoHint text={hint} /> : null}
			</span>
			<span className="flex items-center gap-1.5 text-foreground mono">
				{value}
				{label.includes("badge") ? <Badge variant="secondary">·</Badge> : null}
			</span>
		</div>
	);
}
