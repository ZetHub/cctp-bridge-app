import { z } from "zod";
import { ErrorCode } from "@/errors";

export const amountTextSchema = z
	.string()
	.trim()
	.min(1, { message: ErrorCode.AMOUNT_REQUIRED })
	.regex(/^\d*(\.\d*)?$/, { message: ErrorCode.AMOUNT_INVALID })
	.refine((v) => v !== "" && v !== "." && Number(v) > 0, {
		message: ErrorCode.AMOUNT_TOO_SMALL,
	});

export type AmountText = z.infer<typeof amountTextSchema>;
