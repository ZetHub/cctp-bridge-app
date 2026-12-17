import { z } from "zod";
import { Amount } from "@/lib/models/value-objects/Amount";
import { ChainFamily } from "@zethub/bridge";
import type { Network } from "@zethub/bridge";
import { ErrorCode } from "@/errors";
import { recipientSchemaFor } from "./address.schema";
import { amountTextSchema } from "./amount.schema";
import { memoSchema } from "./memo.schema";

export interface BridgeFormContext {
	source: Network | undefined;
	destination: Network | undefined;
	balance: Amount | undefined;
}

export function makeBridgeFormSchema({
	source,
	destination,
	balance,
}: BridgeFormContext) {
	const recipientSchema = destination
		? recipientSchemaFor(destination.family)
		: z.string();

	return z
		.object({
			amountText: amountTextSchema,
			recipient: recipientSchema,
			memo: memoSchema.optional(),
		})
		.superRefine((data, ctx) => {
			if (!source) {
				ctx.addIssue({
					code: "custom",
					message: ErrorCode.MISSING_SOURCE,
					path: [],
				});
				return;
			}
			if (!destination) {
				ctx.addIssue({
					code: "custom",
					message: ErrorCode.MISSING_DESTINATION,
					path: [],
				});
				return;
			}
			if (source.id === destination.id) {
				ctx.addIssue({
					code: "custom",
					message: ErrorCode.SAME_SOURCE_DESTINATION,
					path: [],
				});
			}
			try {
				const parsed = Amount.fromHuman(data.amountText, source.token().decimals);
				if (balance && !balance.gte(parsed)) {
					ctx.addIssue({
						code: "custom",
						message: ErrorCode.AMOUNT_EXCEEDS_BALANCE,
						path: ["amountText"],
					});
				}
			} catch {
				ctx.addIssue({
					code: "custom",
					message: ErrorCode.AMOUNT_INVALID,
					path: ["amountText"],
				});
			}
			if (
				destination.family === ChainFamily.STELLAR &&
				!destination.cctpForwarder
			) {
				ctx.addIssue({
					code: "custom",
					message: ErrorCode.MISSING_FORWARDER,
					path: [],
				});
			}
		});
}

export type BridgeFormValues = z.infer<ReturnType<typeof makeBridgeFormSchema>>;
