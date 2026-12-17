"use client";

import { FinalityThreshold } from "@zethub/bridge";
import { Lightning01, Shield01 } from "../atoms/Icon";
import { cn } from "@/lib/utils";

const OPTIONS = [
	{
		value: FinalityThreshold.FAST,
		label: "Fast",
		Icon: Lightning01,
		sub: "≈ seconds",
	},
	{
		value: FinalityThreshold.STANDARD,
		label: "Standard",
		Icon: Shield01,
		sub: "≈ 15 min",
	},
] as const;

interface FinalityToggleProps {
	value: FinalityThreshold;
	onChange: (next: FinalityThreshold) => void;
}

export function FinalityToggle({ value, onChange }: FinalityToggleProps) {
	return (
		<div className="grid grid-cols-2 gap-2">
			{OPTIONS.map((opt) => {
				const active = opt.value === value;
				const Icon = opt.Icon;
				return (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						className={cn(
							"flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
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
								{opt.sub}
							</div>
						</div>
					</button>
				);
			})}
		</div>
	);
}
