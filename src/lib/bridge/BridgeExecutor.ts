import { rpc, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import {
	type ZetHubBridge,
	type Network,
	type NetworkId,
	type TokenWithChainDetails,
	type RawTransaction,
	isRawEvm,
	isRawSoroban,
} from "@zethub/bridge";
import {
	sendTransaction,
	waitForTransactionReceipt,
	switchChain,
	getChainId,
} from "wagmi/actions";
import type { Config } from "wagmi";
import { BridgeStatus } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import type { BridgeRequest } from "@/lib/models/entities/BridgeRequest";
import type { BridgeTransactionState } from "@/lib/models/entities/BridgeTransaction";
import type { WalletService } from "@/lib/wallet/WalletService";
import { usdcToken } from "@/lib/tokens";
import { StageRecorder } from "./stageRecorder";
import { BridgeError } from "@/errors";

export type StatusListener = (state: BridgeTransactionState) => void;

const StageLabel = {
	CHECKING_ALLOWANCE: "Checking allowance",
	AWAITING_APPROVAL: "Awaiting wallet approval",
	AWAITING_SIGNATURE: "Awaiting wallet signature",
	SWITCHING_CHAIN: "Switching wallet chain",
	WAITING_CONFIRMATION: "Waiting for confirmation",
	SUBMITTING_SOROBAN: "Submitting to Soroban",
	WAITING_LEDGER: "Waiting for ledger inclusion",
	POLLING_IRIS: "Polling Iris for attestation",
} as const;

const SubmitError = {
	NO_STELLAR_SIGNER: "No Stellar signer connected",
	UNKNOWN_FAMILY: "Unknown raw tx family",
	FEE_BUMP_UNSUPPORTED: "Fee-bump transactions are not supported",
	SOROBAN_REJECTED: "Soroban RPC rejected the transaction",
	SOROBAN_FAILED: "Transaction failed on-chain",
	SOROBAN_TIMEOUT: "Timed out waiting for ledger inclusion",
	MISSING_BURN_HASH: "Cannot resume without a burn transaction hash",
} as const;

const SOROBAN_POLL_INTERVAL_MS = 2_000;
const SOROBAN_INCLUSION_TIMEOUT_MS = 120_000;

export interface ResumeParams {
	sourceNetworkId: string;
	destinationNetworkId: string;
	recipient: string;
	burnTxHash?: string;
	state?: BridgeTransactionState;
}

interface SettleParams {
	state: BridgeTransactionState;
	stage: StageRecorder;
	emit: () => void;
	sourceNetworkId: string;
	destinationToken: TokenWithChainDetails;
	recipient: string;
	burnTxHash: string;
}

export class BridgeExecutor {
	constructor(
		private readonly sdk: ZetHubBridge,
		private readonly wallets: WalletService,
		private readonly wagmiConfig: Config,
	) {}

	async execute(
		request: BridgeRequest,
		onStatus: StatusListener,
	): Promise<BridgeTransactionState> {
		const {
			source,
			destination,
			amount,
			recipient,
			sender,
			minFinalityThreshold,
			memo,
		} = request;
		const state: BridgeTransactionState = {
			status: BridgeStatus.CHECKING_ALLOWANCE,
			startedAt: Date.now(),
			events: [],
			stages: [],
		};
		const emit = () => onStatus({ ...state });
		const stage = new StageRecorder(state, emit);

		const [sourceToken, destinationToken] = await Promise.all([
			usdcToken(this.sdk, source.id),
			usdcToken(this.sdk, destination.id),
		]);

		return this.guard(state, emit, async () => {
			stage.start(BridgeStatus.APPROVING, StageLabel.CHECKING_ALLOWANCE);
			const hasAllowance = await this.sdk.bridge.checkAllowance({
				token: sourceToken,
				owner: sender,
				amount: amount.toHuman(),
			});
			if (!hasAllowance) {
				stage.start(BridgeStatus.APPROVING, StageLabel.AWAITING_APPROVAL);
				const approveTx = await this.sdk.bridge.rawTxBuilder.approve({
					token: sourceToken,
					owner: sender,
					amount: amount.toHuman(),
				});
				await this.submit(
					approveTx,
					sourceToken.network,
					stage,
					BridgeStatus.APPROVING,
				);
			}
			stage.finish();

			state.status = BridgeStatus.BURNING;
			stage.start(BridgeStatus.BURNING, StageLabel.AWAITING_SIGNATURE);
			const burnTx = await this.sdk.bridge.rawTxBuilder.send({
				sourceToken,
				destinationToken,
				amount: amount.toHuman(),
				fromAccountAddress: sender,
				toAccountAddress: recipient,
				minFinalityThreshold,
				memo,
			});
			const burnTxHash = await this.submit(
				burnTx,
				sourceToken.network,
				stage,
				BridgeStatus.BURNING,
			);
			state.burnTxHash = burnTxHash;
			stage.finish();

			return this.settle({
				state,
				stage,
				emit,
				sourceNetworkId: source.id,
				destinationToken,
				recipient,
				burnTxHash,
			});
		});
	}

	async resume(
		params: ResumeParams,
		onStatus: StatusListener,
	): Promise<BridgeTransactionState> {
		const burnTxHash = params.burnTxHash ?? params.state?.burnTxHash;
		if (!burnTxHash) {
			throw new BridgeError("UNKNOWN", SubmitError.MISSING_BURN_HASH);
		}

		const previous = params.state;
		const state: BridgeTransactionState = {
			...previous,
			status: BridgeStatus.WAITING_ATTESTATION,
			burnTxHash,
			error: undefined,
			failedAtStatus: undefined,
			startedAt: previous?.startedAt ?? Date.now(),
			events: previous?.events ?? [],
			stages: previous?.stages ?? [],
		};
		const emit = () => onStatus({ ...state });
		const stage = new StageRecorder(state, emit);

		const destinationToken = await usdcToken(
			this.sdk,
			params.destinationNetworkId,
		);

		return this.guard(state, emit, () =>
			this.settle({
				state,
				stage,
				emit,
				sourceNetworkId: params.sourceNetworkId,
				destinationToken,
				recipient: params.recipient,
				burnTxHash,
			}),
		);
	}

	private async settle(params: SettleParams): Promise<BridgeTransactionState> {
		const {
			state,
			stage,
			emit,
			sourceNetworkId,
			destinationToken,
			recipient,
			burnTxHash,
		} = params;

		state.status = BridgeStatus.WAITING_ATTESTATION;
		stage.start(BridgeStatus.WAITING_ATTESTATION, StageLabel.POLLING_IRIS);
		const att = await this.sdk.attestation.waitFor(
			sourceNetworkId as NetworkId,
			burnTxHash,
			{
				onPoll: (update) => {
					state.attestationPolls = update.attempt;
					state.attestationDelayReason = update.delayReason;
					emit();
				},
			},
		);
		state.messageHex = att.message.replace(/^0x/, "");
		state.attestationHex = att.attestation.replace(/^0x/, "");
		stage.finish();

		state.status = BridgeStatus.MINTING;
		stage.start(BridgeStatus.MINTING, StageLabel.AWAITING_SIGNATURE);
		const receiveTx = await this.sdk.bridge.rawTxBuilder.receive({
			destinationToken,
			toAccountAddress: recipient,
			message: att.message,
			attestation: att.attestation,
		});
		const mintTxHash = await this.submit(
			receiveTx,
			destinationToken.network,
			stage,
			BridgeStatus.MINTING,
		);
		state.mintTxHash = mintTxHash;
		stage.finish();

		state.status = BridgeStatus.COMPLETED;
		state.completedAt = Date.now();
		emit();
		return state;
	}

	private async guard(
		state: BridgeTransactionState,
		emit: () => void,
		run: () => Promise<BridgeTransactionState>,
	): Promise<BridgeTransactionState> {
		try {
			return await run();
		} catch (error) {
			state.failedAtStatus = state.status;
			state.status = BridgeStatus.FAILED;
			state.error = error instanceof Error ? error.message : String(error);
			emit();
			throw error;
		}
	}

	private async submit(
		tx: RawTransaction,
		network: Network,
		stage: StageRecorder,
		phase: BridgeStatus,
	): Promise<string> {
		if (isRawEvm(tx)) {
			if (getChainId(this.wagmiConfig) !== tx.chainId) {
				stage.start(phase, StageLabel.SWITCHING_CHAIN);
				await switchChain(this.wagmiConfig, { chainId: tx.chainId });
			}
			const hash = await sendTransaction(this.wagmiConfig, {
				to: tx.to,
				data: tx.data,
				value: tx.value ?? 0n,
				chainId: tx.chainId,
			});
			stage.start(phase, StageLabel.WAITING_CONFIRMATION);
			await waitForTransactionReceipt(this.wagmiConfig, {
				hash,
				chainId: tx.chainId,
			});
			return hash;
		}
		if (isRawSoroban(tx)) {
			const connector = this.wallets.activeConnector(ChainFamily.STELLAR);
			if (!connector?.signTransaction) {
				throw new BridgeError(
					"WALLET_NOT_CONNECTED",
					SubmitError.NO_STELLAR_SIGNER,
				);
			}
			const signedXdr = await connector.signTransaction(
				tx.xdr,
				tx.networkPassphrase,
			);
			stage.start(phase, StageLabel.SUBMITTING_SOROBAN);
			return this.submitStellar(
				signedXdr,
				tx.networkPassphrase,
				network,
				stage,
				phase,
			);
		}
		throw new BridgeError("UNKNOWN", SubmitError.UNKNOWN_FAMILY);
	}

	private async submitStellar(
		signedXdr: string,
		passphrase: string,
		network: Network,
		stage: StageRecorder,
		phase: BridgeStatus,
	): Promise<string> {
		const signed = TransactionBuilder.fromXDR(signedXdr, passphrase);
		if (!(signed instanceof Transaction)) {
			throw new BridgeError("UNKNOWN", SubmitError.FEE_BUMP_UNSUPPORTED);
		}

		let lastError: unknown;
		for (const url of network.rpcUrls) {
			try {
				const server = new rpc.Server(url, {
					allowHttp: url.startsWith("http://"),
				});
				const sent = await server.sendTransaction(signed);
				if (sent.status === "ERROR") {
					const detail = JSON.stringify(sent.errorResult ?? sent);
					throw new BridgeError(
						"TX_REVERTED",
						`${SubmitError.SOROBAN_REJECTED}: ${detail}`,
					);
				}
				stage.start(phase, StageLabel.WAITING_LEDGER);
				await this.awaitLedger(server, sent.hash);
				return sent.hash;
			} catch (error) {
				if (error instanceof BridgeError) {
					throw error;
				}
				lastError = error;
			}
		}
		throw BridgeError.from(lastError, "RPC_ERROR");
	}

	private async awaitLedger(server: rpc.Server, hash: string): Promise<void> {
		const deadline = Date.now() + SOROBAN_INCLUSION_TIMEOUT_MS;
		while (Date.now() < deadline) {
			const result = await server.getTransaction(hash);
			if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
				return;
			}
			if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
				throw new BridgeError(
					"MINT_FAILED",
					`${SubmitError.SOROBAN_FAILED}: ${hash}`,
				);
			}
			await new Promise((resolve) =>
				setTimeout(resolve, SOROBAN_POLL_INTERVAL_MS),
			);
		}
		throw new BridgeError(
			"RPC_TIMEOUT",
			`${SubmitError.SOROBAN_TIMEOUT}: ${hash}`,
		);
	}
}
