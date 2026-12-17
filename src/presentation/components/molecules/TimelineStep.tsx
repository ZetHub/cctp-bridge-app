"use client";

import type { ReactNode } from "react";
import { Check, AlertCircle } from "../atoms/Icon";
import { Spinner } from "../atoms/Spinner";
import { cn } from "@/lib/utils";

export type StepState = "pending" | "active" | "done" | "error";

interface TimelineStepProps {
	index: number;
	title: string;
	description?: string;
	state: StepState;
	meta?: ReactNode;
	last?: boolean;
	children?: ReactNode;
}

export function TimelineStep({
	index,
	title,
	description,
	state,
	meta,
	last,
	children,
}: TimelineStepProps) {
	return (
		<li className="flex gap-3">
			<div className="relative flex flex-col items-center">
				<span
					className={cn(
						"flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold mono transition-colors",
						state === "done" &&
							"border-success/40 bg-success/10 text-[hsl(142_70%_70%)]",
						state === "active" &&
							"border-primary/40 bg-primary/10 text-primary animate-pulse-soft",
						state === "pending" &&
							"border-border bg-card text-muted-foreground",
						state === "error" &&
							"border-destructive/40 bg-destructive/10 text-[hsl(0_70%_75%)]",
					)}
				>
					{state === "done" ? (
						<Check className="h-3.5 w-3.5" />
					) : state === "error" ? (
						<AlertCircle className="h-3.5 w-3.5" />
					) : state === "active" ? (
						<Spinner size={13} />
					) : (
						index
					)}
				</span>
				{!last ? (
					<span
						className={cn(
							"mt-1 w-px flex-1",
							state === "done" ? "bg-success/30" : "bg-border",
						)}
					/>
				) : null}
			</div>
			<div className="flex-1 pb-5">
				<div className="flex items-center justify-between gap-3">
					<p
						className={cn(
							"text-sm",
							state === "active" || state === "done"
								? "font-medium text-foreground"
								: "text-muted-foreground",
						)}
					>
						{title}
					</p>
					{meta}
				</div>
				{description ? (
					<p className="mt-0.5 text-[11px] text-muted-foreground">
						{description}
					</p>
				) : null}
				{children}
			</div>
		</li>
	);
}
