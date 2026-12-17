"use client";

import { useState } from "react";
import { sileo } from "../ui/sileo";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import { Badge } from "../ui/badge";
import { Label } from "../ui/label";
import { NetworkSelector } from "./NetworkSelector";
import { TxTimeline } from "./TxTimeline";
import { ConnectWalletDialog } from "./ConnectWalletDialog";
import { ConfirmBridgeDialog } from "./ConfirmBridgeDialog";
import { DevPanel } from "./DevPanel";
import { AmountField } from "../molecules/AmountField";
import { AddressField } from "../molecules/AddressField";
import { MemoField } from "../molecules/MemoField";
import { FinalityToggle } from "../molecules/FinalityToggle";
import { AddressLink } from "../molecules/AddressLink";
import { Spinner } from "../atoms/Spinner";
import { InfoHint } from "../atoms/InfoHint";
import {
	SwitchVertical01,
	ArrowRight,
	RefreshCw01,
	AlertTriangle,
	InfoCircle,
	Hourglass01,
	Wallet01,
} from "../atoms/Icon";
import { BridgeStatus, Amount } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import { GLOSSARY } from "@/lib/cctp/glossary";
import { FeeMath } from "@zethub/bridge";
import { useBridgeForm } from "../../hooks/useBridgeForm";
import { useBridge } from "../../hooks/useBridge";
import { useDevMode } from "../../providers/DevModeProvider";
import { addressExplorerLink } from "../../hooks/useExplorerLink";

export function BridgeCard() {
	const form = useBridgeForm();
	const bridge = useBridge();
	const dev = useDevMode();
	const [confirmOpen, setConfirmOpen] = useState(false);

	const handleConfirm = () => {
		if (!form.request) return;
		bridge
			.run(form.request)
			.then(() => {
				if (bridge.state.status !== BridgeStatus.FAILED) {
					sileo.success({ title: "Bridge completed" });
				}
			})
			.catch((err: unknown) => {
				sileo.error({
					title: "Bridge failed",
					description: err instanceof Error ? err.message : String(err),
				});
			});
	};

	const feeText = (() => {
		if (!form.quote.data) return "";
		const bps = form.quote.data.feeBps;
		if (!bps) return "0 USDC (free)";
		if (!form.parsedAmount) return `${(bps / 100).toFixed(3)}% of amount`;
		const fee = FeeMath.feeSubunits(form.parsedAmount.scaleTo(6).raw, bps);
		return `${Amount.fromRaw(fee, 6).toHuman(6)} USDC (${(bps / 100).toFixed(3)}%)`;
	})();
	const etaText = (() => {
		const s = form.quote.data?.estimatedSeconds;
		if (!s) return "";
		return s < 90 ? `${s}s` : `${Math.round(s / 60)} min`;
	})();

	const showTimeline =
		bridge.state.status !== BridgeStatus.IDLE &&
		form.source &&
		form.destination;

	const senderExplorer = addressExplorerLink(form.source, form.sender);
	const recipientExplorer = addressExplorerLink(
		form.destination,
		form.recipient,
	);

	return (
		<div className="grid w-full max-w-xl gap-5">
			<Card>
				<CardHeader className="flex flex-row items-center justify-between pb-4">
					<CardTitle className="text-lg">Bridge USDC</CardTitle>
					<Badge variant="secondary" className="text-[10px]">
						CCTP V2
					</Badge>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="flex flex-col gap-2">
						<div className="space-y-1.5">
							<div className="flex items-center justify-between">
								<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
									From
								</Label>
								{form.sender ? (
									<AddressLink address={form.sender} href={senderExplorer} />
								) : null}
							</div>
							<NetworkSelector
								ariaLabel="Source network"
								networks={form.networks}
								value={form.source}
								excludeId={form.destination?.id}
								onSelect={(n) => form.setSource(n.id)}
							/>
						</div>

						<button
							type="button"
							onClick={form.swap}
							className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
							aria-label="Swap source and destination"
						>
							<SwitchVertical01 className="h-3 w-3" />
						</button>

						<div className="space-y-1.5">
							<div className="flex items-center justify-between">
								<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
									To
								</Label>
								{form.recipient && form.recipientStatus.valid ? (
									<AddressLink
										address={form.recipient}
										href={recipientExplorer}
									/>
								) : null}
							</div>
							<NetworkSelector
								ariaLabel="Destination network"
								networks={form.networks}
								value={form.destination}
								excludeId={form.source?.id}
								onSelect={(n) => form.setDestination(n.id)}
							/>
						</div>
					</div>

					<AmountField
						value={form.amountText}
						onChange={form.setAmount}
						network={form.source}
						balance={form.balance.data}
						isBalanceLoading={form.balance.isFetching}
						onMax={form.setMax}
						invalid={form.amountText !== "" && !form.amountStatus.valid}
						errorText={
							!form.amountStatus.valid ? form.amountStatus.message : undefined
						}
					/>

					<AddressField
						value={form.recipient}
						onChange={form.setRecipient}
						family={form.destination?.family ?? ChainFamily.EVM}
						destinationName={form.destination?.name}
						invalid={form.recipient !== "" && !form.recipientStatus.valid}
						errorText={
							!form.recipientStatus.valid
								? form.recipientStatus.message
								: undefined
						}
					/>

					{form.memoSupported ? (
						<MemoField
							type={form.memoType}
							value={form.memoText}
							onChangeType={form.setMemoType}
							onChangeValue={form.setMemoText}
							invalid={!form.memoStatus.valid}
							supported
							sourceName={form.source?.name ?? "Stellar"}
						/>
					) : null}

					<div className="space-y-1.5">
						<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
							Transfer speed
						</Label>
						<FinalityToggle
							value={form.finality}
							onChange={form.setFinality}
							source={form.source}
						/>
					</div>

					<Separator />

					<dl className="grid gap-1.5 text-xs">
						<Row
							label="Network fee"
							hint={GLOSSARY.networkFee}
							value={feeText}
							loading={form.quote.isFetching}
						/>
						<Row
							label="Estimated time"
							hint={GLOSSARY.estimatedTime}
							value={etaText}
							icon={<Hourglass01 className="h-3.5 w-3.5" />}
						/>
						{form.source && form.destination ? (
							<Row
								label="Route"
								hint={GLOSSARY.route}
								value={
									<span className="inline-flex items-center gap-1.5">
										<span>{form.source.shortName}</span>
										<ArrowRight className="h-3 w-3 text-muted-foreground" />
										<span>{form.destination.shortName}</span>
										<span className="text-muted-foreground">·</span>
										<span>domain {form.source.cctpDomain}</span>
										<ArrowRight className="h-3 w-3 text-muted-foreground" />
										<span>{form.destination.cctpDomain}</span>
									</span>
								}
							/>
						) : null}
					</dl>

					{!form.senderWalletReady ? (
						<ConnectWalletDialog
							onlyFamily={form.source?.family}
							trigger={
								<Button variant="default" size="xl" className="w-full">
									<Wallet01 className="h-4 w-4" />
									Connect{" "}
									{form.source?.family === ChainFamily.STELLAR
										? "Stellar"
										: "EVM"}{" "}
									wallet
								</Button>
							}
						/>
					) : !form.destinationWalletReady ? (
						<ConnectWalletDialog
							onlyFamily={form.missingDestinationWalletFamily}
							trigger={
								<Button variant="default" size="xl" className="w-full">
									<Wallet01 className="h-4 w-4" />
									Connect{" "}
									{form.missingDestinationWalletFamily === ChainFamily.STELLAR
										? "Stellar"
										: "EVM"}{" "}
									wallet for destination
								</Button>
							}
						/>
					) : (
						<Button
							variant="default"
							size="xl"
							className="w-full"
							disabled={!form.request || bridge.isRunning}
							onClick={() => setConfirmOpen(true)}
						>
							{bridge.isRunning ? (
								<>
									<Spinner size={16} />
									Bridging
								</>
							) : form.blockingReason ? (
								<>
									<AlertTriangle className="h-4 w-4" />
									{form.blockingReason}
								</>
							) : (
								<>
									Review transfer
									<ArrowRight className="h-4 w-4" />
								</>
							)}
						</Button>
					)}

					{form.destination?.family === ChainFamily.STELLAR ? (
						<p className="flex items-start gap-2 rounded-md border border-border bg-card p-3 text-[11px] text-muted-foreground">
							<InfoCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
							<span>
								Stellar transfers route through Circle&apos;s CctpForwarder.
								Both
								<code className="mx-1 rounded bg-secondary px-1 mono">
									mintRecipient
								</code>
								and
								<code className="mx-1 rounded bg-secondary px-1 mono">
									destinationCaller
								</code>
								point to the forwarder; your final recipient travels in the hook
								payload.
							</span>
						</p>
					) : null}
				</CardContent>
			</Card>

			<ConfirmBridgeDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				request={form.request}
				onConfirm={handleConfirm}
			/>

			{showTimeline && form.source && form.destination ? (
				<Card>
					<CardHeader className="flex flex-row items-center justify-between pb-3">
						<CardTitle className="text-base">Progress</CardTitle>
						{bridge.state.status === BridgeStatus.COMPLETED ||
						bridge.state.status === BridgeStatus.FAILED ? (
							<Button
								variant="ghost"
								size="sm"
								onClick={bridge.reset}
								className="gap-1.5"
							>
								<RefreshCw01 className="h-3.5 w-3.5" />
								New transfer
							</Button>
						) : null}
					</CardHeader>
					<CardContent>
						<TxTimeline
							state={bridge.state}
							source={form.source}
							destination={form.destination}
						/>
					</CardContent>
				</Card>
			) : null}

			{dev.enabled ? (
				<DevPanel
					source={form.source}
					destination={form.destination}
					tx={bridge.state}
				/>
			) : null}
		</div>
	);
}

function Row({
	label,
	hint,
	value,
	loading,
	icon,
}: {
	label: string;
	hint?: string;
	value: React.ReactNode;
	loading?: boolean;
	icon?: React.ReactNode;
}) {
	return (
		<div className="flex items-center justify-between">
			<dt className="flex items-center gap-1.5 text-muted-foreground">
				{icon}
				{label}
				{hint ? <InfoHint text={hint} /> : null}
			</dt>
			<dd className="flex items-center gap-1.5 text-foreground mono">
				{loading ? <Spinner size={11} /> : null}
				{value}
			</dd>
		</div>
	);
}
