"use client";

import Link from "next/link";
import { useState } from "react";

type SectionId =
  | "getting-started"
  | "verdicts"
  | "guardian-recovery"
  | "supported-checks"
  | "faq";

const DOC_SECTIONS: ReadonlyArray<{ id: SectionId; title: string }> = [
  { id: "getting-started", title: "Getting Started" },
  { id: "verdicts", title: "Understanding Verdicts" },
  { id: "guardian-recovery", title: "Guardian Key & 48h Recovery" },
  { id: "supported-checks", title: "Supported Checks" },
  { id: "faq", title: "Frequently Asked Questions" },
];

export function DocsContent() {
  const [active, setActive] = useState<SectionId>("getting-started");

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Sidebar Navigation */}
      <aside className="lg:col-span-4">
        <div className="qx-slab sticky top-24 rounded-2xl p-3">
          <div className="px-3 pb-2 pt-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8A919E]">
            User Guide
          </div>
          <nav className="flex flex-col gap-1" aria-label="Documentation sections">
            {DOC_SECTIONS.map((sec) => {
              const isSelected = active === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActive(sec.id)}
                  className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                    isSelected
                      ? "bg-[#15181F] text-[#C8FF3D] ring-1 ring-[#C8FF3D]/25"
                      : "text-[#8A919E] hover:bg-[#15181F]/60 hover:text-[#F4F5F0]"
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-3.5 text-xs text-[#8A919E]">
            Want to test how warnings look before installing?
            <Link
              href="/how-it-works"
              className="mt-2 block font-semibold text-[#C8FF3D] hover:underline"
            >
              Try the Live Simulator &rarr;
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="space-y-6 lg:col-span-8">
        {active === "getting-started" && (
          <article className="qx-slab rounded-2xl p-6 sm:p-8">
            <span className="font-mono text-xs font-semibold text-[#C8FF3D]">
              01 // GETTING STARTED
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
              What Quonx does for your wallet
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#F4F5F0]/85">
              Crypto wallets often show unreadable hex strings right before you click Confirm. Phishing sites take advantage of this to slip in unlimited token approvals or gasless Permit2 drains.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#F4F5F0]/85">
              Quonx sits safely in front of your wallet on X Layer (Chain 196). Every time a website asks you to send tokens or sign a message, Quonx translates it into plain English and scores the risk automatically — 100% free, with no account signup or API keys needed.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <div className="font-mono text-xs font-bold text-[#C8FF3D]">01. INSTALL</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Add the Manifest V3 extension to Chrome, Brave, or Mises Browser.
                </p>
              </div>
              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <div className="font-mono text-xs font-bold text-[#C8FF3D]">02. LOCK VAULT</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Set a passphrase to generate your encrypted post-quantum Guardian Key.
                </p>
              </div>
              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <div className="font-mono text-xs font-bold text-[#C8FF3D]">03. SIGN SAFELY</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Get instant Safe / Caution / Danger verdicts before every signature.
                </p>
              </div>
            </div>
          </article>
        )}

        {active === "verdicts" && (
          <article className="qx-slab rounded-2xl p-6 sm:p-8">
            <span className="font-mono text-xs font-semibold text-[#C8FF3D]">
              02 // VERDICTS
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
              Understanding Safe, Caution, and Danger
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#F4F5F0]/85">
              Every transaction or signature gets a clear color-coded verdict based on the website domain, value sent, and hidden permissions requested.
            </p>

            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-[#C8FF3D]/30 bg-[#C8FF3D]/[0.08] p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#C8FF3D]">
                  <span className="h-2 w-2 rounded-full bg-[#C8FF3D]" />
                  SAFE (Score 0–29)
                </div>
                <p className="mt-1.5 text-sm text-[#F4F5F0]/85">
                  Everyday low-risk actions — like sending 0.05 OKB (under your 0.1 OKB threshold) or signing a normal login message on a verified website. Executes instantly on the fast path.
                </p>
              </div>

              <div className="rounded-xl border border-[#FFB020]/30 bg-[#FFB020]/[0.08] p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#FFB020]">
                  <span className="h-2 w-2 rounded-full bg-[#FFB020]" />
                  CAUTION (Score 30–69)
                </div>
                <p className="mt-1.5 text-sm text-[#F4F5F0]/85">
                  Actions that deserve a second look — such as interacting with an unverified or newly deployed contract, sending more than 0.1 OKB, or granting a limited token approval. Requires your ML-DSA-65 Guardian confirmation.
                </p>
              </div>

              <div className="rounded-xl border border-[#FF3B5C]/35 bg-[#FF3B5C]/[0.08] p-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#FF3B5C]">
                  <span className="h-2 w-2 rounded-full bg-[#FF3B5C]" />
                  DANGER (Score 70–100)
                </div>
                <p className="mt-1.5 text-sm text-[#F4F5F0]/85">
                  High-risk drainer patterns — unlimited token approvals, Permit2 signatures, NFT full-collection approvals, fake lookalike domains, or legacy blind-hash <code className="font-mono text-xs">eth_sign</code> prompts (blocked by default).
                </p>
              </div>
            </div>
          </article>
        )}

        {active === "guardian-recovery" && (
          <article className="qx-slab rounded-2xl p-6 sm:p-8">
            <span className="font-mono text-xs font-semibold text-[#C8FF3D]">
              03 // GUARDIAN KEY &amp; RECOVERY
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
              Your Post-Quantum Guardian Key &amp; 48-Hour Recovery
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#F4F5F0]/85">
              Regular wallet keys (ECDSA) keep small everyday transfers effortless. Your Quonx Guardian Key uses FIPS-204 ML-DSA-65 — a NIST-standardized post-quantum lattice signature verified natively on X Layer — as a second lock on high-risk moves.
            </p>

            <div className="mt-5 space-y-3 text-sm text-[#F4F5F0]/85">
              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <h3 className="font-semibold text-[#F4F5F0]">Why two keys?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#8A919E]">
                  If a scammer ever steals your regular wallet key, they still cannot drain large funds, approve tokens, or change your security policy because your Smart Account demands an ML-DSA-65 Guardian signature on-chain.
                </p>
              </div>
              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <h3 className="font-semibold text-[#F4F5F0]">What if I lose my Guardian Key or passphrase?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#8A919E]">
                  Your funds are never permanently trapped. Your primary wallet can start a <strong className="text-[#C8FF3D]">48-hour timelocked recovery</strong> to register a brand-new Guardian Key. During those 48 hours, if you still have your active Guardian Key and an attacker tried a fake recovery, you can cancel it immediately.
                </p>
              </div>
            </div>
          </article>
        )}

        {active === "supported-checks" && (
          <article className="qx-slab rounded-2xl p-6 sm:p-8">
            <span className="font-mono text-xs font-semibold text-[#C8FF3D]">
              04 // SUPPORTED CHECKS
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
              What Quonx catches automatically
            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <h3 className="text-sm font-semibold text-[#F4F5F0]">Token Approvals</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Flags unlimited ERC-20 approvals (<code className="font-mono text-[#C8FF3D]">approve</code> / <code className="font-mono text-[#C8FF3D]">increaseAllowance</code>) so a compromised contract can&apos;t empty your stablecoins later.
                </p>
              </div>

              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <h3 className="text-sm font-semibold text-[#F4F5F0]">Gasless Permits (EIP-2612 &amp; Permit2)</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Decodes off-chain single and batch Permit2 signatures that let drainers move tokens with zero gas cost to you.
                </p>
              </div>

              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <h3 className="text-sm font-semibold text-[#F4F5F0]">NFT Full-Collection Approvals</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Catches <code className="font-mono text-[#FFB020]">setApprovalForAll(true)</code> and zero-price Seaport orders that hand over your entire NFT collection.
                </p>
              </div>

              <div className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4">
                <h3 className="text-sm font-semibold text-[#F4F5F0]">Fake &amp; Lookalike Domains</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E]">
                  Detects typosquats (like <code className="font-mono text-[#FF3B5C]">okx-xlayer.xyz</code>), punycode (<code className="font-mono text-[#FF3B5C]">xn--</code>), Cyrillic/Greek lookalike letters, and Sign-In With Ethereum (SIWE) domain spoofing.
                </p>
              </div>
            </div>
          </article>
        )}

        {active === "faq" && (
          <article className="qx-slab rounded-2xl p-6 sm:p-8">
            <span className="font-mono text-xs font-semibold text-[#C8FF3D]">
              05 // FAQ
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0]">
              Frequently Asked Questions
            </h2>

            <div className="mt-5 space-y-4">
              {[
                {
                  q: "Is Quonx really free?",
                  a: "Yes. Quonx is 100% free and open source under the MIT license — completely free for every user, with no signups or API keys required.",
                },
                {
                  q: "Does Quonx ever see my seed phrase or private key?",
                  a: "Never. Your regular wallet keeps its own keys, and your ML-DSA-65 Guardian Key is encrypted locally inside your browser using your passphrase (PBKDF2 + AES-256-GCM).",
                },
                {
                  q: "Why X Layer (Chain 196)?",
                  a: "X Layer includes a native ML-DSA-65 post-quantum verification precompile at 0x786c...0100 that verifies lattice signatures on-chain for roughly 9,006 gas instead of millions of gas in Solidity.",
                },
                {
                  q: "Does it work on mobile?",
                  a: "Yes. You can load the Manifest V3 extension in Mises Browser on Android/iOS, and the entire web simulator is built for mobile screens.",
                },
                {
                  q: "What happens if an ERC-4337 bundler is offline?",
                  a: "Your Quonx Smart Account includes a direct execution path with identical ECDSA + ML-DSA-65 checks, so you can always access your funds without relying on any third-party bundler.",
                },
              ].map((item) => (
                <div
                  key={item.q}
                  className="rounded-xl border border-[#F4F5F0]/[0.07] bg-[#07080A] p-4"
                >
                  <h3 className="text-sm font-semibold text-[#F4F5F0]">{item.q}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8A919E] sm:text-sm">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
