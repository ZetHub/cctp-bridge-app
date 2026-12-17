"use client";

import { FinalityThreshold, type Network } from "@zethub/bridge";
import { Lightning01, Shield01 } from "../atoms/Icon";
import { attestationTimeText, supportsFast } from "@/lib/cctp/finality";
import { cn } from "@/lib/utils";

const OPTIONS = [
	{
		value: FinalityThreshold.FAST,
		label: "Fast",
		Icon: Lightning01,
	},
	{
		value: FinalityThreshold.STANDARD,
		label: "Standard",
		Icon: Shield01,
	},
] as const;

interface FinalityToggleProps {
	value: FinalityThreshold;
	onChange: (next: FinalityThreshold) => void;
	source?: Network;
}

export function FinalityToggle({
	value,
	onChange,
	source,
}: FinalityToggleProps) {
	return (
		<div className="grid grid-cols-2 gap-2">
			{OPTIONS.map((opt) => {
				const active = opt.value === value;
				const Icon = opt.Icon;
				const unavailable =
					opt.value === FinalityThreshold.FAST && !supportsFast(source);
				return (
					<button
						key={opt.value}
						type="button"
						disabled={unavailable}
						onClick={() => onChange(opt.value)}
						className={cn(
							"flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
							active
								? "border-primary/60 bg-primary/[0.08]"
								: "border-border bg-card hover:bg-secondary",
						)}
					>
						<Icon
							className={cn(
								"h-4 w-4 shrink-0",
								active ? "text-primary" : "text-muted-foreground",
							)}
						/>
						<div className="min-w-0">
							<div
								className={cn(
									"text-sm font-medium",
									active ? "text-foreground" : "text-foreground/80",
								)}
							>
								{opt.label}
							</div>
							<div className="text-[11px] text-muted-foreground mono">
								{unavailable
									? `Not on ${source?.shortName}`
									: source
										? attestationTimeText(source, opt.value)
										: null}
							</div>
						</div>
					</button>
				);
			})}
		</div>
	);
}
