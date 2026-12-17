"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";

interface DevModeContextValue {
	enabled: boolean;
	toggle: () => void;
	set: (next: boolean) => void;
}

const DevModeContext = createContext<DevModeContextValue | null>(null);
const STORAGE_KEY = "cctp-bridge:dev-mode";

export function DevModeProvider({ children }: { children: ReactNode }) {
	const [enabled, setEnabled] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const stored = window.localStorage.getItem(STORAGE_KEY);
		if (stored === "1") setEnabled(true);
	}, []);

	const set = useCallback((next: boolean) => {
		setEnabled(next);
		if (typeof window !== "undefined") {
			window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
		}
	}, []);

	const toggle = useCallback(() => set(!enabled), [enabled, set]);

	const value = useMemo(
		() => ({ enabled, toggle, set }),
		[enabled, toggle, set],
	);
	return (
		<DevModeContext.Provider value={value}>{children}</DevModeContext.Provider>
	);
}

export function useDevMode(): DevModeContextValue {
	const ctx = useContext(DevModeContext);
	if (!ctx) throw new Error("useDevMode must be inside DevModeProvider");
	return ctx;
}
