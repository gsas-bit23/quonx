"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { LatticeVerdictState } from "./LatticeHero3D";
import {
  AttestationGuardDiagram,
  GuardianCoSignDiagram,
  PlainDecoderDiagram,
} from "./FeatureIllustrations";

const LatticeHero3D = dynamic(
  () => import("./LatticeHero3D").then((mod) => mod.LatticeHero3D),
  {
    ssr: false,
    loading: () => (
      <div className="qx-slab flex h-[430px] w-full flex-col items-center justify-center rounded-2xl border border-[#C8FF3D]/20 bg-[#0E1014]">
        <div className="h-10 w-10 animate-pulse rounded-xl border border-[#C8FF3D]/40 bg-[#15181F]" />
        <span className="mt-3 font-mono text-xs text-[#8A919E]">
          Initializing 3D Module-Lattice Core...
        </span>
      </div>
    ),
  }
);

interface HeroScenario {
  id: string;
  pillLabel: string;
  verdict: LatticeVerdictState;
  origin: string;
  action: string;
  summary: string;
  enforcement: string;
  accentHex: string;
  badgeBg: string;
}

const HERO_SCENARIOS: ReadonlyArray<HeroScenario> = [
  {
    id: "safe-transfer",
    pillLabel: "Safe Transfer",
    verdict: "SAFE",
    origin: "xlayer.tech",
    action: "Send 0.05 OKB (no calldata)",
    summary: "Verified origin & below your 0.1 OKB limit — instant ECDSA fast path.",
    enforcement: "ECDSA 65 B • Instant",
    accentHex: "#C8FF3D",
    badgeBg: "rgba(200, 255, 61, 0.12)",
  },
  {
    id: "unverified-contract",
    pillLabel: "Unverified Contract",
    verdict: "CAUTION",
    origin: "xlayer.tech",
    action: "Call new unverified contract (0x6080...)",
    summary: "Source code unverified & new deployment — ML-DSA-65 Guardian aligns for review.",
    enforcement: "ECDSA + ML-DSA-65 Co-Sign",
    accentHex: "#FFB020",
    badgeBg: "rgba(255, 176, 32, 0.13)",
  },
  {
    id: "unlimited-drain",
    pillLabel: "Unlimited Drain",
    verdict: "DANGER",
    origin: "okx-xlayer.xyz",
    action: "approve(spender, MAX_UINT256) • USDT",
    summary: "Spoofed lookalike domain + unlimited token drain — Guardian ring locks on.",
    enforcement: "BLOCKED / ML-DSA-65 LOCK",
    accentHex: "#FF3B5C",
    badgeBg: "rgba(255, 59, 92, 0.14)",
  },
];

const TELEMETRY_METRICS = [
  { label: "NETWORK", value: "X Layer (Chain 196)", sub: "Native PQC Mainnet", highlight: false },
  { label: "PRECOMPILE", value: "0x786c...0100", sub: "Hardcoded verifier", highlight: true },
  { label: "ML-DSA-65 FOOTPRINT", value: "1,952 B / 3,309 B", sub: "Public key / Signature", highlight: false },
  { label: "ON-CHAIN VERIFY", value: "~9,006 gas", sub: "Native staticcall", highlight: true },
  { label: "VERIFIED SUITE", value: "34 + 21 Tests", sub: "Foundry + Risk Engine", highlight: false },
  { label: "USER PRICING", value: "100% Free", sub: "Open source (MIT)", highlight: true },
] as const;

export function LandingContent() {
  const [selectedId, setSelectedId] = useState<string>(HERO_SCENARIOS[0].id);
  const activeScenario =
    HERO_SCENARIOS.find((item) => item.id === selectedId) ?? HERO_SCENARIOS[0];

  return (
    <div className="qx-ambient-canvas">
      {/* Editorial Asymmetric 2-Column Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:pb-24 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C8FF3D]/[0.24] bg-[#0E1014] px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C8FF3D]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C8FF3D] shadow-[0_0_8px_#C8FF3D]" />
              <span>X Layer Native Post-Quantum • FIPS-204</span>
            </div>

            <h1 className="font-display mt-5 text-4xl font-bold leading-[1.03] tracking-[-0.04em] text-[#F4F5F0] sm:text-5xl lg:text-[58px]">
              Know before you sign.{" "}
              <span className="text-[#C8FF3D]">Lock danger with quantum keys.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#8A919E] sm:text-lg">
              Quonx translates hidden wallet approvals into plain English and guards risky moves on X Layer with a free ML-DSA-65 co-signature key.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/how-it-works"
                className="qx-btn-volt inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm"
              >
                Try Live Simulator
              </Link>
              <Link
                href="/install"
                className="qx-btn-slate inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm"
              >
                Install Extension
              </Link>
            </div>

            {/* Interactive 3-Pill State Switcher driving BOTH verdict strip & 3D Lattice Core */}
            <div className="mt-9">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8A919E]">
                  Interactive Live Core Preview
                </span>
                <span className="font-mono text-[11px] text-[#8A919E]">
                  Click to test lattice response
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {HERO_SCENARIOS.map((scenario) => {
                  const isActive = scenario.id === activeScenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => setSelectedId(scenario.id)}
                      className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-all"
                      style={{
                        backgroundColor: isActive ? "#15181F" : "#0E1014",
                        border: `1px solid ${
                          isActive ? `${scenario.accentHex}70` : "rgba(244, 245, 240, 0.08)"
                        }`,
                        color: isActive ? "#F4F5F0" : "#8A919E",
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: scenario.accentHex }}
                        />
                        <span>{scenario.pillLabel}</span>
                      </span>
                      <span
                        className="font-mono text-[10px]"
                        style={{ color: isActive ? scenario.accentHex : "#8A919E" }}
                      >
                        {scenario.verdict}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Plain-English Verdict Strip */}
              <div
                className="mt-3 rounded-xl bg-[#0E1014] p-4 transition-colors"
                style={{
                  border: `1px solid ${activeScenario.accentHex}44`,
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeScenario.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold"
                          style={{
                            backgroundColor: activeScenario.badgeBg,
                            color: activeScenario.accentHex,
                          }}
                        >
                          {activeScenario.verdict}
                        </span>
                        <span className="font-mono text-xs text-[#8A919E]">
                          {activeScenario.origin}
                        </span>
                      </div>
                      <span
                        className="font-mono text-[11px] font-semibold"
                        style={{ color: activeScenario.accentHex }}
                      >
                        {activeScenario.enforcement}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-[#F4F5F0]">
                      {activeScenario.action}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#8A919E]">
                      {activeScenario.summary}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* Right 3D WebGL Module-Lattice Core */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
            className="lg:col-span-5"
          >
            <LatticeHero3D verdict={activeScenario.verdict} />
          </motion.div>
        </div>
      </section>

      {/* 1,952-Byte Key Telemetry Strip */}
      <section className="border-y border-[#F4F5F0]/[0.08] bg-[#0E1014]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {/* Proportional Byte-Footprint Visualizer */}
          <div className="mb-6 rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span className="font-semibold uppercase tracking-wider text-[#F4F5F0]">
                1,952-Byte ML-DSA-65 Footprint vs. ECDSA Fast-Path
              </span>
              <span className="text-[#C8FF3D]">
                5,293 B precompile payload • ~9,006 gas on X Layer
              </span>
            </div>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#15181F] p-0.5">
              <div
                className="h-full rounded-l-full bg-[#F4F5F0]"
                style={{ width: "3%" }}
                title="ECDSA Fast-Path: 65 B"
              />
              <div
                className="mx-0.5 h-full bg-[#C8FF3D]"
                style={{ width: "36%" }}
                title="ML-DSA-65 Public Key: 1,952 B"
              />
              <div
                className="h-full rounded-r-full bg-[#7CE81E]/75"
                style={{ width: "61%" }}
                title="ML-DSA-65 Signature: 3,309 B"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] text-[#8A919E]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#F4F5F0]" />
                ECDSA Fast Path: 65 B
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#C8FF3D]" />
                ML-DSA-65 Public Key: 1,952 B
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#7CE81E]" />
                ML-DSA-65 Signature: 3,309 B
              </span>
            </div>
          </div>

          {/* 6 Verified X Layer Telemetry Cells */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {TELEMETRY_METRICS.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] px-3.5 py-3"
              >
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8A919E]">
                  {item.label}
                </div>
                <div
                  className={`mt-1 font-mono text-sm font-bold ${
                    item.highlight ? "text-[#C8FF3D]" : "text-[#F4F5F0]"
                  }`}
                >
                  {item.value}
                </div>
                <div className="mt-0.5 text-[11px] text-[#8A919E]">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Editorial Bento Feature Panels */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C8FF3D]">
              Hardware-Grade Architecture
            </span>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.04em] text-[#F4F5F0] sm:text-4xl">
              Zero blind signing. Post-quantum on demand.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-[#8A919E]">
            Everyday transfers stay instant. The moment a site asks for too much, Quonx steps in.
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Panel 1: Wide Editorial Bento Card (7 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.36 }}
            className="qx-slab flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-[#C8FF3D]/30 lg:col-span-7"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C8FF3D]">
                  01 // Browser Firewall
                </span>
                <span className="rounded-md bg-[#15181F] px-2 py-0.5 font-mono text-[10px] text-[#8A919E]">
                  EIP-1193 &amp; EIP-6963
                </span>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
                Plain-English Decoder
              </h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#8A919E]">
                Decodes raw hex approvals, Permit2 gasless drains, NFT full-collection grants, and lookalike typosquats locally — before your wallet ever signs.
              </p>
            </div>
            <div className="mt-6">
              <PlainDecoderDiagram />
            </div>
          </motion.div>

          {/* Panel 2: Right Bento Card (5 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.36, delay: 0.06 }}
            className="qx-slab flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-[#C8FF3D]/30 lg:col-span-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C8FF3D]">
                  02 // Smart Account
                </span>
                <span className="rounded-md bg-[#15181F] px-2 py-0.5 font-mono text-[10px] text-[#C8FF3D]">
                  PQGuardAccount
                </span>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
                ML-DSA-65 Guardian Co-Sign
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8A919E]">
                Transfers &le; 0.1 OKB pass with ECDSA. Risky moves demand your encrypted FIPS-204 lattice key verified natively on X Layer.
              </p>
            </div>
            <div className="mt-6">
              <GuardianCoSignDiagram />
            </div>
          </motion.div>

          {/* Panel 3: Full-Width Architectural Bento Card (12 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.36, delay: 0.12 }}
            className="qx-slab grid items-center gap-6 rounded-2xl p-6 transition-colors hover:border-[#C8FF3D]/30 lg:col-span-12 lg:grid-cols-12"
          >
            <div className="lg:col-span-6">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FFB020]">
                  03 // Protocol Primitive
                </span>
                <span className="rounded-md bg-[#15181F] px-2 py-0.5 font-mono text-[10px] text-[#F4F5F0]">
                  PQAttestationGuard
                </span>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
                Reusable dApp Guard for X Layer
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8A919E]">
                Any X Layer vault, bridge, or launchpad can inherit{" "}
                <code className="font-mono text-xs text-[#C8FF3D]">PQAttestationGuard</code> to require single-use, domain-separated, ML-DSA-65-signed SAFE attestations on sensitive withdrawals.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded-lg border border-[#F4F5F0]/[0.08] bg-[#07080A] px-2.5 py-1 text-[#F4F5F0]">
                  Single-use nonces
                </span>
                <span className="rounded-lg border border-[#F4F5F0]/[0.08] bg-[#07080A] px-2.5 py-1 text-[#F4F5F0]">
                  Chain 196 domain lock
                </span>
                <span className="rounded-lg border border-[#C8FF3D]/25 bg-[#07080A] px-2.5 py-1 text-[#C8FF3D]">
                  ~9,006 gas verify
                </span>
              </div>
            </div>
            <div className="lg:col-span-6">
              <AttestationGuardDiagram />
            </div>
          </motion.div>
        </div>

        {/* Bottom Concise CTA Bar */}
        <div className="qx-slab-volt mt-14 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C8FF3D]">
                100% Free • No Wallet Connect Needed
              </span>
              <h3 className="font-display mt-1.5 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
                Test a phishing drainer in 5 seconds.
              </h3>
              <p className="mt-1.5 text-sm text-[#8A919E]">
                Run real transactions and lookalike domains through Quonx&apos;s live risk engine right in your browser.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/how-it-works"
                className="qx-btn-volt inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm"
              >
                Open Live Simulator
              </Link>
              <Link
                href="/docs"
                className="qx-btn-slate inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm"
              >
                Read User Docs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
