import { ALBEDO_ID } from "@creit.tech/stellar-wallets-kit/modules/albedo";
import { StellarConnectorBase } from "./StellarConnectorBase";

export class AlbedoConnector extends StellarConnectorBase {
	readonly id = "albedo";
	readonly name = "Albedo";
	readonly walletId = ALBEDO_ID;
	readonly iconKey = "albedo";
}
