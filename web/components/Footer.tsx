import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

const GITHUB_URL = "https://github.com/gsas-bit23/quantumshield";

export function Footer() {
  return (
    <footer className="border-t border-[#F4F5F0]/[0.08] bg-[#07080A]">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <Link href="/" className="flex items-center gap-2.5 text-[#F4F5F0]">
            <BrandLogo size={26} />
            <span className="font-display text-base font-bold tracking-[-0.04em]">
              quon<span className="text-[#C8FF3D]">x</span>
            </span>
          </Link>
          <p className="max-w-sm text-xs leading-relaxed text-[#8A919E]">
            Free, open-source wallet firewall and FIPS-204 ML-DSA-65 post-quantum guardian built natively for X Layer (Chain 196).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#8A919E]">
          <Link href="/how-it-works" className="transition-colors hover:text-[#C8FF3D]">
            How it works
          </Link>
          <Link href="/install" className="transition-colors hover:text-[#C8FF3D]">
            Install
          </Link>
          <Link href="/docs" className="transition-colors hover:text-[#C8FF3D]">
            Docs
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[#C8FF3D]"
          >
            GitHub
          </a>
        </div>
      </div>

      <div className="border-t border-[#F4F5F0]/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 font-mono text-[11px] text-[#8A919E] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>MIT Licensed • 100% Free for Users</span>
          <span>ML-DSA-65 Precompile: 0x786c...0100 • X Layer Mainnet (196)</span>
        </div>
      </div>
    </footer>
  );
}
