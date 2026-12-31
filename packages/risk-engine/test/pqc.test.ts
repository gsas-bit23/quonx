import { describe, expect, it } from "vitest";
import { bytesToHex, encodeAbiParameters, keccak256, toBytes } from "viem";
import {
  ATTESTATION_TYPEHASH,
  ML_DSA_65_PK_LEN,
  ML_DSA_65_PRECOMPILE_INPUT_LEN,
  ML_DSA_65_SIG_LEN,
  computeAttestationDigest,
  computeDirectExecDigest,
  computeGuardianDirectDigest,
  computeGuardianUserOpDigest,
  computePkHash,
  encodePrecompileCalldata,
  encodePrecompileInput,
  generateMLDSA65Keypair,
  packGuardianUserOpSignature,
  signAttestation,
  signMLDSA65,
  verifyAttestation,
  verifyMLDSA65,
} from "../src/pqc.js";
import { AttestationVerdictCode } from "../src/types.js";

describe("ML-DSA-65 FIPS-204 PQC & Attestation Signer", () => {
  it("generates real ML-DSA-65 keypairs with exact 1952-byte pk and 3309-byte sig", () => {
    const seed = new Uint8Array(32).fill(7);
    const kp = generateMLDSA65Keypair(seed);

    expect(kp.publicKey.length).toBe(ML_DSA_65_PK_LEN);
    expect(kp.publicKey.length).toBe(1952);
    expect(kp.pkHash).toBe(keccak256(kp.publicKey));

    const digest = keccak256(toBytes("QuantumShield X Layer PQC test"));
    const sig = signMLDSA65(kp.secretKey, digest);
    expect(sig.length).toBe(ML_DSA_65_SIG_LEN);
    expect(sig.length).toBe(3309);

    expect(verifyMLDSA65(kp.publicKey, sig, digest)).toBe(true);

    // Tampered signature must fail
    const badSig = new Uint8Array(sig);
    badSig[10] ^= 0xff;
    expect(verifyMLDSA65(kp.publicKey, badSig, digest)).toBe(false);

    // Tampered digest must fail
    const wrongDigest = keccak256(toBytes("Different message"));
    expect(verifyMLDSA65(kp.publicKey, sig, wrongDigest)).toBe(false);
  });

  it("encodes exact 5293-byte X Layer precompile input (pk || sig || msg32)", () => {
    const kp = generateMLDSA65Keypair(new Uint8Array(32).fill(11));
    const digest = keccak256(toBytes("precompile-vector"));
    const sig = signMLDSA65(kp.secretKey, digest);

    const packed = encodePrecompileInput(kp.publicKey, sig, digest);
    expect(packed.length).toBe(ML_DSA_65_PRECOMPILE_INPUT_LEN);
    expect(packed.length).toBe(5293);

    expect(bytesToHex(packed.slice(0, 1952))).toBe(bytesToHex(kp.publicKey));
    expect(bytesToHex(packed.slice(1952, 5261))).toBe(bytesToHex(sig));
    expect(bytesToHex(packed.slice(5261, 5293))).toBe(digest);

    const hexCalldata = encodePrecompileCalldata(kp.publicKey, sig, digest);
    expect(hexCalldata.length).toBe(2 + 5293 * 2);
  });

  it("produces attestation digests byte-for-byte identical to PQAttestationGuard.sol and signs/verifies cleanly", () => {
    const kp = generateMLDSA65Keypair(new Uint8Array(32).fill(42));
    const att = {
      caller: "0x1111111111111111111111111111111111111111" as const,
      target: "0x2222222222222222222222222222222222222222" as const,
      callDataHash: keccak256(toBytes("protectedWithdraw(1000)")),
      verdict: "SAFE" as const,
      expiry: 1_800_000_000n,
      nonce: 1n,
      chainId: 196n,
      signerPkHash: kp.pkHash,
    };

    const manualSolidityDigest = keccak256(
      encodeAbiParameters(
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
          AttestationVerdictCode.SAFE,
          att.expiry,
          att.nonce,
          att.signerPkHash,
        ]
      )
    );

    expect(computeAttestationDigest(att)).toBe(manualSolidityDigest);

    const signed = signAttestation(att, kp.secretKey, kp.publicKey);
    expect(signed.digest).toBe(manualSolidityDigest);
    expect(signed.precompileInput.length).toBe(5293);
    expect(verifyAttestation(signed)).toBe(true);

    // Reject if attestation verdict is mutated after signing
    const tampered = {
      ...signed,
      attestation: { ...signed.attestation, verdict: AttestationVerdictCode.DANGER },
    };
    expect(verifyAttestation(tampered)).toBe(false);
  });

  it("computes account guardian digests and packs 5326-byte UserOp guardian bundle", () => {
    const kp = generateMLDSA65Keypair(new Uint8Array(32).fill(99));
    expect(computePkHash(kp.publicKey)).toBe(kp.pkHash);

    const userOpHash = keccak256(toBytes("userop-1"));
    const gUserOpDigest = computeGuardianUserOpDigest(
      196n,
      "0x3333333333333333333333333333333333333333",
      userOpHash
    );
    const gSig = signMLDSA65(kp.secretKey, gUserOpDigest);
    expect(verifyMLDSA65(kp.publicKey, gSig, gUserOpDigest)).toBe(true);

    const dummyEcdsa = new Uint8Array(65).fill(1);
    const packed = packGuardianUserOpSignature(dummyEcdsa, kp.publicKey, gSig);
    expect(packed.length).toBe(2 + (65 + 1952 + 3309) * 2);

    const directDigest = computeDirectExecDigest({
      chainId: 196n,
      account: "0x3333333333333333333333333333333333333333",
      target: "0x4444444444444444444444444444444444444444",
      value: 1000n,
      data: "0x",
      nonce: 0n,
      deadline: 1_900_000_000n,
    });
    const gDirect = computeGuardianDirectDigest(
      196n,
      "0x3333333333333333333333333333333333333333",
      directDigest
    );
    expect(gDirect).toMatch(/^0x[0-9a-f]{64}$/);
  });
});
