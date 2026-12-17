# CCTP Bridge

A native USDC bridge built on Circle's Cross-Chain Transfer Protocol V2. Move
USDC between Ethereum, Arbitrum, Base, Avalanche, Optimism, Polygon and
Stellar, on either mainnet or testnet.

```
EVM     -> burn  -> Iris attestation  -> EVM mint     (depositForBurn + receiveMessage)
EVM     -> burn  -> Iris attestation  -> Stellar      (depositForBurnWithHook + CctpForwarder.mint_and_forward)
Stellar -> burn  -> Iris attestation  -> EVM          (Soroban deposit_for_burn + receiveMessage)
```

## Stack

- Next.js 14 (App Router), React 18, TypeScript
- Tailwind + shadcn-style UI primitives
- Untitled UI icons
- wagmi + viem (EVM)
- @stellar/stellar-sdk + @creit.tech/stellar-wallets-kit (Freighter, Lobstr, Albedo, xBull)
- TanStack Query
- sileo for toasts
- zod for input validation

## Architecture

All CCTP logic — networks, contract addresses, encoding, attestation, fees,
balances — lives in the [`@zethub/bridge`](../zethub-bridge) SDK. This app only
signs what the SDK builds and renders the result.

```
src/
  context/            AppContext (composition root), BridgeContext, TransfersContext, WalletContext
  schemas/            zod schemas (address, amount, memo, bridge form)
  errors/             ErrorCode constants + ErrorMessage map + BridgeError class
  lib/
    bridge/           BridgeExecutor (signs + submits the SDK's raw txs), StageRecorder
    wallet/           WalletService + per-wallet connector classes
    transfers/        TransferService + ResumeTransfer
    storage/          TransferRepository, IndexedDB and memory implementations
    gas/              GasService (EVM estimateGas + Stellar simulateTransaction)
    prices/           Coingecko price lookup
    models/           app-side types: BridgeStatus, Amount, Address, BridgeRequest, Transfer
    cctp/             UI-facing CCTP copy: event labels, glossary, fee math
    tokens.ts         USDC lookup on top of the SDK
    rpcOverrides.ts   NEXT_PUBLIC_RPC_* -> SDK rpc config
    wagmiConfig.ts    wagmi chains + connectors
  presentation/
    providers/        EnvironmentProvider, DevModeProvider, WagmiProviders, AppProviders
    hooks/            useBridgeForm, useBridge, useTransfers, useResumeTransfer, useWallets, useBalance, useQuote, useGasEstimate, useNetworks
    components/       ui / atoms / molecules / organisms / templates
```

### Patterns

- Networks come from the SDK's `NetworkService`; the app holds no contract
  addresses of its own.
- Wallets: per-wallet connector classes implementing `WalletConnector`
  (`MetamaskConnector`, `BraveConnector`, `RabbyConnector`, `PhantomConnector`,
  `CoinbaseConnector`, `WalletConnectConnector`, `InjectedConnector`,
  `FreighterConnector`, `LobstrConnector`, `AlbedoConnector`, `XBullConnector`),
  aggregated by `WalletService`.
- Bridging: the SDK returns unsigned `RawEvmTransaction` / `RawSorobanTransaction`;
  `BridgeExecutor` signs and broadcasts them (wagmi for EVM, the connected
  Stellar wallet + Soroban RPC for Stellar). `execute()` and `resume()` share one
  `settle()` step, so a resumed transfer follows the same attestation + mint path.
- Persistence: `TransferRepository` with `IndexedDbTransferRepository` (browser
  default) and `MemoryTransferRepository` (SSR fallback).
- Validation: zod schemas in `src/schemas/`. Validation messages are `ErrorCode`
  constants from `src/errors/codes.ts` resolved via `ErrorMessage`.

### Components are dumb on purpose

All orchestration lives in hooks. Components only render.

## Setup

```bash
pnpm install
cp .env.example .env.local        # optional RPC overrides + WalletConnect id
pnpm dev
```

Open http://localhost:3000.

### Environment

The app starts in testnet. Toggle to mainnet from the header. RPC endpoints
have public defaults with fallbacks; override any of them with
`NEXT_PUBLIC_RPC_*` env vars. WalletConnect is hidden unless
`NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` is set.

### Wallets

| Side    | Wallets                                                      |
|---------|--------------------------------------------------------------|
| EVM     | MetaMask, Brave, Rabby, Phantom, Coinbase, WalletConnect, any injected |
| Stellar | Freighter, Lobstr, Albedo, xBull                             |

### Test funds

- EVM testnets: https://faucet.circle.com
- Stellar testnet: https://laboratory.stellar.org

## Reference

- Stellar CCTP: https://developers.circle.com/cctp/references/stellar
- Stellar contracts: https://developers.circle.com/cctp/references/stellar-contracts
- EVM contracts: https://developers.circle.com/cctp/evm-smart-contracts
- Iris API: https://developers.circle.com/cctp/technical-guide
