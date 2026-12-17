import { z } from "zod";
import { ChainFamily } from "@zethub/bridge";
import { ErrorCode } from "@/errors";

export const evmAddressSchema = z
	.string()
	.trim()
	.regex(/^0x[a-fA-F0-9]{40}$/, { message: ErrorCode.RECIPIENT_INVALID_EVM });

export const stellarAddressSchema = z
	.string()
	.trim()
	.regex(/^[GCM][A-Z2-7]{55}$/, {
		message: ErrorCode.RECIPIENT_INVALID_STELLAR,
	});

export function recipientSchemaFor(family: ChainFamily) {
	return family === ChainFamily.EVM ? evmAddressSchema : stellarAddressSchema;
}

export type EvmAddress = z.infer<typeof evmAddressSchema>;
export type StellarAddress = z.infer<typeof stellarAddressSchema>;
