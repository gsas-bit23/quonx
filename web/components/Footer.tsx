import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

const GITHUB_URL = "https://github.com/gsas-bit23/quantumshield";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#090A0F]">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <Link href="/" className="flex items-center gap-2.5 text-[#F8FAFC]">
            <BrandLogo size={26} />
            <span className="text-sm font-semibold tracking-tight">QuantumShield</span>
          </Link>
          <p className="max-w-sm text-xs leading-relaxed text-[#94A3B8]">
            Free, open-source wallet firewall and FIPS-204 ML-DSA-65 post-quantum guardian for X Layer (Chain 196).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#94A3B8]">
          <Link href="/how-it-works" className="transition-colors hover:text-[#F8FAFC]">
            How it works
          </Link>
          <Link href="/install" className="transition-colors hover:text-[#F8FAFC]">
            Install
          </Link>
          <Link href="/docs" className="transition-colors hover:text-[#F8FAFC]">
            Docs
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[#F8FAFC]"
          >
            GitHub
          </a>
        </div>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>MIT Licensed • 100% Free for Users</span>
          <span className="font-mono text-[11px] text-[#64748B]">
            ML-DSA-65 Precompile: 0x786c...0100 • X Layer Mainnet (196)
          </span>
        </div>
      </div>
    </footer>
  );
}
