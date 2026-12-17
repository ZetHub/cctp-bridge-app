import { FREIGHTER_ID } from "@creit.tech/stellar-wallets-kit/modules/freighter";
import { StellarConnectorBase } from "./StellarConnectorBase";

export class FreighterConnector extends StellarConnectorBase {
	readonly id = "freighter";
	readonly name = "Freighter";
	readonly walletId = FREIGHTER_ID;
	readonly iconKey = "freighter";
}
