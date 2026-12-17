"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { InfoCircle } from "./Icon";
import { cn } from "@/lib/utils";

interface InfoHintProps {
	text: string;
	className?: string;
	side?: "top" | "right" | "bottom" | "left";
}

export function InfoHint({ text, className, side = "top" }: InfoHintProps) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<button
					type="button"
					tabIndex={0}
					aria-label={text}
					className={cn(
						"inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring cursor-help",
						className,
					)}
				>
					<InfoCircle className="h-3.5 w-3.5" />
				</button>
			</TooltipTrigger>
			<TooltipContent
				side={side}
				className="max-w-[260px] text-[11px] leading-snug"
			>
				{text}
			</TooltipContent>
		</Tooltip>
	);
}
