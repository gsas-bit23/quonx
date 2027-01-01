"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "./BrandLogo";

const NAV_LINKS = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/install", label: "Install" },
  { href: "/docs", label: "Docs" },
] as const;

const GITHUB_URL = "https://github.com/gsas-bit23/quantumshield";

function GitHubIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#F4F5F0]/[0.08] bg-[#07080A]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[#F4F5F0] transition-opacity hover:opacity-90"
          onClick={() => setMobileOpen(false)}
        >
          <BrandLogo size={32} />
          <span className="font-display text-[20px] font-bold leading-none tracking-[-0.04em] text-[#F4F5F0]">
            quon<span className="text-[#C8FF3D]">x</span>
          </span>
          <span className="hidden rounded-md border border-[#C8FF3D]/[0.24] bg-[#0E1014] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#C8FF3D] sm:inline-block">
            X LAYER
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#15181F] text-[#F4F5F0] ring-1 ring-[#F4F5F0]/[0.08]"
                    : "text-[#8A919E] hover:bg-[#0E1014] hover:text-[#F4F5F0]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop right actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#F4F5F0]/[0.08] bg-[#0E1014] text-[#8A919E] transition-colors hover:border-[#C8FF3D]/30 hover:text-[#F4F5F0]"
            aria-label="Quonx on GitHub"
          >
            <GitHubIcon />
          </a>
          <Link
            href="/how-it-works"
            className="qx-btn-volt inline-flex h-9 items-center justify-center rounded-lg px-4 text-sm"
          >
            Try Simulator
          </Link>
        </div>

        {/* Mobile menu controls (390px friendly) */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/how-it-works"
            className="qx-btn-volt inline-flex h-8 items-center justify-center rounded-lg px-3 text-xs"
            onClick={() => setMobileOpen(false)}
          >
            Simulator
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#F4F5F0]/[0.1] bg-[#0E1014] text-[#F4F5F0]"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="border-t border-[#F4F5F0]/[0.08] bg-[#0E1014] px-4 py-4 md:hidden"
          >
            <nav className="flex flex-col gap-1.5" aria-label="Mobile">
              {NAV_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-[#15181F] text-[#F4F5F0]"
                        : "text-[#8A919E] hover:bg-[#15181F]/60 hover:text-[#F4F5F0]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="mt-1 flex items-center gap-2 rounded-lg border border-[#F4F5F0]/[0.08] bg-[#15181F] px-3.5 py-2.5 text-sm font-medium text-[#F4F5F0]"
              >
                <GitHubIcon />
                <span>View on GitHub</span>
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
