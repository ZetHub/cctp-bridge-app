import { z } from "zod";
import { MemoType } from "@zethub/bridge";
import { ErrorCode } from "@/errors";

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
		if (data.type === MemoType.TEXT && data.value.length > 28) {
			ctx.addIssue({
				code: "custom",
				message: ErrorCode.MEMO_INVALID_TEXT,
				path: ["value"],
			});
		}
		if (data.type === MemoType.ID && !/^\d+$/.test(data.value)) {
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
