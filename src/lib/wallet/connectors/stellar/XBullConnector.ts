import { XBULL_ID } from "@creit.tech/stellar-wallets-kit/modules/xbull";
import { StellarConnectorBase } from "./StellarConnectorBase";

export class XBullConnector extends StellarConnectorBase {
	readonly id = "xbull";
	readonly name = "xBull";
	readonly walletId = XBULL_ID;
	readonly iconKey = "xbull";
}
