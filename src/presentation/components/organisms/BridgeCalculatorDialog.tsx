"use client";

import { type ReactNode, useMemo, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "../ui/dialog";
import { Label } from "../ui/label";
import { Separator } from "../ui/separator";
import { Spinner } from "../atoms/Spinner";
import { UsdcBadge } from "../atoms/UsdcBadge";
import { InfoHint } from "../atoms/InfoHint";
import { ChainIcon } from "../atoms/ChainIcon";
import { ArrowRight, Hourglass01, SwitchVertical01 } from "../atoms/Icon";
import { NetworkSelector } from "./NetworkSelector";
import { FinalityToggle } from "../molecules/FinalityToggle";
import { Amount, BridgeRequest } from "@/lib/models/types";
import { ChainFamily, FinalityThreshold } from "@zethub/bridge";
import { GLOSSARY } from "@/lib/cctp/glossary";
import { FeeMath } from "@zethub/bridge";
import { effectiveFinality } from "@/lib/cctp/finality";
import type { PriceSymbol } from "@/lib/prices/CoingeckoPriceService";
import { useNetworks } from "../../hooks/useNetworks";
import { useQuote } from "../../hooks/useQuote";
import { useGasEstimate } from "../../hooks/useGasEstimate";
import { usePrices } from "../../hooks/usePrices";
import { useEvmWallet, useStellarWallet } from "../../hooks/useWallets";
import { decimalsFor, nativeToUsd, usdcAmountToUsd } from "@/lib/usd";
import { cn } from "@/lib/utils";

interface BridgeCalculatorDialogProps {
	trigger: ReactNode;
}

function formatNative(amount: bigint, currency: string): string {
	const decimals = decimalsFor(currency);
	const a = Amount.fromRaw(amount, decimals);
	return `${a.toHuman(currency === "XLM" ? 5 : 6)} ${currency}`;
}

const ZERO_EVM = "0x0000000000000000000000000000000000000000";
const ZERO_STELLAR = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4LC";

export function BridgeCalculatorDialog({
	trigger,
}: BridgeCalculatorDialogProps) {
	const [open, setOpen] = useState(false);
	const networks = useNetworks();
	const evm = useEvmWallet();
	const stellar = useStellarWallet();

	const evmDefault = networks.find((n) => n.family === ChainFamily.EVM);
	const stellarDefault = networks.find((n) => n.family === ChainFamily.STELLAR);
	const [sourceId, setSourceId] = useState<string | undefined>(evmDefault?.id);
	const [destinationId, setDestinationId] = useState<string | undefined>(
		stellarDefault?.id,
	);
	const [amountText, setAmountText] = useState("1");
	const [chosenFinality, setFinality] = useState<FinalityThreshold>(
		FinalityThreshold.FAST,
	);

	const source = networks.find((n) => n.id === sourceId);
	const destination = networks.find((n) => n.id === destinationId);
	const finality = effectiveFinality(source, chosenFinality);

	const swap = () => {
		setSourceId(destinationId);
		setDestinationId(sourceId);
	};

	const parsedAmount = useMemo(() => {
		if (!source || !amountText) return undefined;
		try {
			return Amount.fromHuman(amountText, source.token().decimals);
		} catch {
			return undefined;
		}
	}, [amountText, source]);

	const quote = useQuote(source, destination, finality);
	const feeBps = quote.data?.feeBps ?? 0;

	const sender = useMemo(() => {
		if (!source) return undefined;
		if (source.family === ChainFamily.EVM) return evm.address ?? ZERO_EVM;
		return stellar.address ?? ZERO_STELLAR;
	}, [source, evm.address, stellar.address]);

	const recipient = useMemo(() => {
		if (!destination) return undefined;
		if (destination.family === ChainFamily.EVM) return evm.address ?? ZERO_EVM;
		return stellar.address ?? ZERO_STELLAR;
	}, [destination, evm.address, stellar.address]);

	const calcRequest = useMemo<BridgeRequest | undefined>(() => {
		if (!source || !destination || !parsedAmount || !sender || !recipient) {
			return undefined;
		}
		if (source.id === destination.id) return undefined;
		return new BridgeRequest({
			source,
			destination,
			amount: parsedAmount,
			recipient,
			sender,
			maxFee: 0n,
			minFinalityThreshold: finality,
			feeBps,
		});
	}, [source, destination, parsedAmount, sender, recipient, finality, feeBps]);

	const gas = useGasEstimate(open ? calcRequest : undefined);

	const symbols = useMemo<PriceSymbol[]>(() => {
		const out = new Set<PriceSymbol>(["USDC"]);
		const allowed = new Set<PriceSymbol>([
			"ETH",
			"AVAX",
			"POL",
			"XLM",
			"S",
			"SEI",
			"HYPE",
		]);
		const add = (s: string) => {
			if (allowed.has(s as PriceSymbol)) out.add(s as PriceSymbol);
		};
		if (gas.data?.sourceCurrency) add(gas.data.sourceCurrency);
		if (gas.data?.destinationCurrency) add(gas.data.destinationCurrency);
		return [...out];
	}, [gas.data?.sourceCurrency, gas.data?.destinationCurrency]);
	const prices = usePrices(symbols);
	const usdc = prices.data?.USDC ?? 1;

	const feeAmount = useMemo(
		() =>
			parsedAmount
				? FeeMath.feeSubunits(parsedAmount.scaleTo(6).raw, feeBps)
				: 0n,
		[parsedAmount, feeBps],
	);
	const feeUsdc = Amount.fromRaw(feeAmount, 6);

	const youReceive = useMemo(() => {
		if (!parsedAmount || !destination) return undefined;
		const sourceCctp = parsedAmount.scaleTo(6).raw;
		const net = sourceCctp > feeAmount ? sourceCctp - feeAmount : 0n;
		return Amount.fromRaw(net, 6).scaleTo(destination.token().decimals);
	}, [parsedAmount, feeAmount, destination]);

	const etaText = (() => {
		const s = quote.data?.estimatedSeconds;
		if (!s) return "calculating";
		return s < 90 ? `${s} seconds` : `${Math.round(s / 60)} minutes`;
	})();

	const sameChain = source && destination && source.id === destination.id;

	const sourceGasUsd =
		gas.data && gas.data.sourceCostNative > 0n
			? nativeToUsd(
					gas.data.sourceCostNative,
					gas.data.sourceCurrency,
					prices.data?.[gas.data.sourceCurrency as PriceSymbol],
				)
			: undefined;
	const destGasUsd =
		gas.data?.destinationCostNative && gas.data.destinationCurrency
			? nativeToUsd(
					gas.data.destinationCostNative,
					gas.data.destinationCurrency,
					prices.data?.[gas.data.destinationCurrency as PriceSymbol],
				)
			: undefined;
	const feeUsd = usdcAmountToUsd(feeUsdc, usdc);
	const sendUsd = parsedAmount
		? usdcAmountToUsd(parsedAmount, usdc)
		: undefined;
	const receiveUsd = youReceive ? usdcAmountToUsd(youReceive, usdc) : undefined;

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Bridge calculator</DialogTitle>
					<DialogDescription>
						Estimate fees and what you'd receive on any CCTP route. Uses your
						connected wallet for gas estimation when available, otherwise
						simulates with zero addresses.
					</DialogDescription>
				</DialogHeader>

				<div className="flex flex-col gap-2">
					<div className="space-y-1.5">
						<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
							From
						</Label>
						<NetworkSelector
							ariaLabel="Source network"
							networks={networks}
							value={source}
							excludeId={destinationId}
							onSelect={(n) => setSourceId(n.id)}
						/>
					</div>
					<button
						type="button"
						onClick={swap}
						className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
						aria-label="Swap"
					>
						<SwitchVertical01 className="h-3 w-3" />
					</button>
					<div className="space-y-1.5">
						<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
							To
						</Label>
						<NetworkSelector
							ariaLabel="Destination network"
							networks={networks}
							value={destination}
							excludeId={sourceId}
							onSelect={(n) => setDestinationId(n.id)}
						/>
					</div>
				</div>

				<div className="space-y-1.5">
					<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
						Amount
					</Label>
					<div className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2">
						<input
							inputMode="decimal"
							placeholder="0.00"
							value={amountText}
							onChange={(e) => {
								const v = e.target.value.replace(/[^\d.]/g, "");
								const parts = v.split(".");
								const safe =
									parts.length > 2
										? `${parts[0]}.${parts.slice(1).join("")}`
										: v;
								setAmountText(safe);
							}}
							className="w-full min-w-0 bg-transparent text-xl font-semibold mono text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
						/>
						<UsdcBadge size={20} />
					</div>
				</div>

				<div className="space-y-1.5">
					<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
						Transfer speed
					</Label>
					<FinalityToggle
						value={finality}
						onChange={setFinality}
						source={source}
					/>
				</div>

				<Separator />

				{sameChain ? (
					<p className="text-[11px] text-destructive">
						Source and destination must differ.
					</p>
				) : (
					<section className="space-y-3 rounded-md border border-border bg-card p-3.5">
						<div className="flex items-center justify-between">
							<ChainSummary network={source} label="From" />
							<ArrowRight className="h-4 w-4 text-muted-foreground" />
							<ChainSummary network={destination} label="To" alignRight />
						</div>
						<Separator />

						<Row
							label="You send"
							value={
								<PrimaryAmount
									primary={`${parsedAmount?.toHuman() ?? "0"} USDC`}
									usd={sendUsd}
								/>
							}
						/>
						<Row
							label="You receive"
							hint="Burn amount minus Circle's fee."
							value={
								<PrimaryAmount
									primary={`${youReceive ? youReceive.toHuman() : "—"} USDC`}
									usd={receiveUsd}
								/>
							}
						/>
						<Separator />
						<Row
							label="Circle network fee"
							hint={GLOSSARY.networkFee}
							loading={quote.isFetching}
							value={
								quote.isFetching ? (
									<Spinner size={11} />
								) : feeBps ? (
									<PrimaryAmount
										primary={`${feeUsdc.toHuman(6)} USDC (${(feeBps / 100).toFixed(3)}%)`}
										usd={feeUsd}
									/>
								) : (
									"0 USDC (free)"
								)
							}
						/>
						<Row
							label={
								source?.family === ChainFamily.STELLAR
									? "Source Soroban fee (est.)"
									: "Source gas (est.)"
							}
							hint={
								source?.family === ChainFamily.STELLAR
									? "Simulated Soroban resource fee plus base inclusion fee. Paid in XLM at sign time."
									: "Gas units × current gas price. Paid in the source chain's native token at sign time."
							}
							loading={gas.isFetching}
							value={
								gas.isFetching ? (
									<Spinner size={11} />
								) : gas.data && gas.data.sourceCostNative > 0n ? (
									<PrimaryAmount
										primary={formatNative(
											gas.data.sourceCostNative,
											gas.data.sourceCurrency,
										)}
										usd={sourceGasUsd}
									/>
								) : (
									"—"
								)
							}
						/>
						<Row
							label="Destination cost (est.)"
							hint={
								destination?.family === ChainFamily.STELLAR
									? "CctpForwarder.mint_and_forward Soroban resource fee. Paid in XLM by whoever calls the forwarder (you, when minting on Stellar)."
									: "MessageTransmitter.receiveMessage. ~180k gas at current gas price. Anyone can submit; in this app you'd sign it."
							}
							loading={gas.isFetching}
							value={
								gas.isFetching ? (
									<Spinner size={11} />
								) : gas.data?.destinationCostNative &&
									gas.data.destinationCurrency ? (
									<PrimaryAmount
										primary={formatNative(
											gas.data.destinationCostNative,
											gas.data.destinationCurrency,
										)}
										usd={destGasUsd}
									/>
								) : (
									"—"
								)
							}
						/>
						<Row
							label="Estimated time"
							hint={GLOSSARY.estimatedTime}
							value={
								<span className="inline-flex items-center gap-1">
									<Hourglass01 className="h-3 w-3 text-muted-foreground" />
									{etaText}
								</span>
							}
						/>
						<Row
							label="Route"
							hint={GLOSSARY.route}
							value={
								source && destination ? (
									<span className="inline-flex items-center gap-1.5">
										<span>{source.shortName}</span>
										<ArrowRight className="h-3 w-3 text-muted-foreground" />
										<span>{destination.shortName}</span>
										<span className="text-muted-foreground">·</span>
										<span>domain {source.cctpDomain}</span>
										<ArrowRight className="h-3 w-3 text-muted-foreground" />
										<span>{destination.cctpDomain}</span>
									</span>
								) : (
									"—"
								)
							}
						/>
					</section>
				)}

				<p className="text-[10px] text-muted-foreground">
					Estimates only. Iris fees, gas prices, and USD rates change between
					this preview and submission. USD pricing via CoinGecko.
				</p>
			</DialogContent>
		</Dialog>
	);
}

function PrimaryAmount({ primary, usd }: { primary: string; usd?: string }) {
	return (
		<span className="inline-flex items-baseline gap-1.5">
			<span className="text-foreground">{primary}</span>
			{usd ? (
				<span className="text-[10px] text-muted-foreground">≈ {usd}</span>
			) : null}
		</span>
	);
}

function ChainSummary({
	network,
	label,
	alignRight,
}: {
	network?: Parameters<typeof ChainIcon>[0]["network"];
	label: string;
	alignRight?: boolean;
}) {
	return (
		<div
			className={cn(
				"flex items-center gap-2",
				alignRight && "flex-row-reverse text-right",
			)}
		>
			{network ? <ChainIcon network={network} size={26} /> : null}
			<div className={cn("min-w-0", alignRight && "items-end")}>
				<div className="text-[10px] uppercase tracking-wider text-muted-foreground">
					{label}
				</div>
				<div className="text-sm font-medium text-foreground truncate">
					{network?.name ?? "—"}
				</div>
			</div>
		</div>
	);
}

function Row({
	label,
	hint,
	value,
	loading,
}: {
	label: string;
	hint?: string;
	value: React.ReactNode;
	loading?: boolean;
}) {
	return (
		<div className="flex items-center justify-between text-xs">
			<span className="flex items-center gap-1.5 text-muted-foreground">
				{label}
				{hint ? <InfoHint text={hint} /> : null}
			</span>
			<span className="flex items-center gap-1.5 text-foreground mono">
				{loading ? <Spinner size={11} /> : null}
				{value}
			</span>
		</div>
	);
}
