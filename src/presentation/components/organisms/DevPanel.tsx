"use client";

import { sileo } from "../ui/sileo";
import { type BridgeTransactionState } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Copy01, LinkExternal01 } from "../atoms/Icon";
import { InfoHint } from "../atoms/InfoHint";
import { copyToClipboard, checksumEvm, shortAddress, cn } from "@/lib/utils";
import { useApp } from "@/context/AppContext";
import { GLOSSARY, type GlossaryKey } from "@/lib/cctp/glossary";

interface DevPanelProps {
	source?: Network;
	destination?: Network;
	tx?: BridgeTransactionState;
}

export function DevPanel({ source, destination, tx }: DevPanelProps) {
	const { irisHost } = useApp();

	if (!source && !destination) return null;

	const rows: Row[] = [];
	if (source) rows.push(...rowsFor(source, "Source"));
	if (destination) rows.push(...rowsFor(destination, "Destination"));
	rows.push({
		label: "Iris attestation API",
		glossary: "irisAttestationApi",
		value: `${irisHost}/v2/messages/{sourceDomain}?transactionHash=...`,
		section: "Off-chain",
	});
	rows.push({
		label: "Iris fees API",
		glossary: "irisFeesApi",
		value: `${irisHost}/v2/burn/USDC/fees/{src}/{dst}`,
		section: "Off-chain",
	});

	if (tx?.burnTxHash) {
		rows.push({
			label: "Burn tx hash",
			glossary: "burnTxHash",
			value: tx.burnTxHash,
			copy: true,
			href: source ? `${source.explorerUrl}/tx/${tx.burnTxHash}` : undefined,
			section: "Live transfer",
		});
	}
	if (tx?.messageHex) {
		rows.push({
			label: "CCTP message (hex)",
			glossary: "cctpMessage",
			value: `0x${tx.messageHex}`,
			copy: true,
			mono: true,
			section: "Live transfer",
		});
	}
	if (tx?.attestationHex) {
		rows.push({
			label: "Attestation (hex)",
			glossary: "attestation",
			value: `0x${tx.attestationHex}`,
			copy: true,
			mono: true,
			section: "Live transfer",
		});
	}
	if (tx?.mintTxHash) {
		rows.push({
			label: "Mint tx hash",
			glossary: "mintTxHash",
			value: tx.mintTxHash,
			copy: true,
			href: destination
				? `${destination.explorerUrl}/tx/${tx.mintTxHash}`
				: undefined,
			section: "Live transfer",
		});
	}

	const sections = groupBy(rows, (r) => r.section ?? "");

	return (
		<Card>
			<CardHeader className="pb-3">
				<CardTitle className="text-base">Developer details</CardTitle>
			</CardHeader>
			<CardContent className="space-y-5">
				{Object.entries(sections).map(([section, items]) => (
					<section key={section}>
						<div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
							{section}
						</div>
						<dl className="grid gap-1.5">
							{items.map((r) => (
								<KvRow key={`${section}-${r.label}`} row={r} />
							))}
						</dl>
					</section>
				))}
			</CardContent>
		</Card>
	);
}

interface Row {
	label: string;
	value: string;
	glossary?: GlossaryKey;
	copy?: boolean;
	href?: string;
	mono?: boolean;
	short?: boolean;
	section?: string;
}

function KvRow({ row }: { row: Row }) {
	const display = row.short ? shortAddress(row.value, 10, 8) : row.value;
	return (
		<div className="grid grid-cols-[160px_1fr_auto] items-center gap-3 rounded-md border border-border bg-card px-3 py-2 text-xs">
			<span className="flex items-center gap-1.5 text-muted-foreground">
				{row.label}
				{row.glossary ? <InfoHint text={GLOSSARY[row.glossary]} /> : null}
			</span>
			<span
				className={cn(
					"truncate text-foreground/90",
					row.mono !== false && "mono",
				)}
			>
				{display}
			</span>
			<span className="flex items-center gap-1">
				{row.copy ? (
					<button
						type="button"
						onClick={async () => {
							if (await copyToClipboard(row.value))
								sileo.success({ title: "Copied" });
						}}
						className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
						aria-label="Copy"
					>
						<Copy01 className="h-3.5 w-3.5" />
					</button>
				) : null}
				{row.href ? (
					<a
						href={row.href}
						target="_blank"
						rel="noopener noreferrer"
						className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
						aria-label="Open in explorer"
					>
						<LinkExternal01 className="h-3.5 w-3.5" />
					</a>
				) : null}
			</span>
		</div>
	);
}

function rowsFor(n: Network, side: "Source" | "Destination"): Row[] {
	const section = `${side} · ${n.name}`;
	const explorer = n.explorerUrl;
	const isEvm = n.family === ChainFamily.EVM;
	const fmt = (a: string) => (isEvm ? checksumEvm(a) : a);
	const link = (a: string) =>
		isEvm
			? `${explorer}/address/${checksumEvm(a)}`
			: `${explorer}/contract/${a}`;
	const stellarAccountLink = (a: string) =>
		isEvm ? undefined : `${explorer}/account/${a}`;
	const stellarAssetLink = (code: string, issuer: string) =>
		`${explorer}/asset/${code}-${issuer}`;
	const rows: Row[] = [
		{
			label: "CCTP domain",
			glossary: "cctpDomain",
			value: String(n.cctpDomain),
			section,
		},
	];
	if (isEvm) {
		rows.push({
			label: "Chain id",
			glossary: "evmChainId",
			value: n.evmChainId ? String(n.evmChainId) : "",
			section,
		});
	}
	rows.push({
		label: "USDC token",
		glossary: "usdcToken",
		value: fmt(n.token().address),
		copy: true,
		href: link(n.token().address),
		section,
	});
	const { issuer, assetCode } = n.token();
	if (!isEvm && issuer && assetCode) {
		rows.push(
			{
				label: "USDC asset code",
				glossary: "usdcAssetCode",
				value: assetCode,
				href: stellarAssetLink(assetCode, issuer),
				section,
			},
			{
				label: "USDC issuer",
				glossary: "usdcIssuer",
				value: issuer,
				copy: true,
				href: stellarAccountLink(issuer),
				section,
			},
		);
	}
	rows.push(
		{
			label: "TokenMessenger",
			glossary: "tokenMessenger",
			value: fmt(n.tokenMessenger),
			copy: true,
			href: link(n.tokenMessenger),
			section,
		},
		{
			label: "MessageTransmitter",
			glossary: "messageTransmitter",
			value: fmt(n.messageTransmitter),
			copy: true,
			href: link(n.messageTransmitter),
			section,
		},
	);
	if (n.cctpForwarder) {
		rows.push({
			label: "CctpForwarder",
			glossary: "cctpForwarder",
			value: n.cctpForwarder,
			copy: true,
			href: link(n.cctpForwarder),
			section,
		});
	}
	rows.push({
		label: "RPC",
		glossary: "rpc",
		value: n.rpcUrl,
		copy: true,
		section,
	});
	if (n.stellarPassphrase) {
		rows.push({
			label: "Passphrase",
			glossary: "passphrase",
			value: n.stellarPassphrase,
			section,
		});
	}
	return rows;
}

function groupBy<T>(items: T[], key: (t: T) => string): Record<string, T[]> {
	return items.reduce<Record<string, T[]>>((groups, item) => {
		const groupKey = key(item);
		if (!groups[groupKey]) groups[groupKey] = [];
		groups[groupKey].push(item);
		return groups;
	}, {});
}
