"use client";

import { type ReactNode, useMemo, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { NetworkPill } from "../molecules/NetworkPill";
import { ChainIcon } from "../atoms/ChainIcon";
import { ArrowRight, Check } from "../atoms/Icon";
import { sileo } from "../ui/sileo";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { recipientSchemaFor } from "@/schemas/address.schema";
import { useNetworks } from "../../hooks/useNetworks";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";

interface InitialValues {
	sourceId?: string;
	destinationId?: string;
	recipient?: string;
	existingId?: string;
}

interface RecoverTransferDialogProps {
	trigger: ReactNode;
	initial?: InitialValues;
}

export function RecoverTransferDialog({
	trigger,
	initial,
}: RecoverTransferDialogProps) {
	const networks = useNetworks();
	const { transfers } = useApp();
	const [open, setOpen] = useState(false);

	const evmDefault = networks.find((n) => n.family === ChainFamily.EVM);
	const stellarDefault = networks.find((n) => n.family === ChainFamily.STELLAR);
	const [sourceId, setSourceId] = useState<string | undefined>(
		initial?.sourceId ?? evmDefault?.id,
	);
	const [destinationId, setDestinationId] = useState<string | undefined>(
		initial?.destinationId ?? stellarDefault?.id,
	);
	const [burnTxHash, setBurnTxHash] = useState("");
	const [recipient, setRecipient] = useState(initial?.recipient ?? "");
	const [submitting, setSubmitting] = useState(false);

	const source = networks.find((n) => n.id === sourceId);
	const destination = networks.find((n) => n.id === destinationId);

	const burnHashValid = useMemo(() => {
		if (!burnTxHash || !source) return false;
		if (source.family === ChainFamily.EVM)
			return /^0x[0-9a-fA-F]{64}$/.test(burnTxHash.trim());
		return /^[0-9a-fA-F]{64}$/.test(burnTxHash.trim().replace(/^0x/, ""));
	}, [burnTxHash, source]);

	const recipientValid = useMemo(() => {
		if (!destination || !recipient) return false;
		return recipientSchemaFor(destination.family).safeParse(recipient).success;
	}, [destination, recipient]);

	const blockingReason = (() => {
		if (!source) return "Pick a source chain.";
		if (!destination) return "Pick a destination chain.";
		if (source.id === destination.id)
			return "Source and destination must differ.";
		if (!burnTxHash) return "Paste the burn transaction hash.";
		if (!burnHashValid)
			return source.family === ChainFamily.EVM
				? "Burn tx must be a 0x-prefixed 64-character hex string."
				: "Burn tx must be 64 hex characters.";
		if (!recipient) return "Paste the recipient address.";
		if (!recipientValid)
			return "Recipient doesn't match the destination chain.";
		return undefined;
	})();

	const handleSubmit = async () => {
		if (blockingReason || !source || !destination) return;
		setSubmitting(true);
		try {
			await transfers.recover({
				sourceNetworkId: source.id,
				destinationNetworkId: destination.id,
				burnTxHash: burnTxHash.trim(),
				recipient: recipient.trim(),
				existingId: initial?.existingId,
			});
			sileo.success({
				title: initial?.existingId ? "Transfer updated" : "Transfer added",
				description:
					"Click Resume to re-poll Iris and mint on the destination.",
			});
			setOpen(false);
			setBurnTxHash("");
			setRecipient("");
		} catch (err) {
			sileo.error({
				title: "Couldn't add transfer",
				description: err instanceof Error ? err.message : String(err),
			});
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{initial?.existingId ? "Add burn tx hash" : "Recover a transfer"}
					</DialogTitle>
					<DialogDescription>
						{initial?.existingId
							? "Paste the source-chain burn transaction hash. We'll re-poll Iris and let you mint on the destination."
							: "If a CCTP burn already landed on the source chain but you don't see it in Your transfers, paste the details here. We'll create a record so you can re-poll Iris and mint on the destination."}
					</DialogDescription>
				</DialogHeader>

				<div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
					<div className="space-y-1.5">
						<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
							From
						</Label>
						<NetworkPicker
							networks={networks}
							value={source}
							excludeId={destinationId}
							onSelect={(n) => setSourceId(n.id)}
							ariaLabel="Source network"
						/>
					</div>
					<ArrowRight className="mb-2.5 h-4 w-4 text-muted-foreground" />
					<div className="space-y-1.5">
						<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
							To
						</Label>
						<NetworkPicker
							networks={networks}
							value={destination}
							excludeId={sourceId}
							onSelect={(n) => setDestinationId(n.id)}
							ariaLabel="Destination network"
						/>
					</div>
				</div>

				<div className="space-y-1.5">
					<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
						Burn transaction hash
					</Label>
					<Input
						value={burnTxHash}
						onChange={(e) => setBurnTxHash(e.target.value)}
						placeholder={
							source?.family === ChainFamily.EVM
								? "0x938f…ba31"
								: "32-byte Soroban tx hash"
						}
						spellCheck={false}
						autoComplete="off"
						className="mono"
					/>
				</div>

				<div className="space-y-1.5">
					<Label className="text-xs text-muted-foreground normal-case tracking-normal font-medium">
						Recipient on {destination?.name ?? "destination"}
					</Label>
					<Input
						value={recipient}
						onChange={(e) => setRecipient(e.target.value)}
						placeholder={
							destination?.family === ChainFamily.STELLAR ? "GABC…XYZ" : "0x…"
						}
						spellCheck={false}
						autoComplete="off"
						className="mono"
					/>
				</div>

				<DialogFooter className="gap-2 sm:gap-2">
					<Button
						variant="outline"
						onClick={() => setOpen(false)}
						disabled={submitting}
					>
						Cancel
					</Button>
					<Button
						onClick={handleSubmit}
						disabled={Boolean(blockingReason) || submitting}
					>
						{blockingReason ?? "Add transfer"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function NetworkPicker({
	networks,
	value,
	excludeId,
	onSelect,
	ariaLabel,
}: {
	networks: readonly Network[];
	value?: Network;
	excludeId?: string;
	onSelect: (n: Network) => void;
	ariaLabel: string;
}) {
	const [open, setOpen] = useState(false);
	const choose = (n: Network) => {
		onSelect(n);
		setOpen(false);
	};
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<NetworkPill network={value} ariaLabel={ariaLabel} />
			</PopoverTrigger>
			<PopoverContent
				align="start"
				sideOffset={6}
				className="w-[--radix-popover-trigger-width] min-w-[260px] p-1.5"
			>
				<ul className="space-y-0.5">
					{networks.map((n) => {
						const selected = value?.id === n.id;
						const disabled = excludeId === n.id;
						return (
							<li key={n.id}>
								<button
									type="button"
									onClick={() => choose(n)}
									disabled={disabled}
									className={cn(
										"flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer",
										selected && "bg-secondary",
									)}
								>
									<span className="flex items-center gap-3 min-w-0">
										<ChainIcon network={n} size={22} />
										<span className="text-sm text-foreground truncate">
											{n.name}
										</span>
									</span>
									{selected ? <Check className="h-4 w-4 text-primary" /> : null}
								</button>
							</li>
						);
					})}
				</ul>
			</PopoverContent>
		</Popover>
	);
}
