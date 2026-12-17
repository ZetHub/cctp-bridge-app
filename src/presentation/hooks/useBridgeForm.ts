"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Amount, BridgeRequest } from "@/lib/models/types";
import { ChainFamily, FinalityThreshold } from "@zethub/bridge";
import type { BridgeMemo } from "@/lib/models/entities/BridgeRequest";
import {
	makeBridgeFormSchema,
	recipientSchemaFor,
	memoSchema,
	amountTextSchema,
} from "@/schemas";
import { type ErrorCode, ErrorMessage } from "@/errors";
import { FeeMath } from "@zethub/bridge";
import { effectiveFinality } from "@/lib/cctp/finality";
import { useNetworks } from "./useNetworks";
import { useEvmWallet, useStellarWallet } from "./useWallets";
import { useBalance } from "./useBalance";
import { useQuote } from "./useQuote";

interface FormState {
	sourceId: string | undefined;
	destinationId: string | undefined;
	amountText: string;
	recipientText: string;
	recipientTouched: boolean;
	finality: FinalityThreshold;
	memoText: string;
	memoType: BridgeMemo["type"];
}

interface FieldStatus {
	valid: boolean;
	code?: ErrorCode;
	message?: string;
}

function ok(): FieldStatus {
	return { valid: true };
}

function bad(code: ErrorCode): FieldStatus {
	return { valid: false, code, message: ErrorMessage[code] };
}

function parseField<T>(
	schema: {
		safeParse: (v: T) => {
			success: boolean;
			error?: { issues: { message: string }[] };
		};
	},
	value: T,
): FieldStatus {
	const res = schema.safeParse(value);
	if (res.success) return ok();
	const first = res.error?.issues?.[0]?.message as ErrorCode | undefined;
	return first ? bad(first) : bad("UNKNOWN");
}

export function useBridgeForm() {
	const networks = useNetworks();
	const evm = useEvmWallet();
	const stellar = useStellarWallet();

	const defaults = useMemo(() => {
		const evmDefault =
			networks.find((n) => n.family === ChainFamily.EVM) ?? networks[0];
		const stellarDefault =
			networks.find((n) => n.family === ChainFamily.STELLAR) ?? networks[1];
		return { evmDefault, stellarDefault };
	}, [networks]);

	const [form, setForm] = useState<FormState>({
		sourceId: defaults.evmDefault?.id,
		destinationId: defaults.stellarDefault?.id,
		amountText: "",
		recipientText: "",
		recipientTouched: false,
		finality: FinalityThreshold.FAST,
		memoText: "",
		memoType: "text",
	});

	useEffect(() => {
		setForm((f) => {
			const stillHasSource = networks.some((n) => n.id === f.sourceId);
			const stillHasDest = networks.some((n) => n.id === f.destinationId);
			if (stillHasSource && stillHasDest) return f;
			return {
				...f,
				sourceId: stillHasSource ? f.sourceId : defaults.evmDefault?.id,
				destinationId: stillHasDest
					? f.destinationId
					: defaults.stellarDefault?.id,
			};
		});
	}, [networks, defaults]);

	const source = networks.find((n) => n.id === form.sourceId);
	const destination = networks.find((n) => n.id === form.destinationId);

	const sender = useMemo<string | undefined>(() => {
		if (!source) return undefined;
		return source.family === ChainFamily.EVM ? evm.address : stellar.address;
	}, [source, evm.address, stellar.address]);

	const senderWalletReady = useMemo(() => {
		if (!source) return false;
		return source.family === ChainFamily.EVM
			? evm.isConnected
			: stellar.isConnected;
	}, [source, evm.isConnected, stellar.isConnected]);

	const destinationWalletReady = useMemo(() => {
		if (!destination) return false;
		return destination.family === ChainFamily.EVM
			? evm.isConnected
			: stellar.isConnected;
	}, [destination, evm.isConnected, stellar.isConnected]);

	const missingDestinationWalletFamily: ChainFamily | undefined =
		useMemo(() => {
			if (!destination || destinationWalletReady) return undefined;
			return destination.family;
		}, [destination, destinationWalletReady]);

	const destinationDefaultAddress = useMemo<string | undefined>(() => {
		if (!destination) return undefined;
		return destination.family === ChainFamily.EVM
			? evm.address
			: stellar.address;
	}, [destination, evm.address, stellar.address]);

	const recipient =
		form.recipientTouched && form.recipientText
			? form.recipientText
			: (destinationDefaultAddress ?? "");

	const balance = useBalance(source, sender);
	const finality = effectiveFinality(source, form.finality);
	const quote = useQuote(source, destination, finality);

	const parsedAmount = useMemo(() => {
		if (!source || !form.amountText) return undefined;
		try {
			return Amount.fromHuman(form.amountText, source.token().decimals);
		} catch {
			return undefined;
		}
	}, [form.amountText, source]);

	const amountStatus: FieldStatus = useMemo(() => {
		if (!form.amountText) return bad("AMOUNT_REQUIRED");
		const base = parseField(amountTextSchema, form.amountText);
		if (!base.valid) return base;
		if (balance.data && parsedAmount && !balance.data.gte(parsedAmount)) {
			return bad("AMOUNT_EXCEEDS_BALANCE");
		}
		return ok();
	}, [form.amountText, balance.data, parsedAmount]);

	const recipientStatus: FieldStatus = useMemo(() => {
		if (!destination) return bad("MISSING_DESTINATION");
		if (!recipient) return bad("RECIPIENT_REQUIRED");
		return parseField(recipientSchemaFor(destination.family), recipient);
	}, [destination, recipient]);

	const memoSupported = source?.family === ChainFamily.STELLAR;
	const memoStatus: FieldStatus = useMemo(() => {
		if (!memoSupported || !form.memoText) return ok();
		return parseField(memoSchema, {
			type: form.memoType,
			value: form.memoText,
		});
	}, [memoSupported, form.memoText, form.memoType]);

	const formStatus: FieldStatus = useMemo(() => {
		if (!source || !destination) {
			return bad(!source ? "MISSING_SOURCE" : "MISSING_DESTINATION");
		}
		const schema = makeBridgeFormSchema({
			source,
			destination,
			balance: balance.data,
		});
		const candidate = {
			amountText: form.amountText,
			recipient,
			memo:
				memoSupported && form.memoText
					? { type: form.memoType, value: form.memoText }
					: undefined,
		};
		const res = schema.safeParse(candidate);
		if (res.success) return ok();
		const first = res.error?.issues?.[0]?.message as ErrorCode | undefined;
		return first ? bad(first) : bad("UNKNOWN");
	}, [
		source,
		destination,
		balance.data,
		form.amountText,
		form.memoText,
		form.memoType,
		memoSupported,
		recipient,
	]);

	const sameChain = source && destination && source.id === destination.id;

	const blockingStatus: FieldStatus = useMemo(() => {
		if (!source) return bad("MISSING_SOURCE");
		if (!destination) return bad("MISSING_DESTINATION");
		if (sameChain) return bad("SAME_SOURCE_DESTINATION");
		if (!senderWalletReady) return bad("WALLET_NOT_CONNECTED");
		if (!destinationWalletReady) return bad("WALLET_NOT_CONNECTED");
		if (!amountStatus.valid) return amountStatus;
		if (!recipientStatus.valid) return recipientStatus;
		if (!memoStatus.valid) return memoStatus;
		if (!formStatus.valid) return formStatus;
		return ok();
	}, [
		source,
		destination,
		sameChain,
		senderWalletReady,
		destinationWalletReady,
		amountStatus,
		recipientStatus,
		memoStatus,
		formStatus,
	]);

	const memo: BridgeMemo | undefined =
		memoSupported && form.memoText && memoStatus.valid
			? { type: form.memoType, value: form.memoText }
			: undefined;

	const request: BridgeRequest | undefined = useMemo(() => {
		if (
			!source ||
			!destination ||
			!sender ||
			!parsedAmount ||
			!recipient ||
			!blockingStatus.valid
		) {
			return undefined;
		}
		const feeBps = quote.data?.feeBps ?? 0;
		const maxFee = FeeMath.maxFeeWithBuffer(parsedAmount.scaleTo(6).raw, feeBps);
		return new BridgeRequest({
			source,
			destination,
			amount: parsedAmount,
			recipient,
			sender,
			maxFee,
			minFinalityThreshold: finality,
			memo,
			feeBps,
		});
	}, [
		source,
		destination,
		sender,
		parsedAmount,
		recipient,
		blockingStatus,
		quote.data,
		finality,
		memo,
	]);

	return {
		networks,
		source,
		destination,
		sender,
		senderWalletReady,
		destinationWalletReady,
		missingDestinationWalletFamily,
		recipient,
		amountText: form.amountText,
		parsedAmount,
		balance,
		quote,
		finality,
		memoSupported,
		memoText: form.memoText,
		memoType: form.memoType,
		memoStatus,
		amountStatus,
		recipientStatus,
		blockingStatus,
		blockingReason: blockingStatus.valid ? undefined : blockingStatus.message,
		request,
		setSource: useCallback((id: string) => {
			setForm((f) => ({
				...f,
				sourceId: id,
				destinationId: id === f.destinationId ? f.sourceId : f.destinationId,
				recipientTouched: false,
			}));
		}, []),
		setDestination: useCallback((id: string) => {
			setForm((f) => ({
				...f,
				destinationId: id,
				sourceId: id === f.sourceId ? f.destinationId : f.sourceId,
				recipientTouched: false,
			}));
		}, []),
		swap: useCallback(() => {
			setForm((f) => ({
				...f,
				sourceId: f.destinationId,
				destinationId: f.sourceId,
				recipientTouched: false,
			}));
		}, []),
		setAmount: useCallback((amountText: string) => {
			setForm((f) => ({ ...f, amountText }));
		}, []),
		setRecipient: useCallback((recipientText: string) => {
			setForm((f) => ({ ...f, recipientText, recipientTouched: true }));
		}, []),
		setFinality: useCallback((finality: FinalityThreshold) => {
			setForm((f) => ({ ...f, finality }));
		}, []),
		setMemoText: useCallback((memoText: string) => {
			setForm((f) => ({ ...f, memoText }));
		}, []),
		setMemoType: useCallback((memoType: BridgeMemo["type"]) => {
			setForm((f) => ({ ...f, memoType }));
		}, []),
		setMax: useCallback(() => {
			if (!balance.data || !source) return;
			setForm((f) => ({ ...f, amountText: balance.data?.toHuman() }));
		}, [balance.data, source]),
	} as const;
}
