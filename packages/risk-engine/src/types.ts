import type { Address, Hex } from "viem";
export type { Address, Hex };

export type RiskVerdict = "SAFE" | "CAUTION" | "DANGER";

export interface RiskAssessment {
  verdict: RiskVerdict;
  score: number;
  headline: string;
  plainExplanation: string;
  reasons: string[];
  requiresGuardian: boolean;
  decodedAction?: string;
}

export interface DomainCheckResult {
  hostname: string;
  verdict: RiskVerdict;
  score: number;
  isOfficial: boolean;
  matchedBrand?: string;
  reasons: string[];
}

export interface TransactionInput {
  to?: string | null;
  value?: bigint | string | number;
  data?: string;
  origin?: string;
  knownContracts?: Record<string, string> | string[];
  contractAgeDays?: number;
  isVerified?: boolean;
  maxSafeValueWei?: bigint;
}

export interface TypedDataInput {
  typedData: string | Record<string, unknown>;
  origin?: string;
}

export interface PersonalSignInput {
  message: string;
  origin?: string;
  method?: "personal_sign" | "eth_sign" | string;
}

export enum AttestationVerdictCode {
  SAFE = 0,
  CAUTION = 1,
  DANGER = 2,
}

export interface RiskAttestationPayload {
  caller: Address;
  target: Address;
  callDataHash: Hex;
  verdict: RiskVerdict | AttestationVerdictCode;
  expiry: bigint;
  nonce: bigint;
  chainId: bigint;
  signerPkHash: Hex;
}

export interface SignedAttestation {
  attestation: {
    caller: Address;
    target: Address;
    callDataHash: Hex;
    verdict: AttestationVerdictCode;
    expiry: bigint;
    nonce: bigint;
    chainId: bigint;
    signerPkHash: Hex;
  };
  digest: Hex;
  signerPk: Uint8Array;
  signerSig: Uint8Array;
  signerPkHex: Hex;
  signerSigHex: Hex;
  precompileInput: Uint8Array;
}
