"use client";

import type { BridgeMemo } from "@/lib/models/entities/BridgeRequest";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { cn } from "@/lib/utils";

const MEMO_TYPES: { value: BridgeMemo["type"]; label: string; hint: string }[] =
	[
		{ value: "text", label: "Text", hint: "Up to 28 ASCII characters" },
		{ value: "id", label: "ID", hint: "Unsigned 64-bit number" },
		{ value: "hash", label: "Hash", hint: "32-byte hex" },
		{ value: "return", label: "Return", hint: "32-byte hex" },
	];

interface MemoFieldProps {
	type: BridgeMemo["type"];
	value: string;
	onChangeType: (type: BridgeMemo["type"]) => void;
	onChangeValue: (value: string) => void;
	invalid?: boolean;
	supported: boolean;
	sourceName: string;
}

export function MemoField({
	type,
	value,
	onChangeType,
	onChangeValue,
	invalid,
	supported,
	sourceName,
}: MemoFieldProps) {
	if (!supported) return null;
	const currentHint = MEMO_TYPES.find((m) => m.value === type)?.hint ?? "";
	return (
		<div className="space-y-1.5">
			<div className="flex items-baseline justify-between">
				<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
					Memo (optional)
				</Label>
				<span className="text-[10px] text-muted-foreground">
					Attached to your {sourceName} transaction · {currentHint}
				</span>
			</div>
			<div className="flex items-stretch gap-2">
				<div className="inline-flex overflow-hidden rounded-md border border-border bg-card p-0.5">
					{MEMO_TYPES.map((opt) => {
						const active = opt.value === type;
						return (
							<button
								key={opt.value}
								type="button"
								onClick={() => onChangeType(opt.value)}
								className={cn(
									"px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide transition-colors cursor-pointer rounded",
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
				<Input
					value={value}
					onChange={(e) => onChangeValue(e.target.value)}
					placeholder={type === "text" ? "e.g. invoice-1042" : ""}
					maxLength={type === "text" ? 28 : 66}
					spellCheck={false}
					autoComplete="off"
					className={cn(
						"flex-1 mono",
						invalid &&
							"border-destructive/50 focus-visible:ring-destructive/40",
					)}
				/>
			</div>
		</div>
	);
}
