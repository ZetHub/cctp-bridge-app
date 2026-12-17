"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { NetworkPill } from "../molecules/NetworkPill";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { ChainIcon } from "../atoms/ChainIcon";
import { Check, SearchSm, XClose } from "../atoms/Icon";
import { cn } from "@/lib/utils";

interface NetworkSelectorProps {
	ariaLabel: string;
	networks: readonly Network[];
	value?: Network;
	excludeId?: string;
	onSelect: (network: Network) => void;
}

const SEARCH_DEBOUNCE_MS = 500;

function matches(n: Network, q: string): boolean {
	if (!q) return true;
	const needle = q.toLowerCase();
	if (n.name.toLowerCase().includes(needle)) return true;
	if (n.id.toLowerCase().includes(needle)) return true;
	if (n.shortName?.toLowerCase().includes(needle)) return true;
	if (n.evmChainId != null && String(n.evmChainId).includes(needle))
		return true;
	if (n.cctpDomain != null && String(n.cctpDomain) === needle) return true;
	return false;
}

export function NetworkSelector({
	ariaLabel,
	networks,
	value,
	excludeId,
	onSelect,
}: NetworkSelectorProps) {
	const [open, setOpen] = useState(false);
	const [rawQuery, setRawQuery] = useState("");
	const [debounced, setDebounced] = useState("");
	const [activeIndex, setActiveIndex] = useState(0);
	const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

	useEffect(() => {
		if (!open) {
			setRawQuery("");
			setDebounced("");
			setActiveIndex(0);
			return;
		}
		const t = setTimeout(
			() => setDebounced(rawQuery.trim()),
			SEARCH_DEBOUNCE_MS,
		);
		return () => clearTimeout(t);
	}, [rawQuery, open]);

	const { evm, stellar, flat } = useMemo(() => {
		const filtered = networks.filter(
			(n) => matches(n, debounced) && excludeId !== n.id,
		);
		const stellarList = filtered.filter(
			(n) => n.family === ChainFamily.STELLAR,
		);
		const evmList = filtered.filter((n) => n.family === ChainFamily.EVM);
		return {
			stellar: stellarList,
			evm: evmList,
			flat: [...stellarList, ...evmList],
		};
	}, [networks, debounced, excludeId]);

	useEffect(() => {
		setActiveIndex(0);
	}, []);

	useEffect(() => {
		if (!open) return;
		const el = itemRefs.current[activeIndex];
		el?.scrollIntoView({ block: "nearest" });
	}, [activeIndex, open]);

	const handleSelect = (n: Network) => {
		onSelect(n);
		setOpen(false);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Escape") {
			e.stopPropagation();
			if (rawQuery) setRawQuery("");
			else setOpen(false);
			return;
		}
		if (e.key === "ArrowDown") {
			e.preventDefault();
			if (flat.length === 0) return;
			setActiveIndex((i) => (i + 1) % flat.length);
			return;
		}
		if (e.key === "ArrowUp") {
			e.preventDefault();
			if (flat.length === 0) return;
			setActiveIndex((i) => (i - 1 + flat.length) % flat.length);
			return;
		}
		if (e.key === "Enter") {
			e.preventDefault();
			const picked = flat[activeIndex];
			if (picked) handleSelect(picked);
		}
	};

	const empty = flat.length === 0;

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<NetworkPill ariaLabel={ariaLabel} network={value} />
			</PopoverTrigger>
			<PopoverContent
				inline
				align="start"
				sideOffset={6}
				collisionPadding={12}
				avoidCollisions
				onWheel={(e) => {
					e.currentTarget.scrollTop += e.deltaY;
					e.stopPropagation();
				}}
				style={{
					maxHeight: "min(70vh, 28rem)",
					overflowY: "auto",
					overscrollBehavior: "contain",
					pointerEvents: "auto",
				}}
				className="w-[--radix-popover-trigger-width] min-w-[300px] p-1.5"
			>
				<div className="relative mb-1">
					<SearchSm className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
					<input
						type="text"
						value={rawQuery}
						onChange={(e) => setRawQuery(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="Search network"
						className="w-full border-0 bg-transparent py-1.5 pl-8 pr-7 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
					/>
					{rawQuery ? (
						<button
							type="button"
							onClick={() => setRawQuery("")}
							aria-label="Clear search"
							className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
						>
							<XClose className="h-3 w-3" />
						</button>
					) : null}
				</div>
				<div className="-mx-1.5 mb-1 h-px bg-border" />

				{empty ? (
					<div className="px-2 py-6 text-center text-xs text-muted-foreground">
						No networks match &ldquo;{debounced}&rdquo;
					</div>
				) : (
					<>
						{stellar.length > 0 ? (
							<Group
								heading="Stellar"
								networks={stellar}
								startIndex={0}
								activeIndex={activeIndex}
								value={value}
								onSelect={handleSelect}
								onHover={setActiveIndex}
								itemRefs={itemRefs}
							/>
						) : null}
						{stellar.length > 0 && evm.length > 0 ? (
							<div className="my-1 h-px bg-border" />
						) : null}
						{evm.length > 0 ? (
							<Group
								heading="EVM"
								networks={evm}
								startIndex={stellar.length}
								activeIndex={activeIndex}
								value={value}
								onSelect={handleSelect}
								onHover={setActiveIndex}
								itemRefs={itemRefs}
							/>
						) : null}
					</>
				)}
			</PopoverContent>
		</Popover>
	);
}

function Group({
	heading,
	networks,
	startIndex,
	activeIndex,
	value,
	onSelect,
	onHover,
	itemRefs,
}: {
	heading: string;
	networks: readonly Network[];
	startIndex: number;
	activeIndex: number;
	value?: Network;
	onSelect: (n: Network) => void;
	onHover: (i: number) => void;
	itemRefs: React.MutableRefObject<Array<HTMLButtonElement | null>>;
}) {
	return (
		<div>
			<div className="px-2 pb-1 pt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
				{heading}
			</div>
			<ul className="space-y-0.5">
				{networks.map((n, i) => {
					const flatIdx = startIndex + i;
					const selected = value?.id === n.id;
					const active = flatIdx === activeIndex;
					return (
						<li key={n.id}>
							<button
								ref={(el) => {
									itemRefs.current[flatIdx] = el;
								}}
								type="button"
								onClick={() => onSelect(n)}
								onMouseEnter={() => onHover(flatIdx)}
								className={cn(
									"flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition-colors cursor-pointer",
									active && "bg-secondary",
									!active && selected && "bg-secondary/60",
								)}
							>
								<div className="flex items-center gap-3 min-w-0">
									<ChainIcon network={n} size={22} />
									<div className="min-w-0">
										<div className="text-sm text-foreground truncate">
											{n.name}
										</div>
										{n.family === ChainFamily.EVM && n.evmChainId ? (
											<div className="text-[10px] uppercase tracking-wider text-muted-foreground mono">
												Chain {n.evmChainId}
											</div>
										) : null}
									</div>
								</div>
								{selected ? <Check className="h-4 w-4 text-primary" /> : null}
							</button>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
