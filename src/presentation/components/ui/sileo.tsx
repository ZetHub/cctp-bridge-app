"use client";

import { Toaster as SileoToaster } from "sileo";

export { sileo } from "sileo";

export function Toaster() {
	return (
		<SileoToaster
			position="top-right"
			theme="dark"
			options={{ duration: 5000 }}
		/>
	);
}
