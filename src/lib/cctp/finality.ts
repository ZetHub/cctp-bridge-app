import { FinalityThreshold, type Network } from "@zethub/bridge";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const SECONDS_DISPLAY_LIMIT = 90;

export function supportsFast(source: Network | undefined): boolean {
	return source?.attestationTime.supportsFast ?? true;
}

/** Some source chains have no Fast Transfer, so the burn must ask for Standard. */
export function effectiveFinality(
	source: Network | undefined,
	chosen: FinalityThreshold,
): FinalityThreshold {
	return supportsFast(source) ? chosen : FinalityThreshold.STANDARD;
}

export function attestationTimeText(
	source: Network,
	finality: FinalityThreshold,
): string {
	const seconds = source.attestationTime.secondsFor(finality);
	if (seconds < SECONDS_DISPLAY_LIMIT) return `≈ ${seconds} s`;
	if (seconds < 2 * HOUR) return `≈ ${Math.round(seconds / MINUTE)} min`;
	return `≈ ${Math.round(seconds / HOUR)} h`;
}
