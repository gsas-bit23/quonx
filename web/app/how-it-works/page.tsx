import type { Metadata } from "next";
import Link from "next/link";
import { RiskSimulator } from "@/components/RiskSimulator";

export const metadata: Metadata = {
  title: "How It Works & Live Simulator — Quonx",
  description:
    "Test Quonx's live transaction and phishing risk simulator and see how X Layer ML-DSA-65 post-quantum guardian protection works.",
};

export default function HowItWorksPage() {
  return (
    <div className="qx-ambient-canvas">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C8FF3D]">
            How Quonx Works
          </span>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-[-0.04em] text-[#F4F5F0] sm:text-5xl">
            Decode before you sign. Enforce on X Layer with ML-DSA-65.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#8A919E] sm:text-base">
            Every wallet prompt is checked locally for fake domains and hidden approvals, then backed by X Layer&apos;s native post-quantum precompile so a stolen key alone can&apos;t drain you.
          </p>
        </div>

        <div className="mt-10">
          <RiskSimulator />
        </div>

        <div className="qx-slab-volt mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
              Ready to protect your browser?
            </h2>
            <p className="mt-1 text-sm text-[#8A919E]">
              Load the free open-source Quonx extension in Chrome, Brave, or Mises Browser in under 2 minutes.
            </p>
          </div>
          <Link
            href="/install"
            className="qx-btn-volt inline-flex h-11 shrink-0 items-center justify-center rounded-xl px-5 text-sm"
          >
            Go to Install Guide
          </Link>
        </div>
      </div>
    </div>
  );
}
