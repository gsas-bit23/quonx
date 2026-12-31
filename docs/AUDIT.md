# QuantumShield Security Audit Report

**Project:** QuantumShield — Post-Quantum Guardian Smart Account, Risk Engine & MV3 Extension for X Layer
**Target Network:** X Layer Mainnet (`chainId: 196`) & X Layer Testnet (`chainId: 1952`)
**Native PQC Precompile:** ML-DSA-65 (`0x786C617965720000000000000000000000000100`, FIPS-204: 1952-byte pk, 3309-byte sig)
**ERC-4337 EntryPoint:** v0.7 (`0x0000000071727De22E5E9d8BAf0edAc6f37da032`)
**Audit Status:** All Critical, High, Medium, and Low findings remediated and verified via automated tests.

---

## 1. Audit Scope

| Layer | Files Audited |
|---|---|
| **Smart Contracts (`contracts/`)** | `src/PQGuardAccount.sol`, `src/RiskPolicy.sol`, `src/PQAttestationGuard.sol`, `src/AttestationRegistry.sol`, `src/PQGuardFactory.sol`, `src/SampleProtectedVault.sol`, `src/libraries/MLDSA65Verifier.sol`, `src/libraries/ECDSA.sol`, `src/utils/Ownable2Step.sol`, `src/utils/ReentrancyGuard.sol`, `script/Deploy.s.sol` |
| **Risk Engine & PQC (`packages/risk-engine/`)** | `src/analyzer.ts`, `src/pqc.ts`, `src/types.ts` |
| **MV3 Browser Extension (`extension/`)** | `manifest.json`, `src/inpage.ts`, `src/content.ts`, `src/background.ts`, `src/vault.ts`, `src/protocol.ts`, `src/popup.tsx` |

---

## 2. Executive Summary

| Severity | Count | Remediated / Documented |
|---|---|---|
| **Critical** | 2 | 2 Fixed |
| **High** | 4 | 4 Fixed |
| **Medium** | 2 | 2 Fixed |
| **Low** | 1 | 1 Fixed |
| **Informational** | 1 | 1 Documented with Architectural Mitigation |

---

## 3. Detailed Findings

### QS-01 — Mock Precompile Deployment / Address Injection Risk
- **Severity:** Critical
- **Component:** `contracts/src/libraries/MLDSA65Verifier.sol`, `contracts/script/Deploy.s.sol`, `contracts/test/mocks/MockMLDSA65Precompile.sol`
- **Status:** Fixed
- **Description:** If the ML-DSA-65 verifier accepted a configurable or constructor-injected precompile address—or if a deployment script deployed a mock precompile contract when testing locally—a misconfigured or malicious deployment on X Layer Mainnet/Testnet could bypass FIPS-204 post-quantum signature verification entirely. Additionally, calling an inactive precompile address on a non-PQC chain returns empty bytes (`0x`) with `ok = true`.
- **Fix Applied:**
  1. Hardcoded `ML_DSA_PRECOMPILE = 0x786C617965720000000000000000000000000100` as an `internal constant` in `MLDSA65Verifier.sol`, enforcing `pk.length == 1952`, `sig.length == 3309`, `ok && out.length == 32 && uint256(bytes32(out)) == 1` (fail-closed on empty output).
  2. Isolated `MockMLDSA65Precompile.sol` strictly inside `contracts/test/mocks/` for `vm.etch` unit testing only—zero references in `src/` or `script/`.
  3. Hardened `script/Deploy.s.sol` to enforce `block.chainid == 196 || block.chainid == 1952` (allowing `31337` only if `ALLOW_LOCAL_ANVIL=true`) and execute a live 5293-byte `staticcall` probe against `ML_DSA_PRECOMPILE`, reverting with `PrecompileNotActive()` unless a 32-byte word is returned.
- **Verification Tests:**
  - `contracts/test/PQGuardAccount.t.sol`: `test_DeployScript_RevertsWhenPrecompileInactive`, `test_DeployScript_RevertsOnUnsupportedChainId`
  - `contracts/test/PQAttestationGuard.t.sol`: `test_InvalidSignature_AndInactivePrecompile_Revert`

---

### QS-02 — Self-Call & Policy Privilege Escalation via ECDSA-Only Key
- **Severity:** Critical
- **Component:** `contracts/src/RiskPolicy.sol`, `contracts/src/PQGuardAccount.sol`
- **Status:** Fixed
- **Description:** If an attacker compromised the user's primary ECDSA private key and `PQGuardAccount` allowed low-risk calls to `address(this)` (or allowed `validateUserOp` to accept non-`execute` selectors or `executeBatch` without guardian co-signing), the attacker could invoke `rotateGuardian(attackerPkHash)`, `setPolicy(maliciousPolicy)`, or weaken `RiskPolicy` thresholds without an ML-DSA-65 guardian signature—completely defeating hybrid post-quantum security.
- **Fix Applied:**
  1. `RiskPolicy.isRisky` unconditionally returns `(true, "SELF_CALL_PRIVILEGED")` whenever `target == account`, regardless of `value`, `data`, or `trustedTargets`.
  2. `PQGuardAccount._requiresGuardianForCall` unconditionally requires ML-DSA-65 guardian verification whenever `target == address(this) || target == address(policy)`.
  3. `PQGuardAccount._requiresGuardianForUserOp` fails closed and permits the ECDSA-only fast path **exclusively** for `this.execute.selector` when decoded cleanly and classified non-risky by `RiskPolicy`. All other selectors (`executeBatch`, `rotateGuardian`, `setPolicy`, `cancelGuardianRecovery`, malformed/unknown selectors) unconditionally require ML-DSA-65 guardian co-signing.
- **Verification Tests:**
  - `contracts/test/PQGuardAccount.t.sol`: `test_SelfCallRotateGuardian_BlockedWithoutGuardian_SucceedsWithGuardian`, `test_SelfCallSetPolicy_BlockedWithoutGuardian_SucceedsWithGuardian`, `test_PolicyTargetCall_AlwaysRequiresGuardianEvenIfAllowlisted`, `test_ValidateUserOp_NonExecuteSelectors_AlwaysRequireGuardian`, `testFuzz_RiskPolicy_SelfCallAlwaysRisky`

---

### QS-03 — Attestation Signing Key Co-Resident Inside Browser Extension
- **Severity:** High
- **Component:** `extension/src/background.ts`, `contracts/src/AttestationRegistry.sol`, `contracts/src/PQAttestationGuard.sol`
- **Status:** Fixed (Architectural Separation & Explicit Trust Boundary)
- **Description:** Embedding a trusted `AttestationRegistry` ML-DSA-65 private key directly inside a distributed browser extension would expose the signing key to extraction by any user or malicious script, enabling forged `Verdict.SAFE` attestations against `PQAttestationGuard`-protected dApps.
- **Fix Applied:**
  1. `extension/src/background.ts` separates attestation signing into two explicit modes via `AttestationConfig`:
     - **`REMOTE_PRODUCTION` (default):** Requests signed risk attestations over HTTPS from a remote attestation service and verifies that `signed.attestation.signerPkHash` matches the pinned `pinnedPkHash` registered in `AttestationRegistry.sol`. No production attestation private key ever touches the browser.
     - **`LOCAL_DEMO_ONLY` (disabled by default):** Strictly opt-in (`allowLocalDemoSigner === true`) using an ephemeral in-memory dev keypair that is never registered on mainnet and never persisted to storage.
  2. `AttestationRegistry.sol` uses `Ownable2Step` and supports immediate key revocation via `revokeSigner(bytes32 pkHash)`.
- **Trust Assumptions:** In production deployments, `AttestationRegistry` signers must operate inside isolated HSM/enclave-backed backend infrastructure with short attestation TTLs (`expiry`) and on-chain revocation governance.
- **Verification Tests:**
  - `contracts/test/PQAttestationGuard.t.sol`: `test_RevokedSigner_Reverts`, `test_Registry_Ownable2Step`

---

### QS-04 — `window.postMessage` Verdict Spoofing by Malicious dApp
- **Severity:** High
- **Component:** `extension/src/inpage.ts`, `extension/src/content.ts`, `extension/src/protocol.ts`
- **Status:** Fixed
- **Description:** A naive EIP-1193 extension bridge that listens to unauthenticated `window.postMessage` events allows a malicious dApp page script to post fake `{ type: "EVALUATE_RESPONSE", approved: true }` messages, bypassing the QuantumShield firewall completely.
- **Fix Applied:**
  1. At `document_start`, `content.ts` generates a 256-bit CSPRNG `bootstrapNonce` (`crypto.getRandomValues`) and injects `inpage.js`.
  2. `inpage.ts` synchronously reads and immediately deletes the `data-qs-bootstrap-nonce` attribute and `<script>` node before page scripts execute, then initiates a one-time `HANDSHAKE_INIT` / `HANDSHAKE_ACK` exchange to rotate to an ephemeral 256-bit CSPRNG `sessionNonce` held strictly in private closure scope.
  3. After handshake completion, both sides lock out future handshakes, enforce `event.source === window`, and authenticate every request/response using constant-time `sessionNonce` comparison.
  4. Wrapped `request`, `send`, and `sendAsync` properties are locked with `Object.defineProperty(..., { writable: false, configurable: false })` to resist trivial page-side unwrapping.
- **Verification:** Verified by static review of `extension/src/inpage.ts` & `extension/src/content.ts`, TypeScript strict checking (`pnpm typecheck`), and clean MV3 bundling (`pnpm build`).

---

### QS-05 — Unencrypted Guardian Private Key Storage
- **Severity:** High
- **Component:** `extension/src/vault.ts`
- **Status:** Fixed
- **Description:** Storing the ML-DSA-65 guardian seed or 4032-byte secret key in plaintext within `chrome.storage.local` or `localStorage` exposes post-quantum key material to disk theft, browser profile exfiltration, or storage inspection.
- **Fix Applied:**
  1. `GuardianKeyVault` (`extension/src/vault.ts`) encrypts only the 32-byte ML-DSA-65 seed using WebCrypto `PBKDF2-SHA256` with **210,000 iterations** and `AES-256-GCM` with fresh random 16-byte salt and 12-byte IV per vault creation.
  2. Plaintext passphrase bytes and 32-byte seed buffers are explicitly zeroized (`buf.fill(0)`) inside `finally` blocks immediately after key derivation/encryption.
  3. `lock()` zeroizes the in-memory `unlockedSecretKey` buffer before releasing references; `localStorage` is never used.
- **Verification Tests:**
  - `extension/test/vault.test.ts`: `GuardianKeyVault (WebCrypto PBKDF2-210k + AES-256-GCM)` verifies 210k PBKDF2 parameters, absence of plaintext key fields in storage, lock/zeroization, wrong-passphrase rejection, and valid FIPS-204 ML-DSA-65 signing after unlock.

---

### QS-06 — Cross-Chain, Cross-Account, and Nonce Replay Attacks
- **Severity:** High
- **Component:** `contracts/src/PQGuardAccount.sol`, `contracts/src/PQAttestationGuard.sol`, `packages/risk-engine/src/pqc.ts`
- **Status:** Fixed
- **Description:** Signatures over transaction parameters or risk attestations without binding `block.chainid`, target contract address, caller, sequential nonce, and expiration could be replayed across X Layer Testnet (1952) and Mainnet (196), across accounts sharing an owner/guardian key, or repeatedly on the same account.
- **Fix Applied:**
  1. `PQGuardAccount.executeDirect` enforces `block.timestamp <= deadline`, checks `nonce == directNonce` and increments `directNonce` **before** external calls (CEI) under `nonReentrant`, and computes domain-separated digests (`DIRECT_EXEC_TYPEHASH`, `GUARDIAN_DIRECT_TYPEHASH`) binding `block.chainid`, `address(this)`, `target`, `value`, `keccak256(data)`, `nonce`, and `deadline`.
  2. `PQGuardAccount.validateUserOp` binds `block.chainid`, `address(this)`, and `userOpHash` via `GUARDIAN_USEROP_TYPEHASH`.
  3. `PQAttestationGuard._requireSafeAttestation` enforces `verdict == SAFE`, `block.timestamp <= expiry`, `chainId == block.chainid`, `target == address(this)`, `caller == msg.sender`, `callDataHash == expectedCallDataHash`, and single-use replay protection via `usedAttestations[digest] = true` prior to signature verification.
- **Verification Tests:**
  - `contracts/test/PQGuardAccount.t.sol`: `test_ReplayProtection_NonceChainAccountDeadline`, `testFuzz_DirectNonce_WrongNonceRejected`
  - `contracts/test/PQAttestationGuard.t.sol`: `test_ExpiredAttestation_Reverts`, `test_ReplayedAttestation_Reverts`, `test_WrongCallerTargetChainCalldata_AllRevert`
  - `packages/risk-engine/test/pqc.test.ts`: digest parity check against `PQAttestationGuard.sol` ABI layout

---

### QS-07 — ECDSA Signature Malleability (High-S) & Zero-Address Recovery
- **Severity:** Medium
- **Component:** `contracts/src/libraries/ECDSA.sol`, `contracts/src/PQGuardAccount.sol`
- **Status:** Fixed
- **Description:** Native `ecrecover` accepts both `(r, s, v)` and `(r, n - s, v')` signatures and returns `address(0)` on malformed inputs instead of reverting.
- **Fix Applied:**
  - `ECDSA.tryRecover` strictly validates `signature.length == 65`, EIP-2 lower-S bound `uint256(s) <= SECP256K1N_HALF`, `v == 27 || v == 28`, and callers strictly verify `recovered == owner` (where `owner != address(0)` is enforced in the constructor).
- **Verification Tests:**
  - `contracts/test/PQGuardAccount.t.sol`: `test_ECDSAMalleability_HighS_Rejected`, `test_ValidateUserOp_HighS_Returns1`

---

### QS-08 — Extension Bypass Paths & Homoglyph Phishing Domains
- **Severity:** Medium
- **Component:** `extension/src/inpage.ts`, `packages/risk-engine/src/analyzer.ts`
- **Status:** Fixed
- **Description:** Wallet drainers frequently bypass simplistic `window.ethereum.request` hooks by calling legacy `send`/`sendAsync`, invoking unprefixed `eth_sign`, targeting wallets announced via EIP-6963 rather than `window.ethereum`, or hosting phishing sites on Cyrillic/Greek Unicode homoglyph and punycode domains.
- **Fix Applied:**
  1. `inpage.ts` intercepts existing and dynamically assigned `window.ethereum` providers **and** listens in capture phase for `eip6963:announceProvider`, wrapping `request`, `send`, and `sendAsync` across `eth_sendTransaction`, `personal_sign`, `eth_sign`, `eth_signTypedData`, `eth_signTypedData_v3`, and `eth_signTypedData_v4`.
  2. `analyzer.ts` unconditionally scores legacy `eth_sign` as `DANGER` (98/100), flags raw 32-byte blind hashes and SIWE domain mismatches, decodes EIP-2612/Permit2/Seaport payloads, and implements `checkDomain` with punycode (`xn--`), Cyrillic/Greek confusable homoglyph detection, Levenshtein typosquatting (`<= 2`), and brand impersonation detection.
- **Verification Tests:**
  - `packages/risk-engine/test/analyzer.test.ts`: all 17 analyzer & domain security tests passing (homoglyphs, punycode, typosquats, Permit2 Batch, Seaport zero-value drain, legacy `eth_sign`, SIWE mismatch, drainer selectors).

---

### QS-09 — Permanent Guardian Key Loss Locking High-Risk Account Actions
- **Severity:** Low
- **Component:** `contracts/src/PQGuardAccount.sol`
- **Status:** Fixed
- **Description:** Because all high-risk transfers, approvals, and self-calls require the ML-DSA-65 guardian key, losing the guardian device/passphrase without a recovery mechanism would permanently freeze funds above `maxSafeValue`.
- **Fix Applied:**
  - Implemented a 48-hour timelocked recovery flow (`RECOVERY_DELAY = 48 hours`):
    - `initiateGuardianRecovery(bytes32 newPkHash)` (`onlyOwner`) schedules a replacement guardian key hash.
    - `cancelGuardianRecovery()` (`onlySelf`, requiring active guardian ML-DSA-65 co-signature) allows the legitimate user to immediately abort a rogue recovery initiated by a stolen ECDSA key during the 48-hour window.
    - `finalizeGuardianRecovery()` (`onlyOwner`, after `block.timestamp >= recoveryUnlockTime`) activates the replacement guardian key.
- **Verification Tests:**
  - `contracts/test/PQGuardAccount.t.sol`: `test_GuardianRecovery_Timelock_Cancel_Finalize`

---

### QS-10 — Browser Co-Residency & ERC-4337 Bundler Availability on X Layer
- **Severity:** Informational
- **Component:** System Architecture (`PQGuardAccount`, Extension)
- **Status:** Documented with Mitigations & Roadmap
- **Description:**
  1. **Browser Co-Residency:** Running both an ECDSA browser wallet and the QuantumShield MV3 extension inside the same browser profile provides strong defense against phishing dApps, malicious approvals, blind signing, and quantum harvest-now-decrypt-later attacks on on-chain keys, but a full OS/browser-level compromise could simultaneously access both keys while unlocked.
  2. **Bundler Availability:** ERC-4337 v0.7 EntryPoint (`0x0000000071727De22E5E9d8BAf0edAc6f37da032`) depends on third-party bundler liveness for `UserOperation` submission.
- **Mitigations & Roadmap:**
  1. **Bundler Independence Today:** `PQGuardAccount.executeDirect(...)` provides a first-class, bundler-free execution path with identical ECDSA + ML-DSA-65 policy enforcement so users are never locked out if an X Layer bundler experiences downtime.
  2. **Device Isolation Roadmap:** Future releases separate the ML-DSA-65 guardian key onto an independent mobile companion app (QR/WalletConnect signing channel) or hardware security module (WebAuthn/USB PQC signer), eliminating browser co-residency completely while keeping `PQGuardAccount.sol` unchanged on-chain.

---

## 4. Verification Summary

| Suite | Command | Result |
|---|---|---|
| Foundry Smart Contracts | `cd contracts && forge test -vv` | **34 passed, 0 failed** (including 256-run fuzz suites) |
| Risk Engine & ML-DSA-65 PQC | `cd packages/risk-engine && pnpm test && pnpm build` | **21 passed, 0 failed** (real FIPS-204 ML-DSA-65 1952B pk / 3309B sig / 5293B precompile input) |
| MV3 Browser Extension | `cd extension && pnpm typecheck && pnpm test && pnpm build` | **Typecheck 0 errors, Vault test passed, `extension/dist/` built cleanly** |
