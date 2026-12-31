"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

type VerdictType = "SAFE" | "CAUTION" | "DANGER";

interface HeroScenario {
  id: string;
  verdict: VerdictType;
  origin: string;
  method: string;
  decodedTitle: string;
  decodedSummary: string;
  score: number;
  guardAction: string;
  gasNote: string;
  accentHex: string;
  badgeBg: string;
  badgeBorder: string;
  needsLattice: boolean;
}

const HERO_SCENARIOS: ReadonlyArray<HeroScenario> = [
  {
    id: "safe",
    verdict: "SAFE",
    origin: "xlayer.tech",
    method: "eth_sendTransaction",
    decodedTitle: "Send 0.05 OKB",
    decodedSummary: "Plain native transfer under your 0.1 OKB safe limit.",
    score: 0,
    guardAction: "ECDSA Fast Path Approved",
    gasNote: "No extra co-sign needed",
    accentHex: "#10B981",
    badgeBg: "rgba(16, 185, 129, 0.14)",
    badgeBorder: "rgba(16, 185, 129, 0.35)",
    needsLattice: false,
  },
  {
    id: "caution",
    verdict: "CAUTION",
    origin: "new-dex.app",
    method: "eth_sendTransaction",
    decodedTitle: "Unverified New Contract",
    decodedSummary: "Target is not on your allowlist and has unverified bytecode.",
    score: 62,
    guardAction: "ML-DSA-65 Guardian Co-Sign",
    gasNote: "Verified on 0x786c...0100 (~9,006 gas)",
    accentHex: "#F59E0B",
    badgeBg: "rgba(245, 158, 11, 0.14)",
    badgeBorder: "rgba(245, 158, 11, 0.35)",
    needsLattice: true,
  },
  {
    id: "danger",
    verdict: "DANGER",
    origin: "okx-xlayer.xyz",
    method: "eth_signTypedData_v4",
    decodedTitle: "Lookalike Domain + Permit2 Drain",
    decodedSummary: "Spoofed OKX domain requests gasless spending rights for all tokens.",
    score: 94,
    guardAction: "Locked — ML-DSA-65 Required",
    gasNote: "ECDSA-only blocked on-chain",
    accentHex: "#EF4444",
    badgeBg: "rgba(239, 68, 68, 0.14)",
    badgeBorder: "rgba(239, 68, 68, 0.38)",
    needsLattice: true,
  },
];

export function HeroShieldAnimation() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SCENARIOS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused]);

  const scenario = HERO_SCENARIOS[activeIndex];

  return (
    <div
      className="qs-animated-border relative rounded-2xl bg-[#11131C] p-4 sm:p-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Top bar & interactive scenario switcher */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: scenario.accentHex }}
          />
          <span className="font-mono text-xs font-medium text-[#94A3B8]">
            LIVE INTERCEPT PIPELINE
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#090A0F] p-1">
          {HERO_SCENARIOS.map((item, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors"
                style={{
                  backgroundColor: isSelected ? item.badgeBg : "transparent",
                  color: isSelected ? item.accentHex : "#64748B",
                }}
              >
                {item.verdict}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage 1: Incoming dApp Transaction */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0B0D14] p-3.5">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
          <span>1. INCOMING DAPP REQUEST</span>
          <span className="text-[#38BDF8]">{scenario.method}</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={`req-${scenario.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24 }}
            className="mt-2 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="truncate font-mono text-xs text-[#F8FAFC]">
                https://{scenario.origin}
              </div>
              <div className="mt-0.5 truncate text-xs text-[#94A3B8]">
                {scenario.decodedTitle}
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-white/[0.08] bg-[#161925] px-2 py-1 font-mono text-[11px] text-[#94A3B8]">
              Chain 196
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Animated data pulse connector 1 -> 2 */}
      <div className="relative mx-auto my-2 flex h-7 w-full items-center justify-center">
        <div className="h-full w-px bg-white/[0.1]" />
        <motion.div
          key={`pulse1-${scenario.id}`}
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 12, opacity: [0, 1, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
          className="absolute h-2 w-2 rounded-full"
          style={{ backgroundColor: scenario.accentHex }}
        />
      </div>

      {/* Stage 2: Plain-Language Verdict Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`verdict-${scenario.id}`}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.26 }}
          className="rounded-xl p-4"
          style={{
            backgroundColor: "#161925",
            border: `1px solid ${scenario.badgeBorder}`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[#94A3B8]">2. DECODED VERDICT</span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold"
              style={{
                backgroundColor: scenario.badgeBg,
                color: scenario.accentHex,
                border: `1px solid ${scenario.badgeBorder}`,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: scenario.accentHex }}
              />
              {scenario.verdict} • {scenario.score}/100
            </span>
          </div>

          <h3 className="mt-2.5 text-sm font-semibold text-[#F8FAFC] sm:text-base">
            {scenario.decodedTitle}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
            {scenario.decodedSummary}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Animated data pulse connector 2 -> 3 */}
      <div className="relative mx-auto my-2 flex h-7 w-full items-center justify-center">
        <div className="h-full w-px bg-white/[0.1]" />
        <motion.div
          key={`pulse2-${scenario.id}`}
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 12, opacity: [0, 1, 0] }}
          transition={{ duration: 1.2, delay: 0.35, repeat: Infinity, ease: "easeInOut" }}
          className="absolute h-2 w-2 rounded-full"
          style={{ backgroundColor: scenario.needsLattice ? "#38BDF8" : "#10B981" }}
        />
      </div>

      {/* Stage 3: On-Chain ML-DSA-65 Lattice Lock */}
      <div className="rounded-xl border border-white/[0.08] bg-[#0B0D14] p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Animated Lattice Lock SVG */}
            <motion.div
              key={`lock-${scenario.id}`}
              initial={{ rotate: -8, scale: 0.92 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#11131C]"
            >
              <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="hero-lattice-g" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor={scenario.needsLattice ? "#38BDF8" : "#10B981"} />
                    <stop offset="100%" stopColor={scenario.needsLattice ? "#6366F1" : "#38BDF8"} />
                  </linearGradient>
                </defs>
                <path
                  d="M18 3L30 10V26L18 33L6 26V10L18 3Z"
                  stroke="url(#hero-lattice-g)"
                  strokeWidth="1.8"
                  fill="rgba(56, 189, 248, 0.08)"
                />
                <path
                  d="M18 3V33M6 10L30 26M30 10L6 26"
                  stroke="url(#hero-lattice-g)"
                  strokeWidth="1"
                  strokeOpacity="0.55"
                />
                <circle cx="18" cy="18" r="4" fill="url(#hero-lattice-g)" />
              </svg>
            </motion.div>

            <div className="min-w-0">
              <div className="font-mono text-[10px] text-[#64748B]">
                3. ON-CHAIN ENFORCEMENT
              </div>
              <div className="text-xs font-semibold text-[#F8FAFC] sm:text-sm">
                {scenario.guardAction}
              </div>
              <div className="font-mono text-[11px] text-[#94A3B8]">
                {scenario.gasNote}
              </div>
            </div>
          </div>

          <span
            className="hidden shrink-0 rounded-md px-2 py-1 font-mono text-[10px] font-semibold sm:inline-block"
            style={{
              backgroundColor: scenario.needsLattice
                ? "rgba(56, 189, 248, 0.12)"
                : "rgba(16, 185, 129, 0.12)",
              color: scenario.needsLattice ? "#38BDF8" : "#10B981",
            }}
          >
            {scenario.needsLattice ? "FIPS-204" : "FAST PATH"}
          </span>
        </div>
      </div>
    </div>
  );
}
