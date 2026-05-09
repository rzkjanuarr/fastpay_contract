# Description

FastPay is a lightweight Solana smart contract (built with Anchor) that records tip transactions on-chain. Each tip is stored as a `TipRecord` account that includes sender, receiver, amount, message, timestamp and bump. The contract enforces basic validation (message length and positive amount).

# Pre-req

- Install Rust toolchain and `anchor-cli`.
- Install Node.js and Yarn.
- Install Solana CLI and configure a wallet (funded on Devnet for E2E).

# How to clone

- Clone the repository and change into the project directory.
- Install JavaScript dependencies with `yarn install`.
- Install Rust toolchain if not present: run rustup toolchain install stable.
- Install Anchor CLI following Anchor docs (for example, install via cargo).
- Configure Solana CLI to use Devnet: set the RPC URL to https://api.devnet.solana.com.
- (Optional) Create a local keypair file for scripting if needed; store it at the path used by `Anchor.toml` or set `ANCHOR_WALLET`.
- (Optional) Fund the wallet on Devnet using `solana airdrop`.
- Build the program to generate IDL and types by running `anchor build`.
- (Optional) Deploy the program to Devnet with `anchor deploy`.
- Run the test suite (unit + E2E) with `anchor test`.
- After building, copy the IDL and generated TS types into the frontend folder, e.g. copy `target/idl/fastpay.json` and `target/types/fastpay.ts` into your frontend project.

# How to install this project

- Install JS dependencies with Yarn in project root.
- Build the Anchor program to generate IDL and types.

# Frontend tasks (todo-point)

- Mandatory types to document for frontend:
  - `sender`: PublicKey (store as Base58 string or `PublicKey` object).
  - `receiver`: PublicKey (same as sender).
  - `TipRecord` fields:
    - `sender`: PublicKey
    - `receiver`: PublicKey
    - `amount`: u64 — represent in client as `anchor.BN`, `bigint`, or string (values are in lamports).
    - `message`: string
    - `timestamp`: i64 — seconds since epoch; use `anchor.BN` or number.
    - `bump`: u8 — small integer bump value.

- PDA derivation (critical): seeds = [`tip`, senderPubkey, receiverPubkey, timestamp (8‑byte little endian)]. Frontend must derive the PDA with the exact same seeds and byte order before calling the instruction.

- Amount handling: always operate in lamports on-chain; convert to SOL for UI using `LAMPORTS_PER_SOL`.

- Errors to handle in UI: `MessageTooLong` and `InvalidAmount` — map to clear user-facing messages.

- Files to include in frontend package:
  - `target/idl/fastpay.json` (program IDL)
  - `target/types/fastpay.ts` (generated TS types)

- Next.js integration steps (high-level):
  1. Copy the IDL and generated types into the Next.js project (suggested paths: `app/src/idl` and `app/src/types`).
  2. Install `@coral-xyz/anchor` and `@solana/web3.js` in the Next.js app.
  3. Initialize an Anchor provider using the browser wallet (e.g., Phantom via a wallet adapter) and create a `Program` instance using the copied IDL and deployed programId.
  4. Derive the `tipRecord` PDA in the client using the same seeds and timestamp encoding.
  5. Call `recordTip(...)` through `program.methods` with the correct accounts and wait for confirmation.
  6. Display the explorer link for the transaction once confirmed.

- Required keys / environment hints for frontend:
  - `PROGRAM_ID`: deployed program address (use the on-chain program id).
  - `CLUSTER`: cluster value (e.g., `devnet`).
  - Wallet: provided by the user via browser wallet extension; do not store private keys in frontend.

If you want, I can add a short ready-to-paste frontend README section or copy the IDL/types into an example Next.js folder next.
