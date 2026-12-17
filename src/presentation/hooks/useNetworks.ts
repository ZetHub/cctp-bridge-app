"use client";

import { useMemo } from "react";
import type { Network } from "@zethub/bridge";
import { useEnvironment } from "../providers/EnvironmentProvider";
import { useApp } from "@/context/AppContext";

export function useNetworks(): readonly Network[] {
	const { environment } = useEnvironment();
	const { networks } = useApp();
	return useMemo(() => networks.list(environment), [networks, environment]);
}

export function useNetwork(id: string | undefined): Network | undefined {
	const { environment } = useEnvironment();
	const { networks } = useApp();
	return useMemo(
		() => (id ? networks.byId(environment, id) : undefined),
		[networks, environment, id],
	);
}
