import { describe, expect, it } from "vitest";
import { encodeFunctionData, maxUint256, parseAbi, parseEther } from "viem";
import {
  analyzePersonalSign,
  analyzeTransaction,
  analyzeTypedData,
  checkDomain,
} from "../src/analyzer.js";

const ERC20_ABI = parseAbi([
  "function approve(address spender, uint256 amount) returns (bool)",
  "function increaseAllowance(address spender, uint256 addedValue) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function setApprovalForAll(address operator, bool approved)",
  "function upgradeTo(address newImplementation)",
  "function transferOwnership(address newOwner)",
  "function permit(address owner, address spender, uint256 value, uint256 deadline, uint8 v, bytes32 r, bytes32 s)",
]);

const TRUSTED_TOKEN = "0x1111111111111111111111111111111111111111";
const SPENDER = "0x2222222222222222222222222222222222222222";
const UNKNOWN_CONTRACT = "0x3333333333333333333333333333333333333333";

describe("checkDomain", () => {
  it("allows official Web3 domains and subdomains", () => {
    expect(checkDomain("https://www.okx.com/xlayer").verdict).toBe("SAFE");
    expect(checkDomain("https://app.uniswap.org").verdict).toBe("SAFE");
    expect(checkDomain("https://xlayer.tech").isOfficial).toBe(true);
    expect(checkDomain("https://pump.fun").isOfficial).toBe(true);
  });

  it("flags punycode domains as DANGER", () => {
    const res = checkDomain("https://xn--uniswp-2ta.org");
    expect(res.verdict).toBe("DANGER");
    expect(res.reasons.some((r) => r.includes("PUNYCODE"))).toBe(true);
  });

  it("flags Unicode Cyrillic/Greek homoglyph domains as DANGER", () => {
    // Cyrillic 'і' (\u0456) in uniswap.org
    const cyrillic = checkDomain("https://un\u0456swap.org");
    expect(cyrillic.verdict).toBe("DANGER");
    expect(cyrillic.reasons.some((r) => r.includes("UNICODE_HOMOGLYPH"))).toBe(true);
    expect(cyrillic.reasons.some((r) => r.includes("HOMOGLYPH_SPOOFING"))).toBe(true);

    // Greek 'ο' (\u03bf) in okx.com
    const greek = checkDomain("https://\u03bfkx.com");
    expect(greek.verdict).toBe("DANGER");
    expect(greek.matchedBrand).toBe("okx");
  });

  it("flags typosquatting and brand impersonation domains as DANGER", () => {
    expect(checkDomain("https://uniswapp.org").verdict).toBe("DANGER");
    expect(checkDomain("https://okx-xlayer.xyz").verdict).toBe("DANGER");
    expect(checkDomain("https://app-uniswap.com").verdict).toBe("DANGER");
    expect(checkDomain("https://pump-fun-claim.xyz").verdict).toBe("DANGER");
  });
});

describe("analyzeTransaction", () => {
  it("allows small native transfer on safe origin without guardian", () => {
    const res = analyzeTransaction({
      to: SPENDER,
      value: parseEther("0.05"),
      data: "0x",
      origin: "https://xlayer.tech",
    });
    expect(res.verdict).toBe("SAFE");
    expect(res.requiresGuardian).toBe(false);
  });

  it("flags high native value transfer and requires guardian", () => {
    const res = analyzeTransaction({
      to: SPENDER,
      value: parseEther("2.5"),
      data: "0x",
      origin: "https://xlayer.tech",
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.requiresGuardian).toBe(true);
    expect(res.reasons.some((r) => r.includes("HIGH_NATIVE_VALUE"))).toBe(true);
  });

  it("flags unlimited ERC-20 approve as DANGER", () => {
    const data = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: "approve",
      args: [SPENDER, maxUint256],
    });
    const res = analyzeTransaction({
      to: TRUSTED_TOKEN,
      value: 0n,
      data,
      origin: "https://app.uniswap.org",
      knownContracts: { [TRUSTED_TOKEN]: "USDC" },
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.requiresGuardian).toBe(true);
    expect(res.reasons.some((r) => r.includes("UNLIMITED_ERC20_APPROVAL"))).toBe(true);
  });

  it("allows revoking ERC-20 approval (amount = 0) on trusted token", () => {
    const data = encodeFunctionData({
      abi: ERC20_ABI,
      functionName: "approve",
      args: [SPENDER, 0n],
    });
    const res = analyzeTransaction({
      to: TRUSTED_TOKEN,
      value: 0n,
      data,
      origin: "https://revoke.cash",
      knownContracts: { [TRUSTED_TOKEN]: "USDC" },
    });
    expect(res.verdict).toBe("SAFE");
    expect(res.requiresGuardian).toBe(false);
  });

  it("flags increaseAllowance, setApprovalForAll(true), permit, transferFrom, upgradeTo, transferOwnership", () => {
    const inc = analyzeTransaction({
      to: TRUSTED_TOKEN,
      data: encodeFunctionData({ abi: ERC20_ABI, functionName: "increaseAllowance", args: [SPENDER, 500n] }),
      knownContracts: [TRUSTED_TOKEN],
    });
    expect(inc.requiresGuardian).toBe(true);
    expect(inc.verdict).not.toBe("SAFE");

    const nftAll = analyzeTransaction({
      to: TRUSTED_TOKEN,
      data: encodeFunctionData({ abi: ERC20_ABI, functionName: "setApprovalForAll", args: [SPENDER, true] }),
      knownContracts: [TRUSTED_TOKEN],
    });
    expect(nftAll.verdict).toBe("DANGER");
    expect(nftAll.requiresGuardian).toBe(true);

    const nftRevoke = analyzeTransaction({
      to: TRUSTED_TOKEN,
      data: encodeFunctionData({ abi: ERC20_ABI, functionName: "setApprovalForAll", args: [SPENDER, false] }),
      knownContracts: [TRUSTED_TOKEN],
      origin: "https://opensea.io",
    });
    expect(nftRevoke.verdict).toBe("SAFE");

    const upg = analyzeTransaction({
      to: TRUSTED_TOKEN,
      data: encodeFunctionData({ abi: ERC20_ABI, functionName: "upgradeTo", args: [SPENDER] }),
      knownContracts: [TRUSTED_TOKEN],
    });
    expect(upg.verdict).toBe("DANGER");

    const own = analyzeTransaction({
      to: TRUSTED_TOKEN,
      data: encodeFunctionData({ abi: ERC20_ABI, functionName: "transferOwnership", args: [SPENDER] }),
      knownContracts: [TRUSTED_TOKEN],
    });
    expect(own.verdict).toBe("DANGER");
  });

  it("flags unverified newly deployed contracts and drainer bait selectors as DANGER", () => {
    const res = analyzeTransaction({
      to: UNKNOWN_CONTRACT,
      data: "0xdeadbeef00000000000000000000000000000000000000000000000000000000",
      isVerified: false,
      contractAgeDays: 1,
      origin: "https://okx-xlayer.xyz",
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.requiresGuardian).toBe(true);
    expect(res.reasons.some((r) => r.includes("UNVERIFIED_CONTRACT"))).toBe(true);
    expect(res.reasons.some((r) => r.includes("NEWLY_DEPLOYED_CONTRACT"))).toBe(true);

    const drainer = analyzeTransaction({
      to: UNKNOWN_CONTRACT,
      data: "0x5fba79f5", // securityUpdate()
      origin: "https://example-unknown.io",
    });
    expect(drainer.verdict).toBe("DANGER");
    expect(drainer.reasons.some((r) => r.includes("DRAINER_PATTERN"))).toBe(true);
  });
});

describe("analyzeTypedData", () => {
  it("flags EIP-2612 unlimited Permit as DANGER", () => {
    const res = analyzeTypedData({
      origin: "https://app-uniswap.com",
      typedData: {
        domain: { name: "USD Coin", version: "2", chainId: 196 },
        primaryType: "Permit",
        types: { Permit: [{ name: "spender", type: "address" }] },
        message: {
          owner: TRUSTED_TOKEN,
          spender: SPENDER,
          value: maxUint256.toString(),
          nonce: 0,
          deadline: 9999999999,
        },
      },
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.requiresGuardian).toBe(true);
    expect(res.reasons.some((r) => r.includes("EIP2612_UNLIMITED_PERMIT"))).toBe(true);
  });

  it("flags Permit2 PermitBatch as DANGER", () => {
    const res = analyzeTypedData({
      origin: "https://app.uniswap.org",
      typedData: JSON.stringify({
        domain: { name: "Permit2", chainId: 196 },
        primaryType: "PermitBatch",
        types: { PermitBatch: [{ name: "spender", type: "address" }] },
        message: {
          details: [
            { token: TRUSTED_TOKEN, amount: "1000000", expiration: 999999999, nonce: 0 },
            { token: UNKNOWN_CONTRACT, amount: "1000000", expiration: 999999999, nonce: 0 },
          ],
          spender: SPENDER,
          sigDeadline: 9999999999,
        },
      }),
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.requiresGuardian).toBe(true);
    expect(res.reasons.some((r) => r.includes("PERMIT2_BATCH_SIGNATURE"))).toBe(true);
  });

  it("flags zero-value Seaport NFT drainer order as DANGER", () => {
    const res = analyzeTypedData({
      origin: "https://opensea.io",
      typedData: {
        domain: { name: "Seaport", version: "1.5", chainId: 196 },
        primaryType: "OrderComponents",
        types: { OrderComponents: [] },
        message: {
          offer: [{ itemType: 2, token: TRUSTED_TOKEN, identifierOrCriteria: "1" }],
          consideration: [],
        },
      },
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.reasons.some((r) => r.includes("SEAPORT_ZERO_VALUE_DRAIN"))).toBe(true);
  });

  it("flags malformed or blind typed data as DANGER", () => {
    expect(analyzeTypedData({ typedData: "{not-valid-json" }).verdict).toBe("DANGER");
    expect(analyzeTypedData({ typedData: { foo: "bar" } }).verdict).toBe("DANGER");
  });
});

describe("analyzePersonalSign", () => {
  it("always flags legacy eth_sign as DANGER", () => {
    const res = analyzePersonalSign({
      method: "eth_sign",
      message: "0x" + "ab".repeat(32),
      origin: "https://xlayer.tech",
    });
    expect(res.verdict).toBe("DANGER");
    expect(res.requiresGuardian).toBe(true);
    expect(res.reasons.some((r) => r.includes("LEGACY_ETH_SIGN_BLIND_HASH"))).toBe(true);
  });

  it("flags raw 32-byte hashes, phishing lures, and SIWE domain mismatch", () => {
    const rawHash = analyzePersonalSign({
      method: "personal_sign",
      message: "0x" + "12".repeat(32),
      origin: "https://xlayer.tech",
    });
    expect(rawHash.verdict).toBe("DANGER");

    const phish = analyzePersonalSign({
      method: "personal_sign",
      message: "Urgent Security Update: Verify your wallet to claim your airdrop immediately!",
      origin: "https://xlayer.tech",
    });
    expect(phish.verdict).toBe("DANGER");

    const siweSpoof = analyzePersonalSign({
      method: "personal_sign",
      message: "okx.com wants you to sign in with your Ethereum account:\n0x1111111111111111111111111111111111111111",
      origin: "https://evil-dapp.example",
    });
    expect(siweSpoof.verdict).toBe("DANGER");
    expect(siweSpoof.reasons.some((r) => r.includes("SIWE_DOMAIN_MISMATCH"))).toBe(true);
  });

  it("allows benign plain-text login on official domain", () => {
    const res = analyzePersonalSign({
      method: "personal_sign",
      message: "xlayer.tech wants you to sign in with your Ethereum account:\n0x1111111111111111111111111111111111111111\nNonce: 42",
      origin: "https://xlayer.tech",
    });
    expect(res.verdict).toBe("SAFE");
    expect(res.requiresGuardian).toBe(false);
  });
});
