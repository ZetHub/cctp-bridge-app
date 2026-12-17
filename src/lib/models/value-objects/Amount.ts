export class Amount {
	readonly raw: bigint;
	readonly decimals: number;

	private constructor(raw: bigint, decimals: number) {
		this.raw = raw;
		this.decimals = decimals;
	}

	static fromRaw(raw: bigint, decimals: number): Amount {
		return new Amount(raw, decimals);
	}

	static fromHuman(value: string | number, decimals: number): Amount {
		const text = typeof value === "number" ? value.toString() : value.trim();
		if (!text || text === ".") return new Amount(0n, decimals);
		if (!/^\d*(\.\d*)?$/.test(text)) {
			throw new Error(`Invalid numeric input: ${text}`);
		}
		const [intPart, fracPartRaw = ""] = text.split(".");
		const fracPart = (fracPartRaw + "0".repeat(decimals)).slice(0, decimals);
		const combined = `${intPart || "0"}${fracPart}`.replace(/^0+/, "") || "0";
		return new Amount(BigInt(combined), decimals);
	}

	scaleTo(newDecimals: number): Amount {
		if (newDecimals === this.decimals) return this;
		if (newDecimals > this.decimals) {
			const factor = 10n ** BigInt(newDecimals - this.decimals);
			return new Amount(this.raw * factor, newDecimals);
		}
		const factor = 10n ** BigInt(this.decimals - newDecimals);
		return new Amount(this.raw / factor, newDecimals);
	}

	toHuman(displayDecimals?: number): string {
		const negative = this.raw < 0n;
		const absRaw = negative ? -this.raw : this.raw;
		const base = absRaw.toString().padStart(this.decimals + 1, "0");
		const intPart = base.slice(0, base.length - this.decimals);
		const fracPart = base.slice(base.length - this.decimals);
		const trimmed =
			displayDecimals != null
				? fracPart.slice(0, displayDecimals)
				: fracPart.replace(/0+$/, "");
		const sign = negative ? "-" : "";
		return trimmed ? `${sign}${intPart}.${trimmed}` : `${sign}${intPart}`;
	}

	isZero(): boolean {
		return this.raw === 0n;
	}

	gte(other: Amount): boolean {
		if (this.decimals !== other.decimals) {
			return this.scaleTo(other.decimals).raw >= other.raw;
		}
		return this.raw >= other.raw;
	}
}
