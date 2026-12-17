"use client";

import type { BridgeEventRecord } from "@/lib/models/entities/BridgeTransaction";
import { CctpEventDescription } from "@/lib/cctp/events";
import { CheckCircle, ArrowDown, ArrowUp } from "../atoms/Icon";
import { cn } from "@/lib/utils";

interface EventListProps {
	events: readonly BridgeEventRecord[];
	className?: string;
}

export function EventList({ events, className }: EventListProps) {
	if (!events.length) {
		return (
			<p className={cn("text-[11px] text-muted-foreground", className)}>
				No on-chain events observed yet.
			</p>
		);
	}
	return (
		<ul className={cn("space-y-1.5", className)}>
			{events.map((event) => {
				const desc =
					CctpEventDescription[event.name as keyof typeof CctpEventDescription];
				const SideIcon = event.side === "source" ? ArrowUp : ArrowDown;
				return (
					<li
						key={`${event.name}-${event.observedAt}-${event.txHash ?? ""}`}
						className="flex items-start gap-2 rounded-md border border-border bg-card px-2.5 py-1.5"
					>
						<span className="mt-0.5 flex h-4 w-4 items-center justify-center text-success">
							<CheckCircle className="h-3.5 w-3.5" />
						</span>
						<div className="min-w-0 flex-1">
							<div className="flex items-center gap-1.5 text-[12px] text-foreground">
								<SideIcon className="h-3 w-3 text-muted-foreground" />
								<code className="mono">{event.name}</code>
								<span className="text-[10px] uppercase tracking-wider text-muted-foreground">
									{event.side}
								</span>
							</div>
							{desc ? (
								<p className="text-[10px] text-muted-foreground">{desc}</p>
							) : null}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
