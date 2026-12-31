export type RiskVerdict = "SAFE" | "CAUTION" | "DANGER";

export type EnforcementMode =
  | "ECDSA_FAST_PATH"
  | "ECDSA_PLUS_MLDSA65"
  | "BLOCKED_HARD";

export interface SimulatorAssessment {
  verdict: RiskVerdict;
  score: number;
  headline: string;
  plainExplanation: string;
  reasons: string[];
  requiresGuardian: boolean;
  blocked: boolean;
  enforcement: EnforcementMode;
  decodedAction: string;
  hostname: string;
}

export type SimulatorActionType =
  | "native_transfer"
  | "unlimited_erc20_approve"
  | "limited_erc20_approve"
  | "permit2_signature"
  | "nft_approval_for_all"
  | "unverified_new_contract"
  | "legacy_eth_sign"
  | "plain_message_sign";

export interface SimulatorFormState {
  domain: string;
  okbAmount: string;
  actionType: SimulatorActionType;
  targetLabel?: string;
}

export interface SimulatorPreset {
  id: string;
  label: string;
  shortTag: RiskVerdict;
  state: SimulatorFormState;
}

export const DEFAULT_MAX_SAFE_OKB = 0.1;
export const HIGH_VALUE_DANGER_OKB = 1.0;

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

const CONFUSABLE_MAP: Record<string, string> = {
  "\u0430": "a",
  "\u0435": "e",
  "\u043e": "o",
  "\u0440": "p",
  "\u0441": "c",
  "\u0443": "y",
  "\u0445": "x",
  "\u0456": "i",
  "\u0458": "j",
  "\u0455": "s",
  "\u04bb": "h",
  "\u043a": "k",
  "\u043c": "m",
  "\u043d": "h",
  "\u0442": "t",
  "\u03b1": "a",
  "\u03b5": "e",
  "\u03b9": "i",
  "\u03ba": "k",
  "\u03bd": "v",
  "\u03bf": "o",
  "\u03c1": "p",
  "\u03c5": "u",
  "\u03c7": "x",
  "\u0131": "i",
  "\u200b": "",
  "\u200c": "",
  "\u200d": "",
  "\ufeff": "",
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
  const withoutScheme = trimmed.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, "");
  const authority = withoutScheme.split(/[/?#]/)[0] ?? "";
  const hostNoUser = authority.includes("@")
    ? authority.slice(authority.lastIndexOf("@") + 1)
    : authority;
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

export interface DomainEvaluation {
  hostname: string;
  verdict: RiskVerdict;
  score: number;
  isOfficial: boolean;
  reasons: string[];
}

/**
 * Mirrors `@quantumshield/risk-engine` checkDomain() rules:
 * punycode, Cyrillic/Greek Unicode homoglyphs, Levenshtein typosquatting (<= 2),
 * brand impersonation, suspicious TLDs, and phishing keywords.
 */
export function checkDomain(origin?: string): DomainEvaluation {
  if (!origin || !origin.trim()) {
    return {
      hostname: "",
      verdict: "CAUTION",
      score: 30,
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
      reasons: ["INVALID_ORIGIN: Unable to parse website hostname."],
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
    reasons.push(`UNICODE_HOMOGLYPH_DOMAIN: Hostname "${rawHost}" contains lookalike Unicode characters.`);
  }
  if (hasPunycode) {
    score = Math.max(score, 90);
    reasons.push(`PUNYCODE_HOMOGRAPH_DOMAIN: Hostname uses punycode ("${urlHostname}") often used to spoof Web3 brands.`);
  }

  const normalizedHost = normalizeConfusables(rawHost);
  const registrable = getRegistrableDomain(normalizedHost);
  const tld = registrable.split(".").pop() ?? "";

  if (!hasNonAscii(rawHost) && !hasPunycode) {
    for (const entry of KNOWN_WEB3_DOMAINS) {
      if (normalizedHost === entry.domain || normalizedHost.endsWith(`.${entry.domain}`)) {
        return {
          hostname: rawHost,
          verdict: "SAFE",
          score: 0,
          isOfficial: true,
          reasons: [],
        };
      }
    }
  } else {
    for (const entry of KNOWN_WEB3_DOMAINS) {
      if (registrable === entry.domain || levenshtein(registrable, entry.domain) <= 2) {
        matchedBrand = entry.brand;
        score = Math.max(score, 95);
        reasons.push(`HOMOGLYPH_SPOOFING: Impersonates official domain "${entry.domain}".`);
        break;
      }
    }
  }

  const sld = registrable.split(".")[0] ?? "";
  for (const entry of KNOWN_WEB3_DOMAINS) {
    const officialSld = entry.domain.split(".")[0] ?? "";
    const fullDist = levenshtein(registrable, entry.domain);
    const sldDist = levenshtein(sld, officialSld);
    if (fullDist > 0 && fullDist <= 2) {
      matchedBrand = entry.brand;
      score = Math.max(score, 85);
      reasons.push(`TYPOSQUAT_DOMAIN: "${registrable}" closely mimics "${entry.domain}" (edit distance ${fullDist}).`);
      break;
    }
    if (officialSld.length >= 4 && sldDist > 0 && sldDist <= 1 && registrable !== entry.domain) {
      matchedBrand = entry.brand;
      score = Math.max(score, 82);
      reasons.push(`TYPOSQUAT_DOMAIN: "${registrable}" mimics official domain "${entry.domain}".`);
      break;
    }
  }

  for (const entry of KNOWN_WEB3_DOMAINS) {
    const brandRegex = new RegExp(`(^|[.-])${entry.brand}([.-]|$)`, "i");
    const compactBrand = entry.brand.length >= 4 && normalizedHost.includes(entry.brand);
    if ((brandRegex.test(normalizedHost) || compactBrand) && registrable !== entry.domain) {
      matchedBrand = entry.brand;
      score = Math.max(score, 85);
      reasons.push(
        `BRAND_IMPERSONATION_DOMAIN: Hostname "${rawHost}" references "${entry.brand}" outside official "${entry.domain}".`
      );
      break;
    }
  }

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
    reasons,
  };
}

function verdictFromScore(score: number): RiskVerdict {
  if (score >= 70) return "DANGER";
  if (score >= 30) return "CAUTION";
  return "SAFE";
}

export const SIMULATOR_PRESETS: ReadonlyArray<SimulatorPreset> = [
  {
    id: "safe-send",
    label: "Safe: Send 0.05 OKB",
    shortTag: "SAFE",
    state: {
      domain: "https://xlayer.tech",
      okbAmount: "0.05",
      actionType: "native_transfer",
    },
  },
  {
    id: "danger-unlimited-usdt",
    label: "Danger: Unlimited USDT Approval",
    shortTag: "DANGER",
    state: {
      domain: "https://app.uniswap.org",
      okbAmount: "0",
      actionType: "unlimited_erc20_approve",
    },
  },
  {
    id: "danger-lookalike-permit2",
    label: "Danger: Lookalike Domain (okx-xlayer.xyz) + Permit2",
    shortTag: "DANGER",
    state: {
      domain: "https://okx-xlayer.xyz",
      okbAmount: "0",
      actionType: "permit2_signature",
    },
  },
  {
    id: "caution-unverified",
    label: "Caution: Unverified New Contract",
    shortTag: "CAUTION",
    state: {
      domain: "https://xlayer.tech",
      okbAmount: "0.02",
      actionType: "unverified_new_contract",
    },
  },
  {
    id: "danger-eth-sign",
    label: "Danger: Legacy eth_sign Blind Hash",
    shortTag: "DANGER",
    state: {
      domain: "https://claim-okb-bonus.xyz",
      okbAmount: "0",
      actionType: "legacy_eth_sign",
    },
  },
];

export const ACTION_OPTIONS: ReadonlyArray<{ value: SimulatorActionType; label: string }> = [
  { value: "native_transfer", label: "Native OKB Transfer (no calldata)" },
  { value: "unlimited_erc20_approve", label: "Unlimited USDT Approval (approve MAX_UINT256)" },
  { value: "limited_erc20_approve", label: "Limited ERC-20 Approval (100 USDT)" },
  { value: "permit2_signature", label: "Uniswap Permit2 Off-Chain Signature" },
  { value: "nft_approval_for_all", label: "NFT setApprovalForAll(operator, true)" },
  { value: "unverified_new_contract", label: "Unverified New Contract Interaction" },
  { value: "legacy_eth_sign", label: "Legacy eth_sign Blind 32-byte Hash" },
  { value: "plain_message_sign", label: "Plain-Text Login Message (personal_sign)" },
];

/**
 * Evaluates a user-configured scenario using the exact QuantumShield risk-engine rules.
 */
export function evaluateScenario(input: SimulatorFormState): SimulatorAssessment {
  const reasons: string[] = [];
  let score = 0;
  let requiresGuardian = false;
  let blocked = false;
  let decodedAction = "Native Transfer";

  const domainEval = checkDomain(input.domain);
  if (domainEval.verdict !== "SAFE") {
    score = Math.max(score, domainEval.score);
    requiresGuardian = true;
    reasons.push(...domainEval.reasons);
  }

  const parsedAmount = Number.parseFloat(input.okbAmount || "0");
  const okbValue = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0;

  if (
    input.actionType !== "permit2_signature" &&
    input.actionType !== "legacy_eth_sign" &&
    input.actionType !== "plain_message_sign" &&
    okbValue > DEFAULT_MAX_SAFE_OKB
  ) {
    const valueScore = okbValue >= HIGH_VALUE_DANGER_OKB ? 74 : 48;
    score = Math.max(score, valueScore);
    requiresGuardian = true;
    reasons.push(
      `HIGH_NATIVE_VALUE: Sending ${okbValue} OKB exceeds your safe fast-path limit (${DEFAULT_MAX_SAFE_OKB} OKB).`
    );
  }

  switch (input.actionType) {
    case "native_transfer": {
      decodedAction = `Native Transfer (${okbValue} OKB)`;
      break;
    }
    case "unlimited_erc20_approve": {
      decodedAction = "Unlimited USDT Approval (type(uint256).max)";
      score = Math.max(score, 88);
      requiresGuardian = true;
      reasons.push(
        "UNLIMITED_ERC20_APPROVAL: Grants an external spender unlimited permission to move all your USDT."
      );
      reasons.push("UNKNOWN_CONTRACT: Spender is not on your trusted RiskPolicy allowlist.");
      break;
    }
    case "limited_erc20_approve": {
      decodedAction = "Limited ERC-20 Approval (100 USDT)";
      score = Math.max(score, 55);
      requiresGuardian = true;
      reasons.push(
        "ERC20_APPROVAL: Grants spender permission to move up to 100 USDT on your behalf (RiskPolicy maxSafeApproval = 0)."
      );
      break;
    }
    case "permit2_signature": {
      decodedAction = "Permit2 Single/Batch Token Approval (EIP-712)";
      score = Math.max(score, 90);
      requiresGuardian = true;
      reasons.push(
        "PERMIT2_SIGNATURE: Gasless off-chain signature lets a spender drain approved tokens without an on-chain approval tx."
      );
      break;
    }
    case "nft_approval_for_all": {
      decodedAction = "NFT setApprovalForAll(operator, true)";
      score = Math.max(score, 92);
      requiresGuardian = true;
      reasons.push(
        "NFT_SET_APPROVAL_FOR_ALL: Grants operator full control to transfer EVERY NFT in this collection."
      );
      break;
    }
    case "unverified_new_contract": {
      decodedAction = "Unverified New Contract Call (0x60806040)";
      score = Math.max(score, 62);
      requiresGuardian = true;
      reasons.push("UNKNOWN_CONTRACT: Target contract is not on your trusted RiskPolicy allowlist.");
      reasons.push("UNVERIFIED_CONTRACT: Contract source code is not verified on X Layer explorer.");
      reasons.push("NEWLY_DEPLOYED_CONTRACT: Contract was recently deployed with limited on-chain history.");
      break;
    }
    case "legacy_eth_sign": {
      decodedAction = "Legacy Blind Hash Sign (eth_sign)";
      score = 98;
      requiresGuardian = true;
      blocked = true;
      reasons.push(
        "LEGACY_ETH_SIGN_BLIND_HASH: eth_sign signs raw unprefixed hashes and can be abused to authorize arbitrary transactions or steal funds."
      );
      reasons.push(
        "BLIND_32BYTE_HASH_SIGNING: Payload is an opaque 32-byte hash — you cannot inspect what you are signing."
      );
      break;
    }
    case "plain_message_sign": {
      decodedAction = "Personal Message Signature (personal_sign)";
      if (score === 0) {
        score = 8;
      }
      break;
    }
  }

  const verdict = verdictFromScore(score);
  if (verdict !== "SAFE") {
    requiresGuardian = true;
  }

  const enforcement: EnforcementMode = blocked
    ? "BLOCKED_HARD"
    : requiresGuardian
      ? "ECDSA_PLUS_MLDSA65"
      : "ECDSA_FAST_PATH";

  let headline = "";
  let plainExplanation = "";

  if (blocked) {
    headline = "Blocked: Legacy blind-hash signing detected";
    plainExplanation =
      "QuantumShield hard-blocks legacy eth_sign requests by default because attackers can disguise a real wallet drain as a harmless login check.";
  } else if (verdict === "DANGER") {
    headline = `Danger: ${decodedAction}`;
    plainExplanation =
      "This action can permanently drain tokens or interacts with a spoofed site. Your ECDSA key alone cannot execute it — PQGuardAccount demands a fresh ML-DSA-65 Guardian co-signature.";
  } else if (verdict === "CAUTION") {
    headline = `Caution: ${decodedAction}`;
    plainExplanation =
      "This contract or transfer sits outside your low-risk fast path. Review the decoded action and approve with your post-quantum ML-DSA-65 Guardian key.";
  } else {
    headline =
      input.actionType === "plain_message_sign"
        ? "Safe: Plain-text login message"
        : `Safe: Low-risk transfer of ${okbValue} OKB`;
    plainExplanation =
      input.actionType === "plain_message_sign"
        ? "Standard human-readable login message on a verified origin with zero asset transfer rights."
        : `Sending ${okbValue} OKB with no contract calldata is within your ${DEFAULT_MAX_SAFE_OKB} OKB safe threshold and completes instantly on the ECDSA fast path.`;
  }

  return {
    verdict,
    score: Math.min(100, score),
    headline,
    plainExplanation,
    reasons,
    requiresGuardian,
    blocked,
    enforcement,
    decodedAction,
    hostname: domainEval.hostname || "(no domain)",
  };
}
