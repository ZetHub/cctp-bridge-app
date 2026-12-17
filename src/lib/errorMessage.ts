export function stringifyError(e: unknown): string {
	if (!e) return "Unknown error";
	if (e instanceof Error) return e.message;
	if (typeof e === "string") return e;
	if (typeof e === "object") {
		const obj = e as Record<string, unknown>;
		const inner =
			(obj.error as Record<string, unknown> | undefined) ?? undefined;
		const message =
			(inner?.message as string | undefined) ??
			(obj.message as string | undefined) ??
			(obj.reason as string | undefined);
		if (message) return message;
		try {
			return JSON.stringify(obj);
		} catch {
			return "Unknown error";
		}
	}
	return String(e);
}
