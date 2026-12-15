# VeilPay BNB — private payment links on BNB Chain

**BNB Privacy Hackathon · AnomaPay track (“Onchain Privacy Made Easy”, $10,000)**

Share a payment link, not your wallet history. VeilPay turns an
[AnomaPay](https://docs.anoma.net) **Pay Address** into a one-tap private
payment request for **BNB Smart Chain (chainId 56)**.

- Live demo: https://qq85397059.github.io/veilpay-bnb/
- Video pitch: [`pitch.mp4`](./pitch.mp4)

## The problem

Asking to be paid on BSC today means publishing your EVM address. Anyone can
then read your balances, your counterparties and every amount you have ever
received. Freelancers, merchants and DAOs running payroll all leak their
financial graph with every invoice.

## How VeilPay works

1. **Private identity, generated locally.** The app calls the AnomaPay SDK
   (`@anomaorg/anoma-app-sdk`) `createUserKeyring()` in the browser and
   derives a Pay Address with `getPayAddressFromKeyring()`. A Pay Address
   encodes public keys only — it reveals no EVM wallet. Private key material
   is kept in `sessionStorage` for the tab only, per SDK guidance, and is
   never transmitted.
2. **Intent link.** Amount, token (USDT / USDC / BNB on BSC), memo and expiry
   are encoded into the URL **fragment** (`#pay=…`). Browsers never send the
   fragment to a server, so the request details exist only between the two
   people holding the link.
3. **Payer-side validation.** Opening the link runs `isValidPayAddress()` and
   `decodePayAddress()` from the SDK and shows a short **key fingerprint**
   both sides can compare out-of-band, so a swapped link is detectable before
   paying. Expired or malformed intents are rejected.
4. **Shielded settlement (integration point).** Paying settles as an AnomaPay
   shielded transfer — mint into the resource pool, private transfer to the
   Pay Address, burn back to an EVM wallet — where neither amount nor parties
   are visible on-chain. Per the AnomaPay docs, the proving/transaction
   backend is credentialed (access via Heliax) and the BSC protocol-adapter /
   forwarder addresses come from the backend network configuration
   (`SupportedChainConfig`), so VeilPay deliberately hard-codes no contract
   address. The intent layer in this repo is fully live; wiring
   `TransferBuilder` + `TransferBackendClient.transfer()` is the documented
   next step once backend credentials are issued. No funds move in the demo.

## Why this fits the AnomaPay track

- Uses AnomaPay intents as the privacy primitive: the user states *“pay this
  Pay Address 25 USDT on BSC”* and the protocol handles shielded execution.
- Integrates with BNB Chain: BSC is a supported AnomaPay network; intents are
  pinned to `chainId 56` and BSC tokens.
- Working demo with a simple UX: two clicks from identity to shareable link,
  QR code for in-person requests, payer view with validation + fingerprint.
- Privacy model explained in-app (what stays private vs. a plain BSC transfer).

## Run it

```bash
npm install
npm run dev     # local demo
npm test        # node:test — SDK keyring/Pay Address + intent link round-trip
npm run build   # static build into docs/ (GitHub Pages)
```

Node ≥ 22. Tests exercise the real SDK: keyring creation, Pay Address
validation/round-trip, intent encode/decode, expiry handling and fingerprint
stability — 4/4 passing.

## Privacy & safety notes

- The app never asks for a seed phrase or an existing private key.
- Pay Addresses are public-key material and safe to share; the keyring is not.
- A payment link is a bearer request: anyone holding it sees amount/memo.
  Share it over a channel you trust, and check the fingerprint.
