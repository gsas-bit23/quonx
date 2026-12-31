import type { Metadata } from "next";
import { DocsContent } from "@/components/DocsContent";

export const metadata: Metadata = {
  title: "User Documentation — QuantumShield",
  description:
    "Plain-English guide to using QuantumShield, understanding Safe/Caution/Danger verdicts, and managing your post-quantum Guardian Key on X Layer.",
};

export default function DocsPage() {
  return (
    <div className="qs-grid-bg">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            Documentation
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Everything you need to stay safe on X Layer.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Clear, jargon-free guides for everyday wallet users.
          </p>
        </div>

        <div className="mt-10">
          <DocsContent />
        </div>
      </div>
    </div>
  );
}
