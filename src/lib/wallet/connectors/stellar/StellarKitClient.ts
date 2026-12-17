import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit";
import { Networks } from "@creit.tech/stellar-wallets-kit/types";
import {
	FreighterModule,
	FREIGHTER_ID,
} from "@creit.tech/stellar-wallets-kit/modules/freighter";
import { LobstrModule } from "@creit.tech/stellar-wallets-kit/modules/lobstr";
import { AlbedoModule } from "@creit.tech/stellar-wallets-kit/modules/albedo";
import { xBullModule } from "@creit.tech/stellar-wallets-kit/modules/xbull";
import { Environment } from "@zethub/bridge";

let initialized = false;

export class StellarKitClient {
	constructor(environment: Environment) {
		const network =
			environment === Environment.MAINNET ? Networks.PUBLIC : Networks.TESTNET;
		if (initialized) {
			StellarWalletsKit.setNetwork(network);
			return;
		}
		StellarWalletsKit.init({
			modules: [
				new FreighterModule(),
				new LobstrModule(),
				new AlbedoModule(),
				new xBullModule(),
			],
			network,
			selectedWalletId: FREIGHTER_ID,
		});
		initialized = true;
	}
}
