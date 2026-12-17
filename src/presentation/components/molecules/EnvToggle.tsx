"use client";

import { Environment } from "@zethub/bridge";
import { cn } from "@/lib/utils";

const OPTIONS = [
	{ value: Environment.TESTNET, label: "Testnet" },
	{ value: Environment.MAINNET, label: "Mainnet" },
] as const;

interface EnvToggleProps {
	environment: Environment;
	onChange: (env: Environment) => void;
}

export function EnvToggle({ environment, onChange }: EnvToggleProps) {
	return (
		<div className="inline-flex items-center rounded-md border border-border bg-card p-0.5">
			{OPTIONS.map((opt) => {
				const active = opt.value === environment;
				return (
					<button
						key={opt.value}
						type="button"
						onClick={() => onChange(opt.value)}
						className={cn(
							"rounded px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide transition-colors cursor-pointer",
							active
								? "bg-secondary text-foreground"
								: "text-muted-foreground hover:text-foreground",
						)}
					>
						{opt.label}
					</button>
				);
			})}
		</div>
	);
}
