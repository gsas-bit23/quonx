import type { Metadata } from "next";
import Link from "next/link";
import { RiskSimulator } from "@/components/RiskSimulator";

export const metadata: Metadata = {
  title: "How It Works & Live Simulator — QuantumShield",
  description:
    "Test QuantumShield's live transaction and phishing risk engine and see how X Layer ML-DSA-65 post-quantum guardian protection works.",
};

export default function HowItWorksPage() {
  return (
    <div className="qs-grid-bg">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            How QuantumShield Works
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Decode before you sign. Enforce on-chain with ML-DSA-65.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Every wallet prompt is checked locally for fake domains and hidden approvals, then backed by X Layer&apos;s native post-quantum precompile so a stolen key alone can&apos;t drain you.
          </p>
        </div>

        <div className="mt-10">
          <RiskSimulator />
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#11131C] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">Ready to protect your browser?</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Load the free open-source extension in Chrome, Brave, or Mises Browser in under 2 minutes.
            </p>
          </div>
          <Link
            href="/install"
            className="qs-btn-primary inline-flex h-11 shrink-0 items-center justify-center rounded-xl px-5 text-sm font-semibold"
          >
            Go to Install Guide
          </Link>
        </div>
      </div>
    </div>
  );
}
