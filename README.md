# Quonx

**Plain-English Wallet Firewall + FIPS-204 ML-DSA-65 Post-Quantum Smart Account Guardian for X Layer (Chain 196).**

> **See what you sign. Lock risky moves with post-quantum keys.**
> 100% free & open source for every user. Zero paid user tiers. Zero third-party LLM keys required.
>
> **Live website:** [quonx.vercel.app](https://quonx.vercel.app) · [How it works and simulator](https://quonx.vercel.app/how-it-works) · [Install](https://quonx.vercel.app/install) · [User docs](https://quonx.vercel.app/docs) · [GitHub](https://github.com/gsas-bit23/quonx)
>
> *Formerly prototyped as QuantumShield. See [`docs/BRAND.md`](docs/BRAND.md) for the Quonx brand system and SVG kit.*

---

## Why Quonx?

Everyday crypto users get drained in two ways:
1. **Blind Signing & Lookalike Phishing:** Wallet popups show raw hex calldata, allowing drainers to sneak in unlimited ERC-20 approvals, Permit2 gasless drains, NFT `setApprovalForAll(true)`, or legacy `eth_sign` blind hashes from spoofed domains like `okx-xlayer.xyz`.
2. **Single-Key Fragility & Future Quantum Exposure:** A single compromised ECDSA private key—or a future quantum attack on exposed secp256k1 public keys—immediately drains an entire wallet.

**Quonx solves both natively on X Layer:**
- **Real-Time Browser Firewall (MV3 Extension):** Intercepts EIP-1193 and EIP-6963 wallet requests before signing, detects typosquats/Unicode homoglyphs/punycode/SIWE spoofing, decodes approvals/Permit2/Seaport payloads, and shows clear **SAFE / CAUTION / DANGER** verdicts.
- **Hybrid ECDSA + ML-DSA-65 Smart Account (`PQGuardAccount.sol`):** Low-risk everyday transfers (`<= 0.1 OKB`, no calldata) stay instant on the ECDSA-only fast path. Any risky approval, unknown contract call, high-value transfer, batch execution, or privileged self-call unconditionally requires a **FIPS-204 ML-DSA-65** guardian co-signature verified on-chain via X Layer's native precompile (`~9,006 gas`).
- **Shared On-Chain dApp Guard (`PQAttestationGuard.sol`):** Any X Layer protocol can inherit `PQAttestationGuard` to require single-use, domain-separated, ML-DSA-65-signed `SAFE` risk attestations before executing sensitive withdrawals.

---

## Architecture Overview

```mermaid
flowchart LR
    U["User & dApp Browser"] -->|"EIP-1193 / EIP-6963"| EXT["Quonx MV3 Extension\n(inpage -> content -> background)"]
    EXT -->|"Local Deterministic Analysis"| RE["@quantumshield/risk-engine\n(Domain + Calldata + TypedData + eth_sign)"]
    RE -->|"Verdict: SAFE / CAUTION / DANGER"| UI["Plain-English Verdict Popup"]
    UI -->|"ECDSA Fast Path (Low-Risk)"| ACC["PQGuardAccount.sol\n(ERC-4337 v0.7 + executeDirect)"]
    UI -->|"Risky Move -> PBKDF2+AES-GCM Vault"| GK["ML-DSA-65 Guardian Key\n(1,952 B pk / 3,309 B sig)"]
    GK -->|"5,326 B Hybrid Signature"| ACC
    ACC -->|"isRisky()"| POL["RiskPolicy.sol"]
    ACC -->|"staticcall 5,293 B (pk || sig || msg32)"| PRE["X Layer Native ML-DSA-65 Precompile\n0x786c...0100 (~9,006 gas)"]
    DAPP["Protected dApp\n(inherits PQAttestationGuard)"] -->|"Verify SAFE Attestation"| REG["AttestationRegistry.sol\n(Ownable2Step)"]
    DAPP -->|"staticcall"| PRE
```

---

## Verified X Layer Post-Quantum Specs

| Parameter | Verified Value |
|---|---|
| **Target Networks** | X Layer Mainnet (`chainId: 196`) & X Layer Testnet (`chainId: 1952`) |
| **Native ML-DSA-65 Precompile** | `0x786C617965720000000000000000000000000100` (`0x786c...0100`) |
| **Native SLH-DSA-SHA2-128s Reference** | `0x786C617965720000000000000000000000000101` |
| **ERC-4337 EntryPoint v0.7** | `0x0000000071727De22E5E9d8BAf0edAc6f37da032` |
| **ML-DSA-65 Public Key Size** | `1,952 bytes` (FIPS-204) |
| **ML-DSA-65 Signature Size** | `3,309 bytes` (FIPS-204) |
| **Precompile Input Size** | `5,293 bytes` (`pk [1952] \|\| sig [3309] \|\| msg32 [32]`) |
| **On-Chain Verify Cost** | `~9,006 gas` (native precompile `staticcall`) |
| **Guardian Recovery Timelock** | `48 hours` (`RECOVERY_DELAY`, cancellable via guardian self-call) |
| **Local Guardian Vault Encryption** | WebCrypto `PBKDF2-SHA256` (`210,000` iterations) + `AES-256-GCM` |

---

## Documentation & Brand Kit

- **Brand Identity & Design System:** [`docs/BRAND.md`](docs/BRAND.md) — Quonx naming rationale, Obsidian Carbon + Phosphor Lime (`#C8FF3D`) hardware palette, Lattice Vault emblem SVGs, and social render templates (`docs/brand/`).
- **Security Audit Report:** [`docs/AUDIT.md`](docs/AUDIT.md) — Full 10-finding internal security audit across Solidity, TypeScript risk engine, and MV3 extension (QS-01 to QS-09 remediated; QS-10 documented).
- **Technical Protocol Specification:** [`docs/TECHNICAL.md`](docs/TECHNICAL.md) — Full encoding specification, signature layouts, and X Layer deployment runbook.

---

## Repository Structure

```text
quonx/                             # gsas-bit23/quonx
├── contracts/                     # Foundry Solidity 0.8.24 smart contracts & 34 unit/fuzz tests
│   ├── src/
│   │   ├── PQGuardAccount.sol       # Hybrid ECDSA + ML-DSA-65 ERC-4337 v0.7 & executeDirect smart account
│   │   ├── RiskPolicy.sol           # On-chain risk classification policy & trusted allowlist
│   │   ├── PQAttestationGuard.sol   # Reusable abstract guard for dApps requiring PQ SAFE attestations
│   │   ├── AttestationRegistry.sol  # Ownable2Step registry of trusted ML-DSA-65 signer pkHashes
│   │   ├── PQGuardFactory.sol       # Deterministic CREATE2 factory for PQGuardAccount
│   │   ├── SampleProtectedVault.sol # Reference vault protected by PQAttestationGuard
│   │   └── libraries/MLDSA65Verifier.sol # Hardcoded X Layer ML-DSA-65 precompile verifier
│   └── script/Deploy.s.sol          # Mainnet-safe deployment script (chainId check + precompile probe)
├── packages/risk-engine/          # TypeScript deterministic analyzer + FIPS-204 ML-DSA-65 signer (21 Vitest tests)
├── extension/                     # Hardened Manifest V3 Chrome/Brave/Mises browser extension + encrypted vault
├── web/                           # Next.js 15 App Router website + 3D WebGL Module-Lattice Core + Risk Simulator
└── docs/
    ├── BRAND.md                   # Quonx brand identity, color tokens, typography & Lattice Vault spec
    ├── brand/                     # Standalone SVGs (quonx-mark.svg, quonx-wordmark.svg) & OG/X banner assets
    ├── AUDIT.md                   # Security audit report (10 findings; QS-10 documented)
    └── TECHNICAL.md               # Full protocol specification, encodings, & deployment runbook
```

---

## Quickstart & Running All Test Suites

```bash
git clone https://github.com/gsas-bit23/quonx.git
cd quonx
```

Run each of the following from the repository root.

### 1. Smart Contracts (Foundry — 34 tests)
```bash
cd contracts
forge test -vv
```
**Verified result:** `34 passed, 0 failed` (includes 256-run fuzz suites for `RiskPolicy` self-call escalation and `PQGuardAccount` sequential nonces).

### 2. Risk Engine & FIPS-204 ML-DSA-65 Library (Vitest — 21 tests)
```bash
cd packages/risk-engine
pnpm install
pnpm test
pnpm build
```
**Verified result:** `21 passed, 0 failed` (validates real FIPS-204 ML-DSA-65 1,952 B pk / 3,309 B sig / 5,293 B precompile input parity and domain/calldata/typed-data/eth_sign rules).

### 3. Manifest V3 Browser Extension
```bash
cd extension
pnpm install
pnpm typecheck
pnpm test
pnpm build
```
Outputs the loadable Manifest V3 bundle to `extension/dist/` (loadable via **Load Unpacked** in Chrome, Brave, or Mises Browser).

### 4. Next.js 15 Website, 3D WebGL Lattice Core & Interactive Simulator
```bash
cd web
pnpm install
pnpm run build
pnpm run dev
```
Routes:
- `/` — Flagship landing page with live interactive 3D WebGL Module-Lattice Core & 1,952-byte telemetry strip
- `/how-it-works` — 3-step scroll choreography + Live Interactive Quonx Risk Simulator
- `/install` — Step-by-step extension & smart account setup
- `/docs` — Plain-English user documentation

---

## Deployment Status

The website is live at [quonx.vercel.app](https://quonx.vercel.app). The smart contracts have been tested locally and have not yet been deployed to X Layer mainnet or testnet.

## Security Audit Summary

Quonx completed a full internal security audit across Solidity contracts, the TypeScript risk engine, and the Manifest V3 browser extension. See [`docs/AUDIT.md`](docs/AUDIT.md) for full details and proof-of-fix test references.

- **2 Critical Fixed (`QS-01`, `QS-02`):** Hardcoded X Layer ML-DSA-65 precompile with active-probe deployment guard (zero mock substitution risk); fail-closed `validateUserOp` selector check and unconditional guardian enforcement on self-calls and policy targets.
- **4 High Fixed (`QS-03` – `QS-06`):** Strict remote attestation signer boundary (no production signer key in extension); CSPRNG bootstrap/session nonce authenticated `window.postMessage` bridge; PBKDF2-210k + AES-256-GCM encrypted Guardian vault with buffer zeroization; full chainId/account/nonce/deadline/callDataHash replay protection.
- **2 Medium & 1 Low Fixed (`QS-07` – `QS-09`):** Strict EIP-2 lower-S ECDSA validation; EIP-6963 + legacy `send`/`sendAsync` + Unicode homoglyph/punycode protection; 48-hour timelocked guardian recovery with guardian-authorized cancellation.
- **1 Informational Documented (`QS-10`):** Bundler-independent `executeDirect` path shipped today + hardware/mobile guardian isolation roadmap.

---

## Commercialization & Sustainability Model (For Hackathon Judges)

> **User Commitment:** The Quonx browser extension, Risk Simulator, and personal `PQGuardAccount` smart account are **100% free and open source for individual users forever**.

Sustainability comes strictly from B2B protocol and enterprise infrastructure on X Layer:
1. **Protocol Attestation SLA (`PQAttestationGuard` B2B Integration):** DeFi vaults, bridges, and launchpads on X Layer integrate `PQAttestationGuard` to gate high-value withdrawals and admin actions behind HSM/enclave-signed ML-DSA-65 risk attestations, paying enterprise SLA fees for dedicated low-latency signing clusters, custom policy rules, and real-time threat feeds.
2. **Institutional Treasury Guardian Packs:** Multi-sig and DAO treasury teams license managed hardware/enclave ML-DSA-65 guardian co-signers with policy compliance dashboards and automated anomaly circuit breakers.
3. **Ecosystem Grants & Security Partnerships:** Co-development with X Layer ecosystem wallets and protocols to standardize post-quantum transaction safety across Chain 196.

---

## Hackathon Submission Checklist

- [x] Distinctive hardware-grade **Quonx** brand identity ([`docs/BRAND.md`](docs/BRAND.md)), Lattice Vault SVG kit, OG & X banner renders
- [x] Native X Layer ML-DSA-65 precompile (`0x786c...0100`) integrated & hardcoded with live deployment probe
- [x] End-to-end Solidity suite: `PQGuardAccount`, `RiskPolicy`, `PQAttestationGuard`, `AttestationRegistry`, `PQGuardFactory`, `SampleProtectedVault` (34 Foundry tests passing)
- [x] Deterministic Risk Engine + real FIPS-204 `@noble/post-quantum` ML-DSA-65 implementation (21 Vitest tests passing)
- [x] Hardened Manifest V3 browser extension with EIP-1193/EIP-6963 interception, nonce-authenticated bridge, and PBKDF2 + AES-256-GCM Guardian vault
- [x] Flagship Next.js 15 website with interactive 3D WebGL Module-Lattice Core, 4 App Router routes (`/`, `/how-it-works`, `/install`, `/docs`), Live Risk Simulator, and Mises Browser dark-mode sRGB hardening
- [x] Complete security audit report ([`docs/AUDIT.md`](docs/AUDIT.md)) and technical protocol specification ([`docs/TECHNICAL.md`](docs/TECHNICAL.md))

---

## License

MIT
