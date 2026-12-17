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
import { Environment } from "@zethub/bridge";

interface EnvironmentContextValue {
	environment: Environment;
	setEnvironment: (env: Environment) => void;
	toggle: () => void;
}

const EnvironmentContext = createContext<EnvironmentContextValue | null>(null);

const STORAGE_KEY = "cctp-bridge:environment";

export function EnvironmentProvider({
	children,
	defaultEnvironment = Environment.TESTNET,
}: {
	children: ReactNode;
	defaultEnvironment?: Environment;
}) {
	const [environment, setEnv] = useState<Environment>(defaultEnvironment);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const stored = window.localStorage.getItem(
			STORAGE_KEY,
		) as Environment | null;
		if (stored === Environment.MAINNET || stored === Environment.TESTNET) {
			setEnv(stored);
		}
	}, []);

	const setEnvironment = useCallback((next: Environment) => {
		setEnv(next);
		if (typeof window !== "undefined") {
			window.localStorage.setItem(STORAGE_KEY, next);
		}
	}, []);

	const toggle = useCallback(() => {
		setEnvironment(
			environment === Environment.MAINNET
				? Environment.TESTNET
				: Environment.MAINNET,
		);
	}, [environment, setEnvironment]);

	const value = useMemo(
		() => ({ environment, setEnvironment, toggle }),
		[environment, setEnvironment, toggle],
	);

	return (
		<EnvironmentContext.Provider value={value}>
			{children}
		</EnvironmentContext.Provider>
	);
}

export function useEnvironment(): EnvironmentContextValue {
	const ctx = useContext(EnvironmentContext);
	if (!ctx)
		throw new Error("useEnvironment must be used inside EnvironmentProvider");
	return ctx;
}
