"use client";

import type { Network } from "@zethub/bridge";
import type { Amount } from "@/lib/models/value-objects/Amount";
import { Spinner } from "../atoms/Spinner";
import { UsdcBadge } from "../atoms/UsdcBadge";
import { cn } from "@/lib/utils";

interface AmountFieldProps {
	value: string;
	onChange: (next: string) => void;
	network?: Network;
	balance?: Amount;
	isBalanceLoading?: boolean;
	onMax?: () => void;
	invalid?: boolean;
	errorText?: string;
}

export function AmountField({
	value,
	onChange,
	network,
	balance,
	isBalanceLoading,
	onMax,
	invalid,
	errorText,
}: AmountFieldProps) {
	const decimals = network ? network.token().decimals : 6;

	const handle = (raw: string) => {
		const sanitized = raw.replace(/[^\d.]/g, "");
		const parts = sanitized.split(".");
		const safe =
			parts.length > 2 ? `${parts[0]}.${parts.slice(1).join("")}` : sanitized;
		const [intPart, fracPart] = safe.split(".");
		const truncated =
			fracPart != null ? `${intPart}.${fracPart.slice(0, decimals)}` : intPart;
		onChange(truncated);
	};

	return (
		<div
			className={cn(
				"rounded-lg border border-border bg-card p-3.5 transition-colors",
				invalid && "border-destructive/50",
			)}
		>
			<div className="flex items-center justify-between text-[11px] text-muted-foreground">
				<span className="font-medium">Amount</span>
				<span className="flex items-center gap-1 mono">
					Balance:
					{isBalanceLoading ? (
						<Spinner size={11} />
					) : (
						<span className="text-foreground/90">
							{balance ? balance.toHuman(4) : "0.00"}
						</span>
					)}
				</span>
			</div>
			<div className="mt-1.5 flex items-center gap-3">
				<input
					inputMode="decimal"
					placeholder="0.00"
					value={value}
					onChange={(e) => handle(e.target.value)}
					className="w-full min-w-0 bg-transparent text-[28px] font-semibold mono text-foreground placeholder:text-muted-foreground/40 focus:outline-none"
				/>
				<button
					type="button"
					onClick={onMax}
					disabled={!balance || balance.isZero()}
					className="rounded-md border border-border bg-secondary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-foreground/80 transition-colors hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
				>
					Max
				</button>
				<UsdcBadge size={22} />
			</div>
			{invalid && errorText ? (
				<p className="mt-2 text-xs text-destructive">{errorText}</p>
			) : null}
		</div>
	);
}
