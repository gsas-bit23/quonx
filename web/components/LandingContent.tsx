"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { HeroShieldAnimation } from "./HeroShieldAnimation";
import {
  GuardianKeyIllustration,
  PlainWarningsIllustration,
  SharedGuardIllustration,
} from "./FeatureIllustrations";

const FEATURES = [
  {
    title: "Plain-English Warnings",
    description:
      "Instantly translates cryptic hex approvals, Permit2 traps, and lookalike phishing domains into clear Safe, Caution, or Danger cards.",
    Illustration: PlainWarningsIllustration,
  },
  {
    title: "Post-Quantum Guardian Key",
    description:
      "Small everyday sends stay instant. Risky moves require a FIPS-204 ML-DSA-65 co-signature verified natively on X Layer.",
    Illustration: GuardianKeyIllustration,
  },
  {
    title: "Shared dApp Guard",
    description:
      "Any X Layer protocol can plug in post-quantum risk attestations so sensitive withdrawals reject drained or spoofed sessions.",
    Illustration: SharedGuardIllustration,
  },
] as const;

const VERIFIED_SPECS = [
  { label: "Network", value: "X Layer (Chain 196)", sub: "Live native PQC" },
  { label: "ML-DSA-65 Precompile", value: "0x786c...0100", sub: "~9,006 gas verify" },
  { label: "FIPS-204 Sizes", value: "1,952 B / 3,309 B", sub: "Public key / Signature" },
  { label: "Verified Suite", value: "34 + 21 Tests", sub: "Foundry + Risk Engine" },
  { label: "User Cost", value: "100% Free", sub: "Open source (MIT)" },
] as const;

export function LandingContent() {
  return (
    <div className="qs-grid-bg">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:pb-24 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-3 py-1 text-xs font-medium text-[#38BDF8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              <span>Built for X Layer Native Post-Quantum (ML-DSA-65)</span>
            </div>

            <h1 className="mt-5 text-3xl font-bold leading-[1.12] tracking-tight text-[#F8FAFC] sm:text-5xl">
              See what you&apos;re signing.{" "}
              <span className="qs-gradient-text">
                Lock risky moves with post-quantum keys.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg">
              QuantumShield decodes every transaction before your wallet signs and protects high-risk moves on X Layer with a free ML-DSA-65 guardian key.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/how-it-works"
                className="qs-btn-primary inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm font-semibold"
              >
                Try Live Simulator
              </Link>
              <Link
                href="/install"
                className="qs-btn-secondary inline-flex h-12 items-center justify-center rounded-xl px-6 text-sm font-semibold"
              >
                Install Extension
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#64748B]">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                100% Free Forever
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
                Chrome, Brave &amp; Mises Browser
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6366F1]" />
                Local Encrypted Vault
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-6"
          >
            <HeroShieldAnimation />
          </motion.div>
        </div>
      </section>

      {/* Verified X Layer PQ Strip */}
      <section className="border-y border-white/[0.08] bg-[#0D0F17]/90">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {VERIFIED_SPECS.map((spec) => (
              <div
                key={spec.label}
                className="rounded-xl border border-white/[0.06] bg-[#11131C]/80 px-4 py-3.5"
              >
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                  {spec.label}
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC] sm:text-base">
                  {spec.value}
                </div>
                <div className="mt-0.5 text-xs text-[#94A3B8]">{spec.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3 Core Feature Cards */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
            Simple protection on every click.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Fast when you&apos;re safe. Quantum-locked when a dApp asks for too much.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {FEATURES.map(({ title, description, Illustration }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.38, delay: idx * 0.08 }}
              className="qs-card group flex flex-col justify-between rounded-2xl p-6 transition-colors hover:border-white/[0.15]"
            >
              <div>
                <div className="mb-5 inline-flex rounded-xl bg-[#0B0D14] p-2.5 ring-1 ring-white/[0.06]">
                  <Illustration />
                </div>
                <h3 className="text-lg font-semibold text-[#F8FAFC]">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                  {description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Bottom concise CTA bar */}
        <div className="qs-animated-border mt-14 rounded-2xl bg-[#11131C] p-6 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h3 className="text-xl font-bold text-[#F8FAFC]">
                Test a phishing approval in 5 seconds.
              </h3>
              <p className="mt-1.5 text-sm text-[#94A3B8]">
                Run real transactions through our live risk engine — no wallet connection needed.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/how-it-works"
                className="qs-btn-primary inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold"
              >
                Open Live Simulator
              </Link>
              <Link
                href="/docs"
                className="qs-btn-secondary inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold"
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
