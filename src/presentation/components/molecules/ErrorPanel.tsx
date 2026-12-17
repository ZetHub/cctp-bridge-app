"use client";

import { useState } from "react";
import { sileo } from "../ui/sileo";
import { Copy01 } from "../atoms/Icon";
import { copyToClipboard, cn } from "@/lib/utils";

interface ErrorPanelProps {
	message: string;
	className?: string;
	preview?: number;
}

export function ErrorPanel({
	message,
	className,
	preview = 220,
}: ErrorPanelProps) {
	const [expanded, setExpanded] = useState(false);
	const isLong = message.length > preview;
	const visible =
		!isLong || expanded ? message : `${message.slice(0, preview)}…`;

	const handleCopy = async () => {
		if (await copyToClipboard(message))
			sileo.success({ title: "Error copied" });
	};

	return (
		<div
			className={cn(
				"rounded-md border border-destructive/30 bg-destructive/[0.07] text-[11px] text-[hsl(0_70%_85%)]",
				className,
			)}
		>
			<div className="flex items-start justify-between gap-2 px-3 pt-2.5">
				<span className="text-[10px] uppercase tracking-wider text-destructive/80">
					Error
				</span>
				<button
					type="button"
					onClick={handleCopy}
					className="rounded p-1 text-destructive/80 transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
					title="Copy full error"
				>
					<Copy01 className="h-3.5 w-3.5" />
				</button>
			</div>
			<pre
				className={cn(
					"mono mx-3 mb-2 mt-1 whitespace-pre-wrap break-all text-[11px] leading-snug",
					expanded ? "max-h-64 overflow-y-auto" : "",
				)}
			>
				{visible}
			</pre>
			{isLong ? (
				<button
					type="button"
					onClick={() => setExpanded((v) => !v)}
					className="block w-full border-t border-destructive/20 px-3 py-1.5 text-left text-[11px] text-destructive/80 transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
				>
					{expanded ? "Show less" : "Show full error"}
				</button>
			) : null}
		</div>
	);
}
