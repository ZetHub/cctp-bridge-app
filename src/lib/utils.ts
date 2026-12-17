import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { getAddress, isAddress } from "viem";

export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}

export function checksumEvm(address: string | undefined | null): string {
	if (!address) return "";
	try {
		return isAddress(address) ? getAddress(address) : address;
	} catch {
		return address;
	}
}

export function shortAddress(
	addr: string | undefined,
	head = 6,
	tail = 4,
): string {
	if (!addr) return "";
	const display = addr.startsWith("0x") ? checksumEvm(addr) : addr;
	if (display.length <= head + tail + 2) return display;
	return `${display.slice(0, head)}…${display.slice(-tail)}`;
}

export function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function copyToClipboard(text: string): Promise<boolean> {
	if (typeof navigator === "undefined") return false;
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}
