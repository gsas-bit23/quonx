import type { Metadata } from "next";
import { DocsContent } from "@/components/DocsContent";

export const metadata: Metadata = {
  title: "User Documentation — Quonx",
  description:
    "Plain-English guide to using Quonx, understanding Safe/Caution/Danger verdicts, and managing your post-quantum Guardian Key on X Layer.",
};

export default function DocsPage() {
  return (
    <div className="qx-ambient-canvas">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C8FF3D]">
            Documentation
          </span>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-[-0.04em] text-[#F4F5F0] sm:text-5xl">
            Everything you need to stay safe on X Layer.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#8A919E] sm:text-base">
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
