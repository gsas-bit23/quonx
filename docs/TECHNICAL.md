# QuantumShield Technical Specification

This document specifies the smart contract architecture, FIPS-204 ML-DSA-65 precompile ABI encoding, domain separation typehashes, Manifest V3 extension security model, and X Layer deployment runbook for QuantumShield.

---

## 1. Network & Precompile Constants

| Constant | Value |
|---|---|
| **X Layer Mainnet Chain ID** | `196` |
| **X Layer Testnet Chain ID** | `1952` |
| **Solidity Compiler** | `0.8.24` (`evm_version = "shanghai"`, optimizer `200` runs) |
| **ERC-4337 EntryPoint v0.7** | `0x0000000071727De22E5E9d8BAf0edAc6f37da032` |
| **ML-DSA-65 Precompile** | `0x786C617965720000000000000000000000000100` |
| **SLH-DSA-SHA2-128s Reference** | `0x786C617965720000000000000000000000000101` |
| **ML-DSA-65 Public Key Length** | `1,952 bytes` |
| **ML-DSA-65 Signature Length** | `3,309 bytes` |
| **Signed Digest Length** | `32 bytes` (`bytes32`) |
| **Precompile Calldata Length** | `5,293 bytes` (`1952 + 3309 + 32`) |
| **Expected Verification Gas** | `~9,006 gas` |

---

## 2. Exact ML-DSA-65 Precompile Encoding (`MLDSA65Verifier.sol`)

`contracts/src/libraries/MLDSA65Verifier.sol` hardcodes `ML_DSA_PRECOMPILE` as an `internal constant` so no constructor or governance parameter can ever redirect verification to a mock contract.

### Input Layout (`pk || sig || msg`)
```text
Offset (bytes)   Length (bytes)   Field
-------------------------------------------------------------
0                1,952            pk     (FIPS-204 ML-DSA-65 public key)
1,952            3,309            sig    (FIPS-204 ML-DSA-65 signature)
5,261            32               digest (domain-separated keccak256 digest)
-------------------------------------------------------------
Total:           5,293 bytes      abi.encodePacked(pk, sig, digest)
```

### Verification & Fail-Closed Output Check
1. Enforce `pk.length == 1952` and `sig.length == 3309`.
2. Execute `(bool ok, bytes memory out) = ML_DSA_PRECOMPILE.staticcall(abi.encodePacked(pk, sig, digest))`.
3. Return `true` **if and only if** `ok == true && out.length == 32 && uint256(bytes32(out)) == 1`.
4. Any inactive precompile address (which returns `ok = true` with `out.length = 0` in the EVM) strictly fails closed (`false`).
5. `MLDSA65Verifier.isPrecompileActive()` probes the precompile with `5,293` zero bytes and verifies `ok && out.length == 32`.

---

## 3. Smart Contract Specifications

### 3.1 `PQGuardAccount.sol`
Hybrid ERC-4337 v0.7 smart account (`IAccount`, `ReentrancyGuard`) enforcing dual-tier ECDSA + ML-DSA-65 authorization.

- **State Variables:**
  - `address public immutable entryPoint` (defaults to EntryPoint v0.7 `0x0000000071727De22E5E9d8BAf0edAc6f37da032`)
  - `address public owner` (primary secp256k1 ECDSA signer)
  - `bytes32 public guardianPkHash` (`keccak256(guardianPk)` for the active 1,952-byte ML-DSA-65 public key)
  - `RiskPolicy public policy`
  - `uint256 public directNonce` (strict sequential nonce for `executeDirect`)
  - `bytes32 public pendingGuardianPkHash` & `uint256 public recoveryUnlockTime` (`RECOVERY_DELAY = 48 hours`)

- **Signature Bundles (`validateUserOp`):**
  - **Low-Risk Fast Path (`65 bytes`):** `ecdsaSig` only. Permitted **exclusively** when `userOp.callData` calls `this.execute.selector`, ABI-decodes cleanly via `try this.decodeExecuteArgs(...)`, targets neither `address(this)` nor `address(policy)`, and `policy.isRisky(address(this), target, value, data)` returns `false`.
  - **Guardian Protected Path (`5,326 bytes`):** `abi.encodePacked(ecdsaSig [65], guardianPk [1952], guardianSig [3309])`. Required unconditionally for:
    - Any call classified risky by `RiskPolicy`
    - Any call targeting `address(this)` or `address(policy)`
    - `executeBatch`, `rotateGuardian`, `setPolicy`, `cancelGuardianRecovery`, or any malformed/unknown selector

- **Bundler-Independent Direct Path (`executeDirect`):**
  - Enforces `block.timestamp <= deadline` and `nonce == directNonce`.
  - Increments `directNonce = nonce + 1` **before** any external call (Checks-Effects-Interactions) under `nonReentrant`.
  - Verifies EIP-2 lower-S ECDSA owner signature over `ECDSA.toEthSignedMessageHash(directDigest)`.
  - If `_requiresGuardianForCall(target, value, data)` is `true`, verifies `keccak256(guardianPk) == guardianPkHash` and `MLDSA65Verifier.verify(guardianPk, guardianSig, guardianDirectDigest)`.

- **Privileged Self-Calls & 48-Hour Guardian Recovery:**
  - `rotateGuardian(bytes32 newGuardianPkHash)` (`onlySelf`) — requires guardian co-signature.
  - `setPolicy(address newPolicy)` (`onlySelf`) — requires guardian co-signature.
  - `initiateGuardianRecovery(bytes32 newPkHash)` (`onlyOwner`) — sets `recoveryUnlockTime = block.timestamp + 48 hours`.
  - `cancelGuardianRecovery()` (`onlySelf`) — allows the legitimate ML-DSA-65 guardian to cancel an attacker-initiated recovery during the 48-hour window.
  - `finalizeGuardianRecovery()` (`onlyOwner`) — activates `pendingGuardianPkHash` once `block.timestamp >= recoveryUnlockTime`.

### 3.2 `RiskPolicy.sol`
`Ownable2Step` on-chain policy engine used by `PQGuardAccount`.

- **Defaults:** `maxSafeValue = 0.1 ether` (0.1 OKB), `maxSafeApproval = 0`.
- **Classification Rules (`isRisky(account, target, value, data)`):**
  1. `target == account` -> `(true, "SELF_CALL_PRIVILEGED")`
  2. `target == address(0)` -> `(true, "ZERO_ADDRESS_TARGET")`
  3. `value > maxSafeValue` -> `(true, "VALUE_EXCEEDS_THRESHOLD")`
  4. `data.length == 0` -> `(false, "LOW_RISK_NATIVE_TRANSFER")`
  5. `data.length < 4` -> `(true, "MALFORMED_CALLDATA")`
  6. Dangerous selectors always return `true` (when non-revoking):
     - `approve(address,uint256)` (`amount == type(uint256).max` or `amount > maxSafeApproval`)
     - `increaseAllowance(address,uint256)` (`addedValue > 0`)
     - `setApprovalForAll(address,bool)` (`approved == true`)
     - EIP-2612 `permit`, DAI `permit`, Permit2 single & batch `permit`
     - `transferFrom`, `safeTransferFrom` (3-arg & 4-arg)
     - `upgradeTo`, `upgradeToAndCall`, `transferOwnership`
  7. `!trustedTargets[target]` -> `(true, "UNTRUSTED_TARGET_CONTRACT")`
  8. Otherwise -> `(false, "TRUSTED_CONTRACT_CALL")`

### 3.3 `AttestationRegistry.sol` & `PQAttestationGuard.sol`
- **`AttestationRegistry`** (`Ownable2Step`): Maintains `mapping(bytes32 => bool) _trustedSigners` keyed by `keccak256(signerPk)`, with `addSigner(bytes32)`, `revokeSigner(bytes32)`, and `isTrusted(bytes32)`.
- **`PQAttestationGuard`** (abstract): Inherited by dApps (e.g., `SampleProtectedVault.sol`) to enforce `_requireSafeAttestation(att, signerPk, signerSig, expectedCallDataHash)`:
  - Verifies `att.verdict == Verdict.SAFE`
  - Verifies `block.timestamp <= att.expiry`
  - Verifies `att.chainId == block.chainid`, `att.target == address(this)`, `att.caller == msg.sender`, and `att.callDataHash == expectedCallDataHash`
  - Verifies `keccak256(signerPk) == att.signerPkHash` and `registry.isTrusted(att.signerPkHash)`
  - Marks `usedAttestations[digest] = true` (single-use replay protection) before invoking `MLDSA65Verifier.verify(signerPk, signerSig, digest)`

### 3.4 `PQGuardFactory.sol`
Deterministic `CREATE2` factory deploying `PQGuardAccount` instances at predictable counterfactual addresses via `getAddress(owner, guardianPkHash, policy, salt)` and `createAccount(owner, guardianPkHash, policy, salt)`.

### 3.5 `ECDSA.sol`
Hardened secp256k1 signature recovery rejecting non-65-byte signatures, invalid `v` values (`v != 27 && v != 28`), and EIP-2 high-S malleable signatures (`uint256(s) > 0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0`).

---

## 4. Domain Separation & Typehashes

All digests bind `block.chainid` and contract address (`address(this)`) to eliminate cross-chain (1952 <-> 196) and cross-account replay attacks. Exact parity is verified in `packages/risk-engine/src/pqc.ts`.

| Purpose | Typehash String |
|---|---|
| **ERC-4337 Guardian Digest** | `QuantumShieldGuardianUserOp(uint256 chainId,address account,bytes32 userOpHash)` |
| **Direct Execution Owner Digest** | `QuantumShieldDirectExec(uint256 chainId,address account,address target,uint256 value,bytes32 dataHash,uint256 nonce,uint256 deadline)` |
| **Direct Execution Guardian Digest** | `QuantumShieldGuardianDirect(uint256 chainId,address account,bytes32 directDigest)` |
| **dApp Risk Attestation Digest** | `QuantumShieldRiskAttestation(uint256 chainId,address target,address caller,bytes32 callDataHash,uint8 verdict,uint256 expiry,uint256 nonce,bytes32 signerPkHash)` |

---

## 5. Browser Extension Security Architecture (`extension/`)

1. **Multi-Provider Interception (`inpage.ts`):**
   - Runs at `document_start`, wrapping `window.ethereum` (existing or dynamically defined) and listening in capture phase for `eip6963:announceProvider`.
   - Intercepts `request`, `send`, and `sendAsync` across `eth_sendTransaction`, `personal_sign`, `eth_sign`, `eth_signTypedData`, `eth_signTypedData_v3`, and `eth_signTypedData_v4`.
   - Locks wrapped methods with `Object.defineProperty(..., { writable: false, configurable: false })`.
2. **Authenticated Bridge (`content.ts` <-> `inpage.ts`):**
   - `content.ts` injects a one-time 256-bit CSPRNG `bootstrapNonce` that `inpage.ts` immediately reads and removes from the DOM.
   - Both sides complete a single-use `HANDSHAKE_INIT` / `HANDSHAKE_ACK` exchange establishing a private closure-scoped 256-bit `sessionNonce`, preventing malicious dApp scripts from spoofing `window.postMessage` approval events.
3. **Encrypted ML-DSA-65 Guardian Key Vault (`vault.ts`):**
   - Generates a 32-byte CSPRNG seed, derives the FIPS-204 ML-DSA-65 keypair via `@noble/post-quantum`, encrypts only the 32-byte seed with WebCrypto `PBKDF2-SHA256` (`210,000` iterations) + `AES-256-GCM` (random 16-byte salt & 12-byte IV), and stores ciphertext in `chrome.storage.local` (never `localStorage`).
   - Explicitly zeroizes passphrase bytes, seed bytes, and locked secret keys (`buf.fill(0)`) inside `finally` blocks and `lock()`.
4. **Remote Attestation Signer Boundary (`background.ts`):**
   - Default mode `REMOTE_PRODUCTION` fetches signed `PQAttestationGuard` attestations over HTTPS and verifies `signerPkHash` against the pinned on-chain registry hash. No production attestation signing key is ever bundled inside the extension.

---

## 6. Mainnet Deployment Runbook (`contracts/script/Deploy.s.sol`)

`Deploy.s.sol` enforces three mandatory mainnet safety invariants before broadcasting any transaction:
1. **Chain ID Allowlist:** Accepts only `block.chainid == 196` (X Layer Mainnet) or `1952` (X Layer Testnet). Local Anvil (`31337`) requires explicit `ALLOW_LOCAL_ANVIL=true`.
2. **Live Precompile Probe:** Executes a 5,293-byte `staticcall` to `0x786C617965720000000000000000000000000100` and reverts with `PrecompileNotActive()` unless a 32-byte word is returned. Zero mock contracts exist in `src/` or `script/`.
3. **Environment-Only Key Injection:** Reads `DEPLOYER_PRIVATE_KEY` from the environment; never hardcoded.

### Dry-Run Simulation (X Layer Mainnet)
```bash
cd contracts
export DEPLOYER_PRIVATE_KEY=0x<YOUR_DEPLOYER_KEY>
forge script script/Deploy.s.sol:Deploy \
  --rpc-url https://rpc.xlayer.tech
```

### Live Broadcast (X Layer Mainnet — Chain 196)
```bash
cd contracts
export DEPLOYER_PRIVATE_KEY=0x<YOUR_DEPLOYER_KEY>
forge script script/Deploy.s.sol:Deploy \
  --rpc-url https://rpc.xlayer.tech \
  --broadcast \
  --verify
```

### Live Broadcast (X Layer Testnet — Chain 1952)
```bash
cd contracts
export DEPLOYER_PRIVATE_KEY=0x<YOUR_DEPLOYER_KEY>
forge script script/Deploy.s.sol:Deploy \
  --rpc-url https://testrpc.xlayer.tech \
  --broadcast
```

### Post-Deployment Verification Checklist
1. Confirm deployed addresses returned by `Deploy.run()`: `attestationRegistry`, `riskPolicy`, `factory`, and `sampleVault`.
2. Register your HSM/enclave attestation signer public key hash on `AttestationRegistry.addSigner(pkHash)`.
3. Configure trusted X Layer DeFi routers on `RiskPolicy.batchSetTrustedTargets(...)` if desired, or keep the default strict zero-trust allowlist.
4. Transfer `AttestationRegistry` and `RiskPolicy` ownership to a hardware multisig via `Ownable2Step` (`transferOwnership` + `acceptOwnership`).
