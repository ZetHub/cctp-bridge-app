import { type BridgeRequest } from "@/lib/models/types";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";

export interface GasEstimate {
	sourceUnits: bigint;
	sourceGasPrice?: bigint;
	sourceCostNative: bigint;
	sourceCurrency: string;
	destinationUnits?: bigint;
	destinationGasPrice?: bigint;
	destinationCostNative?: bigint;
	destinationCurrency?: string;
}

const NATIVE_BY_CHAIN_ID: Record<number, string> = {
	1: "ETH",
	10: "ETH",
	137: "POL",
	8453: "ETH",
	42161: "ETH",
	43114: "AVAX",
	130: "ETH",
	59144: "ETH",
	81224: "ETH",
	146: "S",
	480: "ETH",
	1329: "SEI",
	999: "HYPE",
	11155111: "ETH",
	11155420: "ETH",
	80002: "POL",
	84532: "ETH",
	421614: "ETH",
	43113: "AVAX",
};

const DEFAULT_EVM_GAS_UNITS = 250_000n;
const DEFAULT_EVM_GAS_PRICE_WEI = 5_000_000_000n;
const DEFAULT_STELLAR_UNITS = 1_000_000n;

export class GasService {
	nativeCurrency(network: Network): string {
		if (network.family === ChainFamily.STELLAR) {
			return "XLM";
		}
		if (network.evmChainId && NATIVE_BY_CHAIN_ID[network.evmChainId]) {
			return NATIVE_BY_CHAIN_ID[network.evmChainId];
		}
		return "ETH";
	}

	async estimate(request: BridgeRequest): Promise<GasEstimate> {
		const source = request.source;
		const destination = request.destination;
		if (source.family === ChainFamily.EVM) {
			return {
				sourceUnits: DEFAULT_EVM_GAS_UNITS,
				sourceGasPrice: DEFAULT_EVM_GAS_PRICE_WEI,
				sourceCostNative: DEFAULT_EVM_GAS_UNITS * DEFAULT_EVM_GAS_PRICE_WEI,
				sourceCurrency: this.nativeCurrency(source),
				destinationUnits: DEFAULT_EVM_GAS_UNITS,
				destinationCurrency: this.nativeCurrency(destination),
			};
		}
		return {
			sourceUnits: DEFAULT_STELLAR_UNITS,
			sourceCostNative: DEFAULT_STELLAR_UNITS,
			sourceCurrency: this.nativeCurrency(source),
			destinationUnits: DEFAULT_EVM_GAS_UNITS,
			destinationCurrency: this.nativeCurrency(destination),
		};
	}
}
