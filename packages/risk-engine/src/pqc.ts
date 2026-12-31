import { ml_dsa65 } from "@noble/post-quantum/ml-dsa";
import { randomBytes } from "@noble/post-quantum/utils";
import {
  bytesToHex,
  encodeAbiParameters,
  hexToBytes,
  keccak256,
  toBytes,
  type Address,
  type Hex,
} from "viem";
import {
  AttestationVerdictCode,
  type RiskAttestationPayload,
  type RiskVerdict,
  type SignedAttestation,
} from "./types.js";

/** Native X Layer ML-DSA-65 verification precompile address. */
export const ML_DSA_PRECOMPILE_ADDRESS = "0x786c617965720000000000000000000000000100" as const;

/** Native X Layer SLH-DSA-SHA2-128s verification precompile address. */
export const SLH_DSA_PRECOMPILE_ADDRESS = "0x786c617965720000000000000000000000000101" as const;

/** Exact FIPS-204 ML-DSA-65 byte lengths matching X Layer precompile. */
export const ML_DSA_65_PK_LEN = 1952;
export const ML_DSA_65_SIG_LEN = 3309;
export const ML_DSA_65_DIGEST_LEN = 32;
export const ML_DSA_65_MIN_INPUT_LEN = 5261;
export const ML_DSA_65_PRECOMPILE_INPUT_LEN = 5293; // 1952 + 3309 + 32

/** Exact typehashes matching PQAttestationGuard.sol and PQGuardAccount.sol. */
export const ATTESTATION_TYPEHASH: Hex = keccak256(
  toBytes(
    "QuantumShieldRiskAttestation(uint256 chainId,address target,address caller,bytes32 callDataHash,uint8 verdict,uint256 expiry,uint256 nonce,bytes32 signerPkHash)"
  )
);

export const GUARDIAN_USEROP_TYPEHASH: Hex = keccak256(
  toBytes("QuantumShieldGuardianUserOp(uint256 chainId,address account,bytes32 userOpHash)")
);

export const DIRECT_EXEC_TYPEHASH: Hex = keccak256(
  toBytes(
    "QuantumShieldDirectExec(uint256 chainId,address account,address target,uint256 value,bytes32 dataHash,uint256 nonce,uint256 deadline)"
  )
);

export const GUARDIAN_DIRECT_TYPEHASH: Hex = keccak256(
  toBytes("QuantumShieldGuardianDirect(uint256 chainId,address account,bytes32 directDigest)")
);

function toDigestBytes(msg32: Uint8Array | Hex): Uint8Array {
  const bytes = typeof msg32 === "string" ? hexToBytes(msg32) : msg32;
  if (bytes.length !== ML_DSA_65_DIGEST_LEN) {
    throw new Error(`Expected 32-byte digest, got ${bytes.length} bytes`);
  }
  return bytes;
}

export function verdictToCode(verdict: RiskVerdict | AttestationVerdictCode): AttestationVerdictCode {
  if (typeof verdict === "number") return verdict;
  switch (verdict) {
    case "SAFE":
      return AttestationVerdictCode.SAFE;
    case "CAUTION":
      return AttestationVerdictCode.CAUTION;
    case "DANGER":
      return AttestationVerdictCode.DANGER;
  }
}

/**
 * Generates a real FIPS-204 ML-DSA-65 keypair (1952-byte publicKey, 4032-byte secretKey).
 */
export function generateMLDSA65Keypair(seed?: Uint8Array): {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
  pkHash: Hex;
} {
  const actualSeed = seed ?? randomBytes(32);
  if (actualSeed.length !== 32) {
    throw new Error(`ML-DSA-65 seed must be 32 bytes, got ${actualSeed.length}`);
  }
  const { publicKey, secretKey } = ml_dsa65.keygen(actualSeed);
  if (publicKey.length !== ML_DSA_65_PK_LEN) {
    throw new Error(`Unexpected ML-DSA-65 publicKey length: ${publicKey.length}`);
  }
  return {
    publicKey,
    secretKey,
    pkHash: computePkHash(publicKey),
  };
}

/**
 * Computes keccak256(pk), matching Solidity `keccak256(signerPk)` / `guardianPkHash`.
 */
export function computePkHash(pk: Uint8Array | Hex): Hex {
  const bytes = typeof pk === "string" ? hexToBytes(pk) : pk;
  if (bytes.length !== ML_DSA_65_PK_LEN) {
    throw new Error(`Expected ${ML_DSA_65_PK_LEN}-byte ML-DSA-65 public key, got ${bytes.length}`);
  }
  return keccak256(bytes);
}

/**
 * Signs a 32-byte digest with FIPS-204 ML-DSA-65, returning an exact 3309-byte signature.
 */
export function signMLDSA65(secretKey: Uint8Array, digest: Uint8Array | Hex): Uint8Array {
  const msgBytes = toDigestBytes(digest);
  const sig = ml_dsa65.sign(secretKey, msgBytes);
  if (sig.length !== ML_DSA_65_SIG_LEN) {
    throw new Error(`Unexpected ML-DSA-65 signature length: ${sig.length}`);
  }
  return sig;
}

/**
 * Verifies a FIPS-204 ML-DSA-65 signature over a 32-byte digest.
 */
export function verifyMLDSA65(
  publicKey: Uint8Array,
  signature: Uint8Array,
  digest: Uint8Array | Hex
): boolean {
  if (publicKey.length !== ML_DSA_65_PK_LEN || signature.length !== ML_DSA_65_SIG_LEN) {
    return false;
  }
  const msgBytes = toDigestBytes(digest);
  return ml_dsa65.verify(publicKey, msgBytes, signature);
}

/**
 * Encodes `abi.encodePacked(pk, sig, msg32)` for direct staticcall to X Layer's ML-DSA-65 precompile.
 * Output is strictly 5293 bytes (1952 + 3309 + 32).
 */
export function encodePrecompileInput(
  pk: Uint8Array,
  sig: Uint8Array,
  msg32: Uint8Array | Hex
): Uint8Array {
  if (pk.length !== ML_DSA_65_PK_LEN) {
    throw new Error(`Invalid ML-DSA-65 pk length: ${pk.length} (expected ${ML_DSA_65_PK_LEN})`);
  }
  if (sig.length !== ML_DSA_65_SIG_LEN) {
    throw new Error(`Invalid ML-DSA-65 sig length: ${sig.length} (expected ${ML_DSA_65_SIG_LEN})`);
  }
  const digestBytes = toDigestBytes(msg32);

  const out = new Uint8Array(ML_DSA_65_PRECOMPILE_INPUT_LEN);
  out.set(pk, 0);
  out.set(sig, ML_DSA_65_PK_LEN);
  out.set(digestBytes, ML_DSA_65_PK_LEN + ML_DSA_65_SIG_LEN);
  return out;
}

export function encodePrecompileCalldata(
  pk: Uint8Array,
  sig: Uint8Array,
  msg32: Uint8Array | Hex
): Hex {
  return bytesToHex(encodePrecompileInput(pk, sig, msg32));
}

/**
 * Computes the exact domain-separated digest matching `PQAttestationGuard.computeAttestationDigest`.
 */
export function computeAttestationDigest(att: RiskAttestationPayload): Hex {
  const verdictCode = verdictToCode(att.verdict);
  const encoded = encodeAbiParameters(
    [
      { type: "bytes32" },
      { type: "uint256" },
      { type: "address" },
      { type: "address" },
      { type: "bytes32" },
      { type: "uint8" },
      { type: "uint256" },
      { type: "uint256" },
      { type: "bytes32" },
    ],
    [
      ATTESTATION_TYPEHASH,
      att.chainId,
      att.target,
      att.caller,
      att.callDataHash,
      verdictCode,
      att.expiry,
      att.nonce,
      att.signerPkHash,
    ]
  );
  return keccak256(encoded);
}

/**
 * Signs a RiskAttestation using FIPS-204 ML-DSA-65 and produces the exact payload & precompile input
 * verifiable on X Layer by `PQAttestationGuard.sol`.
 */
export function signAttestation(
  att: RiskAttestationPayload,
  secretKey: Uint8Array,
  publicKey: Uint8Array
): SignedAttestation {
  const pkHash = computePkHash(publicKey);
  if (att.signerPkHash.toLowerCase() !== pkHash.toLowerCase()) {
    throw new Error("Attestation signerPkHash does not match provided ML-DSA-65 publicKey");
  }

  const normalizedAtt = {
    caller: att.caller,
    target: att.target,
    callDataHash: att.callDataHash,
    verdict: verdictToCode(att.verdict),
    expiry: att.expiry,
    nonce: att.nonce,
    chainId: att.chainId,
    signerPkHash: pkHash,
  };

  const digest = computeAttestationDigest(normalizedAtt);
  const signerSig = signMLDSA65(secretKey, digest);
  const precompileInput = encodePrecompileInput(publicKey, signerSig, digest);

  return {
    attestation: normalizedAtt,
    digest,
    signerPk: publicKey,
    signerSig,
    signerPkHex: bytesToHex(publicKey),
    signerSigHex: bytesToHex(signerSig),
    precompileInput,
  };
}

/**
 * Verifies a SignedAttestation locally using FIPS-204 ML-DSA-65.
 */
export function verifyAttestation(signed: SignedAttestation): boolean {
  if (computePkHash(signed.signerPk).toLowerCase() !== signed.attestation.signerPkHash.toLowerCase()) {
    return false;
  }
  const expectedDigest = computeAttestationDigest(signed.attestation);
  if (expectedDigest.toLowerCase() !== signed.digest.toLowerCase()) {
    return false;
  }
  return verifyMLDSA65(signed.signerPk, signed.signerSig, expectedDigest);
}

/**
 * Computes the exact guardian digest for `PQGuardAccount.validateUserOp`.
 */
export function computeGuardianUserOpDigest(chainId: bigint, account: Address, userOpHash: Hex): Hex {
  return keccak256(
    encodeAbiParameters(
      [{ type: "bytes32" }, { type: "uint256" }, { type: "address" }, { type: "bytes32" }],
      [GUARDIAN_USEROP_TYPEHASH, chainId, account, userOpHash]
    )
  );
}

/**
 * Computes the exact direct execution digest for `PQGuardAccount.executeDirect`.
 */
export function computeDirectExecDigest(params: {
  chainId: bigint;
  account: Address;
  target: Address;
  value: bigint;
  data: Hex;
  nonce: bigint;
  deadline: bigint;
}): Hex {
  return keccak256(
    encodeAbiParameters(
      [
        { type: "bytes32" },
        { type: "uint256" },
        { type: "address" },
        { type: "address" },
        { type: "uint256" },
        { type: "bytes32" },
        { type: "uint256" },
        { type: "uint256" },
      ],
      [
        DIRECT_EXEC_TYPEHASH,
        params.chainId,
        params.account,
        params.target,
        params.value,
        keccak256(params.data),
        params.nonce,
        params.deadline,
      ]
    )
  );
}

/**
 * Computes the exact guardian digest for `PQGuardAccount.executeDirect`.
 */
export function computeGuardianDirectDigest(chainId: bigint, account: Address, directDigest: Hex): Hex {
  return keccak256(
    encodeAbiParameters(
      [{ type: "bytes32" }, { type: "uint256" }, { type: "address" }, { type: "bytes32" }],
      [GUARDIAN_DIRECT_TYPEHASH, chainId, account, directDigest]
    )
  );
}

/**
 * Packs a 65-byte ECDSA signature + 1952-byte ML-DSA-65 pk + 3309-byte ML-DSA-65 sig (5326 bytes total)
 * matching `PQGuardAccount.validateUserOp`.
 */
export function packGuardianUserOpSignature(
  ecdsaSig: Hex | Uint8Array,
  guardianPk: Uint8Array,
  guardianSig: Uint8Array
): Hex {
  const ecdsaBytes = typeof ecdsaSig === "string" ? hexToBytes(ecdsaSig) : ecdsaSig;
  if (ecdsaBytes.length !== 65) {
    throw new Error(`Expected 65-byte ECDSA signature, got ${ecdsaBytes.length}`);
  }
  if (guardianPk.length !== ML_DSA_65_PK_LEN) {
    throw new Error(`Expected ${ML_DSA_65_PK_LEN}-byte guardian pk, got ${guardianPk.length}`);
  }
  if (guardianSig.length !== ML_DSA_65_SIG_LEN) {
    throw new Error(`Expected ${ML_DSA_65_SIG_LEN}-byte guardian sig, got ${guardianSig.length}`);
  }
  const out = new Uint8Array(65 + ML_DSA_65_PK_LEN + ML_DSA_65_SIG_LEN);
  out.set(ecdsaBytes, 0);
  out.set(guardianPk, 65);
  out.set(guardianSig, 65 + ML_DSA_65_PK_LEN);
  return bytesToHex(out);
}
