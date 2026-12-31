import { decodeFunctionData, formatEther, isHex, parseAbi } from "viem";
import type {
  DomainCheckResult,
  PersonalSignInput,
  RiskAssessment,
  RiskVerdict,
  TransactionInput,
  TypedDataInput,
} from "./types.js";

export const DEFAULT_MAX_SAFE_VALUE_WEI = 100_000_000_000_000_000n; // 0.1 OKB / ETH
export const HIGH_VALUE_DANGER_WEI = 1_000_000_000_000_000_000n; // 1.0 OKB / ETH
const UNLIMITED_ALLOWANCE_THRESHOLD = 1n << 250n;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

const KNOWN_WEB3_DOMAINS: ReadonlyArray<{ domain: string; brand: string }> = [
  { domain: "okx.com", brand: "okx" },
  { domain: "xlayer.tech", brand: "xlayer" },
  { domain: "uniswap.org", brand: "uniswap" },
  { domain: "pump.fun", brand: "pump" },
  { domain: "opensea.io", brand: "opensea" },
  { domain: "metamask.io", brand: "metamask" },
  { domain: "aave.com", brand: "aave" },
  { domain: "lido.fi", brand: "lido" },
  { domain: "pancakeswap.finance", brand: "pancakeswap" },
  { domain: "blur.io", brand: "blur" },
  { domain: "revoke.cash", brand: "revoke" },
  { domain: "etherscan.io", brand: "etherscan" },
  { domain: "oklink.com", brand: "oklink" },
  { domain: "1inch.io", brand: "1inch" },
  { domain: "curve.fi", brand: "curve" },
  { domain: "rabby.io", brand: "rabby" },
  { domain: "phantom.app", brand: "phantom" },
  { domain: "safe.global", brand: "safe" },
  { domain: "coinbase.com", brand: "coinbase" },
  { domain: "binance.com", brand: "binance" },
];

const SUSPICIOUS_TLDS = new Set([
  "xyz",
  "top",
  "click",
  "loan",
  "zip",
  "mov",
  "gq",
  "tk",
  "ml",
  "cf",
  "ga",
  "work",
  "support",
  "buzz",
  "icu",
  "monster",
  "quest",
]);

const PHISHING_DOMAIN_KEYWORDS = [
  "airdrop",
  "claim",
  "reward",
  "verify",
  "sync",
  "connect",
  "wallet",
  "mint",
  "bonus",
  "support",
  "migrate",
  "rectify",
];

// Confusable Unicode characters commonly used in Cyrillic/Greek/Latin IDN homograph attacks.
const CONFUSABLE_MAP: Record<string, string> = {
  "\u0430": "a", // Cyrillic а
  "\u0435": "e", // Cyrillic е
  "\u043e": "o", // Cyrillic о
  "\u0440": "p", // Cyrillic р
  "\u0441": "c", // Cyrillic с
  "\u0443": "y", // Cyrillic у
  "\u0445": "x", // Cyrillic х
  "\u0456": "i", // Cyrillic і
  "\u0458": "j", // Cyrillic ј
  "\u0455": "s", // Cyrillic ѕ
  "\u04bb": "h", // Cyrillic һ
  "\u043a": "k", // Cyrillic к
  "\u043c": "m", // Cyrillic м
  "\u043d": "h", // Cyrillic н
  "\u0442": "t", // Cyrillic т
  "\u03b1": "a", // Greek α
  "\u03b5": "e", // Greek ε
  "\u03b9": "i", // Greek ι
  "\u03ba": "k", // Greek κ
  "\u03bd": "v", // Greek ν
  "\u03bf": "o", // Greek ο
  "\u03c1": "p", // Greek ρ
  "\u03c5": "u", // Greek υ
  "\u03c7": "x", // Greek χ
  "\u0131": "i", // Turkish dotless ı
  "\u200b": "", // zero-width space
  "\u200c": "",
  "\u200d": "",
  "\ufeff": "",
};

const COMMON_TX_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
  "function increaseAllowance(address spender, uint256 addedValue) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function safeTransferFrom(address from, address to, uint256 tokenId)",
  "function safeTransferFrom(address from, address to, uint256 tokenId, bytes data)",
  "function setApprovalForAll(address operator, bool approved)",
  "function permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)",
  "function permit(address holder, address spender, uint256 nonce, uint256 expiry, bool allowed, uint8 v, bytes32 r, bytes32 s)",
  "function upgradeTo(address newImplementation)",
  "function upgradeToAndCall(address newImplementation, bytes data)",
  "function transferOwnership(address newOwner)",
]);

const PERMIT2_SELECTORS = new Set(["0x2b67b570", "0x2a2d80d1"]);
const DRAINER_BAIT_SELECTORS: Record<string, string> = {
  "0x5fba79f5": "securityUpdate()",
  "0x379607f5": "claim(uint256)",
  "0x4e71d92d": "claim()",
  "0xba807864": "SecurityUpdate()",
  "0x7259417e": "ClaimRewards()",
};

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

function extractRawHostname(origin: string): string {
  const trimmed = origin.trim();
  if (!trimmed) return "";
  // Extract host directly before URL punycode conversion so Unicode homoglyphs remain visible.
  const withoutScheme = trimmed.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "");
  const authority = withoutScheme.split(/[/?#]/)[0] ?? "";
  const hostNoUser = authority.includes("@") ? authority.slice(authority.lastIndexOf("@") + 1) : authority;
  return hostNoUser.replace(/:\d+$/, "").toLowerCase();
}

function getRegistrableDomain(hostname: string): string {
  const parts = hostname.split(".").filter(Boolean);
  if (parts.length <= 2) return hostname;
  return `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
}

function normalizeConfusables(input: string): string {
  let out = "";
  for (const ch of input) {
    out += ch in CONFUSABLE_MAP ? CONFUSABLE_MAP[ch] : ch;
  }
  return out;
}

function hasNonAscii(input: string): boolean {
  for (let i = 0; i < input.length; i++) {
    if (input.charCodeAt(i) > 0x7f) return true;
  }
  return false;
}

/**
 * Evaluates a dApp origin/hostname for punycode, Unicode homoglyphs, typosquatting,
 * brand impersonation, and suspicious TLDs.
 */
export function checkDomain(origin?: string): DomainCheckResult {
  if (!origin || !origin.trim()) {
    return {
      hostname: "",
      verdict: "CAUTION",
      score: 25,
      isOfficial: false,
      reasons: ["MISSING_ORIGIN: Request has no verifiable website origin."],
    };
  }

  const rawHost = extractRawHostname(origin);
  if (!rawHost) {
    return {
      hostname: "",
      verdict: "CAUTION",
      score: 30,
      isOfficial: false,
      reasons: ["INVALID_ORIGIN: Unable to parse dApp hostname."],
    };
  }

  if (rawHost === "localhost" || rawHost === "127.0.0.1" || rawHost === "::1") {
    return {
      hostname: rawHost,
      verdict: "SAFE",
      score: 5,
      isOfficial: false,
      reasons: [],
    };
  }

  const reasons: string[] = [];
  let score = 0;
  let matchedBrand: string | undefined;

  // 1. Punycode detection (explicit xn-- label or URL-converted IDN)
  let urlHostname = rawHost;
  try {
    urlHostname = new URL(origin.includes("://") ? origin : `https://${origin}`).hostname.toLowerCase();
  } catch {
    // Keep rawHost
  }

  const hasPunycode =
    rawHost.split(".").some((label) => label.startsWith("xn--")) ||
    urlHostname.split(".").some((label) => label.startsWith("xn--"));

  if (hasNonAscii(rawHost)) {
    score = Math.max(score, 90);
    reasons.push(`UNICODE_HOMOGLYPH_DOMAIN: Hostname "${rawHost}" contains non-ASCII/homoglyph characters.`);
  }
  if (hasPunycode) {
    score = Math.max(score, 90);
    reasons.push(`PUNYCODE_HOMOGRAPH_DOMAIN: Hostname uses punycode ("${urlHostname}"), often used to spoof Web3 brands.`);
  }

  const normalizedHost = normalizeConfusables(rawHost);
  const registrable = getRegistrableDomain(normalizedHost);
  const tld = registrable.split(".").pop() ?? "";

  // 2. Official allowlist check (only if ASCII and non-punycode)
  if (!hasNonAscii(rawHost) && !hasPunycode) {
    for (const entry of KNOWN_WEB3_DOMAINS) {
      if (normalizedHost === entry.domain || normalizedHost.endsWith(`.${entry.domain}`)) {
        return {
          hostname: rawHost,
          verdict: "SAFE",
          score: 0,
          isOfficial: true,
          matchedBrand: entry.brand,
          reasons: [],
        };
      }
    }
  } else {
    // Check if normalized homoglyph spoofs a known domain
    for (const entry of KNOWN_WEB3_DOMAINS) {
      if (registrable === entry.domain || levenshtein(registrable, entry.domain) <= 2) {
        matchedBrand = entry.brand;
        score = Math.max(score, 95);
        reasons.push(`HOMOGLYPH_SPOOFING: Impersonates official domain "${entry.domain}".`);
        break;
      }
    }
  }

  // 3. Typosquatting check (Levenshtein distance <= 2 on registrable domain or brand SLD)
  const sld = registrable.split(".")[0] ?? "";
  for (const entry of KNOWN_WEB3_DOMAINS) {
    const officialSld = entry.domain.split(".")[0] ?? "";
    const fullDist = levenshtein(registrable, entry.domain);
    const sldDist = levenshtein(sld, officialSld);
    if (fullDist > 0 && fullDist <= 2) {
      matchedBrand = entry.brand;
      score = Math.max(score, 85);
      reasons.push(`TYPOSQUAT_DOMAIN: "${registrable}" is visually similar to "${entry.domain}" (edit distance ${fullDist}).`);
      break;
    }
    if (officialSld.length >= 4 && sldDist > 0 && sldDist <= 1 && registrable !== entry.domain) {
      matchedBrand = entry.brand;
      score = Math.max(score, 82);
      reasons.push(`TYPOSQUAT_DOMAIN: "${registrable}" closely mimics "${entry.domain}".`);
      break;
    }
  }

  // 4. Brand impersonation inside unofficial hostname/subdomain (e.g., okx-xlayer.xyz, app-uniswap.com, uniswap.org.evil.com)
  for (const entry of KNOWN_WEB3_DOMAINS) {
    const brandRegex = new RegExp(`(^|[.-])${entry.brand}([.-]|$)`, "i");
    const compactBrand = entry.brand.length >= 4 && normalizedHost.includes(entry.brand);
    if ((brandRegex.test(normalizedHost) || compactBrand) && registrable !== entry.domain) {
      matchedBrand = entry.brand;
      score = Math.max(score, 85);
      reasons.push(`BRAND_IMPERSONATION_DOMAIN: Hostname "${rawHost}" references "${entry.brand}" outside "${entry.domain}".`);
      break;
    }
  }

  // 5. Suspicious TLD & phishing keywords
  const hasPhishingKeyword = PHISHING_DOMAIN_KEYWORDS.some((kw) => normalizedHost.includes(kw));
  if (SUSPICIOUS_TLDS.has(tld)) {
    score = Math.max(score, hasPhishingKeyword ? 75 : 40);
    reasons.push(`SUSPICIOUS_TLD: Domain uses high-abuse TLD ".${tld}".`);
  }
  if (hasPhishingKeyword && !matchedBrand) {
    score = Math.max(score, 55);
    reasons.push("PHISHING_KEYWORD_DOMAIN: Domain contains common wallet-drainer keywords.");
  }

  const verdict: RiskVerdict = score >= 70 ? "DANGER" : score >= 30 ? "CAUTION" : "SAFE";
  return {
    hostname: rawHost,
    verdict,
    score,
    isOfficial: false,
    matchedBrand,
    reasons,
  };
}

function parseWei(value?: bigint | string | number): bigint {
  if (value === undefined || value === null || value === "") return 0n;
  if (typeof value === "bigint") return value;
  if (typeof value === "number") return BigInt(Math.max(0, Math.floor(value)));
  const trimmed = value.trim();
  if (trimmed === "0x" || trimmed === "0x0") return 0n;
  return BigInt(trimmed);
}

function lookupKnownContract(
  to: string,
  knownContracts?: Record<string, string> | string[]
): { known: boolean; label?: string } {
  if (!knownContracts) return { known: false };
  const target = to.toLowerCase();
  if (Array.isArray(knownContracts)) {
    const found = knownContracts.some((addr) => addr.toLowerCase() === target);
    return { known: found };
  }
  for (const [addr, label] of Object.entries(knownContracts)) {
    if (addr.toLowerCase() === target) {
      return { known: true, label };
    }
  }
  return { known: false };
}

function verdictFromScore(score: number): RiskVerdict {
  if (score >= 70) return "DANGER";
  if (score >= 30) return "CAUTION";
  return "SAFE";
}

/**
 * Analyzes an Ethereum/X Layer transaction (`eth_sendTransaction`) and returns a plain-English
 * verdict plus whether an ML-DSA-65 guardian co-signature is required.
 */
export function analyzeTransaction(input: TransactionInput): RiskAssessment {
  const reasons: string[] = [];
  let score = 0;
  let requiresGuardian = false;
  let decodedAction: string | undefined;

  const maxSafeValue = input.maxSafeValueWei ?? DEFAULT_MAX_SAFE_VALUE_WEI;
  const valueWei = parseWei(input.value);
  const dataHex = (input.data ?? "0x").trim();
  const hasCalldata = dataHex.length > 2 && dataHex !== "0x";

  // 1. Origin / Domain inspection
  if (input.origin !== undefined) {
    const domainCheck = checkDomain(input.origin);
    if (domainCheck.verdict === "DANGER") {
      score = Math.max(score, domainCheck.score);
      requiresGuardian = true;
      reasons.push(...domainCheck.reasons);
    } else if (domainCheck.verdict === "CAUTION") {
      score = Math.max(score, domainCheck.score);
      requiresGuardian = true;
      reasons.push(...domainCheck.reasons);
    }
  }

  // 2. Target address check
  const to = input.to?.trim() ?? "";
  if (!to || to.toLowerCase() === ZERO_ADDRESS) {
    score = Math.max(score, 85);
    requiresGuardian = true;
    decodedAction = !to ? "Contract Deployment" : "Zero Address Call";
    reasons.push("ZERO_ADDRESS_OR_DEPLOY: Transaction targets address(0) or deploys raw bytecode.");
  }

  // 3. Native value threshold check
  if (valueWei > maxSafeValue) {
    const valueScore = valueWei >= HIGH_VALUE_DANGER_WEI ? 72 : 45;
    score = Math.max(score, valueScore);
    requiresGuardian = true;
    reasons.push(
      `HIGH_NATIVE_VALUE: Sending ${formatEther(valueWei)} OKB exceeds safe threshold (${formatEther(maxSafeValue)} OKB).`
    );
  }

  const { known: isKnownTarget, label: targetLabel } = to
    ? lookupKnownContract(to, input.knownContracts)
    : { known: false, label: undefined };

  // 4. Plain native transfer fast path
  if (!hasCalldata) {
    decodedAction = decodedAction ?? `Native Transfer (${formatEther(valueWei)} OKB)`;
    const verdict = verdictFromScore(score);
    return {
      verdict,
      score: Math.min(100, score),
      headline:
        verdict === "SAFE"
          ? `Low-risk transfer of ${formatEther(valueWei)} OKB`
          : verdict === "CAUTION"
            ? `Review transfer of ${formatEther(valueWei)} OKB`
            : "High-risk native transfer blocked without PQ Guardian",
      plainExplanation:
        verdict === "SAFE"
          ? `Sending ${formatEther(valueWei)} OKB with no contract calldata is within your safe threshold and can proceed with ECDSA.`
          : `This transfer triggered ${reasons.length} risk signal(s) and requires ML-DSA-65 Guardian approval.`,
      reasons,
      requiresGuardian,
      decodedAction,
    };
  }

  // 5. Contract calldata decoding
  if (!isHex(dataHex) || dataHex.length < 10) {
    score = Math.max(score, 75);
    requiresGuardian = true;
    decodedAction = "Malformed Calldata";
    reasons.push("MALFORMED_CALLDATA: Calldata is invalid hex or shorter than a 4-byte function selector.");
  } else {
    const selector = dataHex.slice(0, 10).toLowerCase();

    if (PERMIT2_SELECTORS.has(selector)) {
      score = Math.max(score, 85);
      requiresGuardian = true;
      decodedAction = selector === "0x2a2d80d1" ? "Permit2 Batch Approval" : "Permit2 Single Approval";
      reasons.push("PERMIT2_CALL: Grants token spending rights via Uniswap Permit2.");
    } else if (selector in DRAINER_BAIT_SELECTORS) {
      score = Math.max(score, 90);
      requiresGuardian = true;
      decodedAction = `Suspicious Drainer Call: ${DRAINER_BAIT_SELECTORS[selector]}`;
      reasons.push(
        `DRAINER_PATTERN: Function "${DRAINER_BAIT_SELECTORS[selector]}" is frequently used by wallet drainers.`
      );
    } else {
      try {
        const decoded = decodeFunctionData({ abi: COMMON_TX_ABI, data: dataHex });
        switch (decoded.functionName) {
          case "approve": {
            const [spender, amount] = decoded.args;
            if (amount === 0n) {
              decodedAction = `Revoke ERC-20 Approval for ${spender}`;
            } else if (amount >= UNLIMITED_ALLOWANCE_THRESHOLD) {
              score = Math.max(score, 88);
              requiresGuardian = true;
              decodedAction = `Unlimited ERC-20 Approval to ${spender}`;
              reasons.push(
                `UNLIMITED_ERC20_APPROVAL: Grants ${spender} unlimited permission to spend your tokens.`
              );
            } else {
              score = Math.max(score, 55);
              requiresGuardian = true;
              decodedAction = `ERC-20 Approve (${amount.toString()}) to ${spender}`;
              reasons.push(`ERC20_APPROVAL: Grants ${spender} allowance to spend tokens on your behalf.`);
            }
            break;
          }
          case "increaseAllowance": {
            const [spender, addedValue] = decoded.args;
            score = Math.max(score, addedValue >= UNLIMITED_ALLOWANCE_THRESHOLD ? 88 : 65);
            requiresGuardian = true;
            decodedAction = `ERC-20 Increase Allowance (${addedValue.toString()}) for ${spender}`;
            reasons.push(`INCREASE_ALLOWANCE: Increases token spending allowance for ${spender}.`);
            break;
          }
          case "setApprovalForAll": {
            const [operator, approved] = decoded.args;
            if (approved) {
              score = Math.max(score, 92);
              requiresGuardian = true;
              decodedAction = `NFT SetApprovalForAll(true) to ${operator}`;
              reasons.push(
                `NFT_SET_APPROVAL_FOR_ALL: Grants ${operator} full control to transfer ALL NFTs in this collection.`
              );
            } else {
              decodedAction = `Revoke NFT Operator Approval for ${operator}`;
            }
            break;
          }
          case "transfer": {
            const [recipient, amount] = decoded.args;
            decodedAction = `ERC-20 Transfer (${amount.toString()}) to ${recipient}`;
            if (!isKnownTarget) {
              score = Math.max(score, 40);
              requiresGuardian = true;
            }
            break;
          }
          case "transferFrom":
          case "safeTransferFrom": {
            score = Math.max(score, 65);
            requiresGuardian = true;
            decodedAction = `${decoded.functionName} Asset Transfer`;
            reasons.push("TRANSFER_FROM_CALL: Direct transferFrom / safeTransferFrom asset movement.");
            break;
          }
          case "permit": {
            score = Math.max(score, 85);
            requiresGuardian = true;
            decodedAction = "On-Chain Token Permit";
            reasons.push("PERMIT_CALL: Submits a token permit granting spending allowance.");
            break;
          }
          case "upgradeTo":
          case "upgradeToAndCall": {
            score = Math.max(score, 95);
            requiresGuardian = true;
            decodedAction = `Proxy Upgrade (${decoded.functionName})`;
            reasons.push("CONTRACT_UPGRADE: Replaces contract implementation logic (high-privilege operation).");
            break;
          }
          case "transferOwnership": {
            score = Math.max(score, 95);
            requiresGuardian = true;
            decodedAction = "Transfer Contract Ownership";
            reasons.push("OWNERSHIP_TRANSFER: Permanently transfers administrative ownership.");
            break;
          }
        }
      } catch {
        score = Math.max(score, 50);
        requiresGuardian = true;
        decodedAction = `Unknown Contract Call (${selector})`;
        reasons.push(`UNKNOWN_SELECTOR: Unrecognized function selector ${selector}.`);
      }
    }
  }

  // 6. Target contract trust & verification heuristics
  if (to && to.toLowerCase() !== ZERO_ADDRESS && !isKnownTarget) {
    score = Math.max(score, 40);
    requiresGuardian = true;
    reasons.push("UNKNOWN_CONTRACT: Target contract is not on your trusted allowlist.");
  }

  if (input.isVerified === false) {
    score = Math.min(100, Math.max(score + 20, 65));
    requiresGuardian = true;
    reasons.push("UNVERIFIED_CONTRACT: Target contract source code is unverified on-chain.");
  }

  if (input.contractAgeDays !== undefined && input.contractAgeDays < 7) {
    score = Math.min(100, Math.max(score + 15, 55));
    requiresGuardian = true;
    reasons.push(
      `NEWLY_DEPLOYED_CONTRACT: Target contract is only ${input.contractAgeDays} day(s) old.`
    );
  }

  // Escalate if multiple independent high-risk indicators combine
  if (input.isVerified === false && input.contractAgeDays !== undefined && input.contractAgeDays < 7) {
    score = Math.max(score, 78);
  }

  const verdict = verdictFromScore(score);
  if (verdict !== "SAFE") {
    requiresGuardian = true;
  }

  const targetDesc = targetLabel ? `${targetLabel} (${to})` : to || "unknown target";
  const headline =
    verdict === "DANGER"
      ? `DANGER: ${decodedAction ?? "High-risk contract interaction"}`
      : verdict === "CAUTION"
        ? `CAUTION: ${decodedAction ?? "Contract interaction requires review"}`
        : `Safe call: ${decodedAction ?? "Trusted contract interaction"}`;

  const plainExplanation =
    verdict === "SAFE"
      ? `${decodedAction ?? "Contract call"} on trusted contract ${targetDesc} passed all security checks.`
      : `${decodedAction ?? "Transaction"} targeting ${targetDesc} triggered ${reasons.length} risk flag(s). ML-DSA-65 Guardian co-signature is required.`;

  return {
    verdict,
    score: Math.min(100, score),
    headline,
    plainExplanation,
    reasons,
    requiresGuardian,
    decodedAction,
  };
}

function parseBigIntSafe(v: unknown): bigint | null {
  try {
    if (typeof v === "bigint") return v;
    if (typeof v === "number" && Number.isFinite(v)) return BigInt(Math.floor(v));
    if (typeof v === "string" && v.trim() !== "") return BigInt(v.trim());
    return null;
  } catch {
    return null;
  }
}

/**
 * Analyzes EIP-712 typed data signing requests (`eth_signTypedData*`) for EIP-2612 Permit,
 * Uniswap Permit2 (Single & Batch), Seaport/NFT orders, and blind/malformed payloads.
 */
export function analyzeTypedData(input: TypedDataInput): RiskAssessment {
  const reasons: string[] = [];
  let score = 0;
  let requiresGuardian = false;
  let decodedAction: string | undefined;

  if (input.origin !== undefined) {
    const domainCheck = checkDomain(input.origin);
    if (domainCheck.verdict !== "SAFE") {
      score = Math.max(score, domainCheck.score);
      requiresGuardian = true;
      reasons.push(...domainCheck.reasons);
    }
  }

  let parsed: Record<string, unknown>;
  try {
    parsed =
      typeof input.typedData === "string"
        ? (JSON.parse(input.typedData) as Record<string, unknown>)
        : input.typedData;
  } catch {
    return {
      verdict: "DANGER",
      score: 90,
      headline: "DANGER: Malformed EIP-712 Typed Data",
      plainExplanation: "The typed data payload is not valid JSON and cannot be safely inspected.",
      reasons: [...reasons, "MALFORMED_TYPED_DATA: Cannot parse EIP-712 JSON payload."],
      requiresGuardian: true,
      decodedAction: "Malformed Typed Data",
    };
  }

  if (!parsed || typeof parsed !== "object" || !parsed.primaryType || !parsed.message || !parsed.types) {
    return {
      verdict: "DANGER",
      score: 85,
      headline: "DANGER: Blind or Incomplete Typed Data",
      plainExplanation: "The signature request omits required EIP-712 fields (types, primaryType, or message).",
      reasons: [...reasons, "BLIND_TYPED_DATA: Missing EIP-712 structural fields."],
      requiresGuardian: true,
      decodedAction: "Blind Typed Data",
    };
  }

  const primaryType = String(parsed.primaryType);
  const message = parsed.message as Record<string, unknown>;
  const domain = (parsed.domain ?? {}) as Record<string, unknown>;
  const domainName = String(domain.name ?? "");

  // 1. Uniswap Permit2 (PermitSingle / PermitBatch / PermitTransferFrom / PermitBatchTransferFrom)
  if (
    primaryType === "PermitSingle" ||
    primaryType === "PermitBatch" ||
    primaryType === "PermitTransferFrom" ||
    primaryType === "PermitBatchTransferFrom" ||
    primaryType === "PermitWitnessTransferFrom" ||
    primaryType === "PermitBatchWitnessTransferFrom" ||
    domainName.toLowerCase() === "permit2"
  ) {
    const isBatch = primaryType.includes("Batch") || Array.isArray(message.details) || Array.isArray(message.permitted);
    const spender = String(message.spender ?? "unknown spender");
    score = Math.max(score, isBatch ? 95 : 85);
    requiresGuardian = true;
    decodedAction = isBatch ? `Permit2 Batch Approval to ${spender}` : `Permit2 Approval (${primaryType}) to ${spender}`;
    reasons.push(
      isBatch
        ? `PERMIT2_BATCH_SIGNATURE: Off-chain signature authorizes ${spender} to spend MULTIPLE tokens in one click.`
        : `PERMIT2_SIGNATURE: Off-chain signature grants ${spender} Permit2 token spending rights.`
    );
  }
  // 2. EIP-2612 Permit
  else if (
    primaryType === "Permit" ||
    ("spender" in message && ("value" in message || "allowed" in message))
  ) {
    const spender = String(message.spender ?? "unknown spender");
    const val = parseBigIntSafe(message.value);
    const isUnlimited = (val !== null && val >= UNLIMITED_ALLOWANCE_THRESHOLD) || message.allowed === true;
    score = Math.max(score, isUnlimited ? 92 : 78);
    requiresGuardian = true;
    decodedAction = isUnlimited ? `Unlimited EIP-2612 Permit to ${spender}` : `EIP-2612 Permit to ${spender}`;
    reasons.push(
      isUnlimited
        ? `EIP2612_UNLIMITED_PERMIT: Gasless signature grants ${spender} UNLIMITED token spending power.`
        : `EIP2612_PERMIT: Gasless signature grants ${spender} permission to spend your tokens.`
    );
  }
  // 3. Seaport / NFT Marketplace Orders
  else if (
    primaryType === "OrderComponents" ||
    primaryType === "BulkOrder" ||
    primaryType === "Order" ||
    primaryType === "MakerOrder" ||
    domainName.toLowerCase().includes("seaport") ||
    ("offer" in message && "consideration" in message)
  ) {
    const offer = Array.isArray(message.offer) ? message.offer : [];
    const consideration = Array.isArray(message.consideration) ? message.consideration : [];
    const zeroConsideration =
      consideration.length === 0 ||
      consideration.every((c) => {
        const item = c as Record<string, unknown>;
        const startAmt = parseBigIntSafe(item.startAmount ?? item.amount ?? 0);
        return startAmt === null || startAmt === 0n;
      });

    score = Math.max(score, zeroConsideration ? 96 : 75);
    requiresGuardian = true;
    decodedAction = zeroConsideration ? "Zero-Value Seaport NFT Listing (Drainer)" : `NFT Marketplace Order (${primaryType})`;
    reasons.push(
      zeroConsideration
        ? `SEAPORT_ZERO_VALUE_DRAIN: Order transfers ${offer.length || "your"} asset(s) for ZERO consideration.`
        : `NFT_ORDER_SIGNATURE: Signs an off-chain marketplace order (${primaryType}) that can transfer your assets.`
    );
  }
  // 4. Generic approval/delegation/setApproval fields
  else if ("operator" in message || "spender" in message || "delegatee" in message) {
    score = Math.max(score, 72);
    requiresGuardian = true;
    decodedAction = `Delegation / Approval Typed Data (${primaryType})`;
    reasons.push(`SENSITIVE_TYPED_DATA: "${primaryType}" references spender/operator/delegatee permissions.`);
  } else {
    decodedAction = `EIP-712 Signature (${primaryType})`;
    if (score === 0) {
      score = 15;
    }
  }

  const verdict = verdictFromScore(score);
  if (verdict !== "SAFE") {
    requiresGuardian = true;
  }

  return {
    verdict,
    score: Math.min(100, score),
    headline:
      verdict === "DANGER"
        ? `DANGER: ${decodedAction}`
        : verdict === "CAUTION"
          ? `CAUTION: ${decodedAction}`
          : `Safe typed-data signature (${primaryType})`,
    plainExplanation:
      verdict === "SAFE"
        ? `Typed data "${primaryType}" contains no token approval, Permit, or NFT transfer rights.`
        : `${decodedAction} can authorize off-chain asset movement without an on-chain transaction. Review carefully and require PQ Guardian verification.`,
    reasons,
    requiresGuardian,
    decodedAction,
  };
}

const PHISHING_MESSAGE_PATTERNS: ReadonlyArray<{ regex: RegExp; tag: string }> = [
  { regex: /claim\s+(your\s+)?(airdrop|reward|bonus|tokens)/i, tag: "PHISHING_CLAIM_LURE" },
  { regex: /(verify|sync|synchronize|validate|rectify)\s+(your\s+)?wallet/i, tag: "PHISHING_WALLET_SYNC" },
  { regex: /(seed\s*phrase|recovery\s*phrase|private\s*key|secret\s*key)/i, tag: "PHISHING_SECRET_REQUEST" },
  { regex: /security\s+update|emergency\s+migration|account\s+suspended/i, tag: "PHISHING_URGENCY_LURE" },
  { regex: /approve\s+all|unlimited\s+allowance|grant\s+full\s+access/i, tag: "PHISHING_APPROVAL_LURE" },
];

function decodePossibleHexMessage(message: string): { text: string; isRaw32ByteHash: boolean } {
  const trimmed = message.trim();
  if (/^0x[0-9a-fA-F]{64}$/.test(trimmed)) {
    return { text: trimmed, isRaw32ByteHash: true };
  }
  if (/^0x[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0) {
    try {
      const bytes = new Uint8Array((trimmed.length - 2) / 2);
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(trimmed.slice(2 + i * 2, 4 + i * 2), 16);
      }
      const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      // Treat as text only if mostly printable
      if (/^[\x09\x0a\x0d\x20-\x7e\u00a0-\uffff]+$/.test(decoded)) {
        return { text: decoded, isRaw32ByteHash: false };
      }
    } catch {
      // Binary/non-UTF8 hex payload
    }
  }
  return { text: trimmed, isRaw32ByteHash: false };
}

/**
 * Analyzes `personal_sign` and legacy `eth_sign` requests for blind hash signing,
 * phishing text patterns, SIWE domain mismatches, and malicious origins.
 */
export function analyzePersonalSign(input: PersonalSignInput): RiskAssessment {
  const reasons: string[] = [];
  let score = 0;
  let requiresGuardian = false;
  const method = (input.method ?? "personal_sign").toLowerCase();

  // 1. Legacy eth_sign is ALWAYS DANGER (allows signing arbitrary transaction/UserOp hashes!)
  if (method === "eth_sign") {
    score = 98;
    requiresGuardian = true;
    reasons.push(
      "LEGACY_ETH_SIGN_BLIND_HASH: eth_sign signs raw unprefixed hashes and can be abused to sign arbitrary transactions or steal funds."
    );
  }

  // 2. Origin check
  let originHost = "";
  if (input.origin !== undefined) {
    const domainCheck = checkDomain(input.origin);
    originHost = domainCheck.hostname;
    if (domainCheck.verdict !== "SAFE") {
      score = Math.max(score, domainCheck.score);
      requiresGuardian = true;
      reasons.push(...domainCheck.reasons);
    }
  }

  // 3. Message content inspection
  const { text, isRaw32ByteHash } = decodePossibleHexMessage(input.message ?? "");

  if (isRaw32ByteHash) {
    score = Math.max(score, 85);
    requiresGuardian = true;
    reasons.push(
      "BLIND_32BYTE_HASH_SIGNING: Message is an opaque 32-byte hex hash; you cannot verify what you are authorizing."
    );
  } else if (/^0x[0-9a-fA-F]{16,}$/.test(text)) {
    score = Math.max(score, 70);
    requiresGuardian = true;
    reasons.push("OPAQUE_HEX_MESSAGE: Message is non-human-readable binary hex data.");
  }

  for (const pattern of PHISHING_MESSAGE_PATTERNS) {
    if (pattern.regex.test(text)) {
      score = Math.max(score, 82);
      requiresGuardian = true;
      reasons.push(`${pattern.tag}: Message text matches known phishing/drainer wording.`);
    }
  }

  // 4. EIP-4361 Sign-In With Ethereum (SIWE) domain spoofing check
  const siweMatch = text.match(/^([^\s]+)\s+wants you to sign in with your Ethereum account:/i);
  if (siweMatch && originHost) {
    const claimedDomain = siweMatch[1].toLowerCase().replace(/:\d+$/, "");
    if (claimedDomain !== originHost && !originHost.endsWith(`.${claimedDomain}`)) {
      score = Math.max(score, 92);
      requiresGuardian = true;
      reasons.push(
        `SIWE_DOMAIN_MISMATCH: Message claims domain "${claimedDomain}" but request originated from "${originHost}".`
      );
    }
  }

  const verdict = verdictFromScore(score);
  if (verdict !== "SAFE") {
    requiresGuardian = true;
  }

  const decodedAction =
    method === "eth_sign"
      ? "Legacy Blind Hash Sign (eth_sign)"
      : isRaw32ByteHash
        ? "Opaque 32-byte Hash Sign"
        : "Personal Message Signature";

  return {
    verdict,
    score: Math.min(100, score),
    headline:
      verdict === "DANGER"
        ? `DANGER: ${decodedAction}`
        : verdict === "CAUTION"
          ? `CAUTION: Review ${decodedAction}`
          : "Safe message signature",
    plainExplanation:
      verdict === "SAFE"
        ? "Plain-text message signature with no detected phishing or blind-hash risks."
        : reasons[0] ?? "Signature request flagged as potentially unsafe.",
    reasons,
    requiresGuardian,
    decodedAction,
  };
}
