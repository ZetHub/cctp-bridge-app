"use client";

import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { ChainFamily } from "@zethub/bridge";
import { cn } from "@/lib/utils";

interface AddressFieldProps {
	value: string;
	onChange: (next: string) => void;
	family: ChainFamily;
	destinationName?: string;
	invalid?: boolean;
	errorText?: string;
}

export function AddressField({
	value,
	onChange,
	family,
	destinationName,
	invalid,
	errorText,
}: AddressFieldProps) {
	const helper =
		family === ChainFamily.STELLAR
			? "Stellar address starting with G (account) or C (contract)"
			: "Ethereum-style address: 0x followed by 40 hex characters";
	const placeholder =
		family === ChainFamily.STELLAR
			? "GABC…XYZ"
			: "0x0000000000000000000000000000000000000000";

	return (
		<div className="space-y-1.5">
			<div className="flex items-baseline justify-between">
				<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
					Recipient on {destinationName ?? "destination"}
				</Label>
				<span className="text-[10px] text-muted-foreground">{helper}</span>
			</div>
			<Input
				value={value}
				onChange={(e) => onChange(e.target.value)}
				placeholder={placeholder}
				spellCheck={false}
				autoComplete="off"
				className={cn(
					"mono",
					invalid && "border-destructive/50 focus-visible:ring-destructive/40",
				)}
			/>
			{invalid && errorText ? (
				<p className="text-xs text-destructive">{errorText}</p>
			) : null}
		</div>
	);
}
