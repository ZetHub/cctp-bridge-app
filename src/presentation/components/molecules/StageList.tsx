"use client";

import type { BridgeStageRecord } from "@/lib/models/entities/BridgeTransaction";
import { Check } from "../atoms/Icon";
import { Spinner } from "../atoms/Spinner";
import { cn } from "@/lib/utils";

interface StageListProps {
	stages: readonly BridgeStageRecord[];
	active: boolean;
	className?: string;
}

export function StageList({ stages, active, className }: StageListProps) {
	if (!stages.length) return null;
	return (
		<ul className={cn("mt-2 space-y-1", className)}>
			{stages.map((stage, stageIndex) => {
				const isLast = stageIndex === stages.length - 1;
				const inProgress = active && isLast && !stage.completedAt;
				const done = Boolean(stage.completedAt);
				return (
					<li
						key={`${stage.step}-${stage.startedAt}-${stage.label}`}
						className="flex items-center gap-2 text-[11px]"
					>
						<span
							className={cn(
								"flex h-3.5 w-3.5 items-center justify-center",
								done
									? "text-[hsl(142_70%_70%)]"
									: inProgress
										? "text-primary"
										: "text-muted-foreground/60",
							)}
						>
							{done ? (
								<Check className="h-3 w-3" />
							) : inProgress ? (
								<Spinner size={11} />
							) : (
								<span className="block h-1 w-1 rounded-full bg-muted-foreground/60" />
							)}
						</span>
						<span
							className={cn(
								done
									? "text-foreground/80"
									: inProgress
										? "text-foreground"
										: "text-muted-foreground",
							)}
						>
							{stage.label}
						</span>
					</li>
				);
			})}
		</ul>
	);
}
