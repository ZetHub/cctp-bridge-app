import { z } from "zod";
import { MemoType } from "@zethub/bridge";
import { ErrorCode } from "@/errors";

const MEMO_TEXT_MAX_BYTES = 28;
const MEMO_ID_MAX = 18_446_744_073_709_551_615n;

function isValidMemoId(value: string): boolean {
	return /^\d+$/.test(value) && BigInt(value) <= MEMO_ID_MAX;
}

export const memoTypeSchema = z.enum([
	MemoType.TEXT,
	MemoType.ID,
	MemoType.HASH,
	MemoType.RETURN,
]);

export const memoSchema = z
	.object({
		type: memoTypeSchema,
		value: z.string(),
	})
	.superRefine((data, ctx) => {
		if (data.value === "") return;
		if (
			data.type === MemoType.TEXT &&
			new TextEncoder().encode(data.value).length > MEMO_TEXT_MAX_BYTES
		) {
			ctx.addIssue({
				code: "custom",
				message: ErrorCode.MEMO_INVALID_TEXT,
				path: ["value"],
			});
		}
		if (data.type === MemoType.ID && !isValidMemoId(data.value)) {
			ctx.addIssue({
				code: "custom",
				message: ErrorCode.MEMO_INVALID_ID,
				path: ["value"],
			});
		}
		if (
			(data.type === MemoType.HASH || data.type === MemoType.RETURN) &&
			!/^(0x)?[0-9a-fA-F]{64}$/.test(data.value)
		) {
			ctx.addIssue({
				code: "custom",
				message: ErrorCode.MEMO_INVALID_HASH,
				path: ["value"],
			});
		}
	});

export type Memo = z.infer<typeof memoSchema>;
