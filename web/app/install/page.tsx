import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Install Extension & Smart Account — Quonx",
  description:
    "Install the Quonx Manifest V3 browser extension in Chrome, Brave, or Mises Browser and activate your ML-DSA-65 Guardian Key on X Layer.",
};

const GITHUB_URL = "https://github.com/gsas-bit23/quantumshield";

const EXTENSION_STEPS = [
  {
    num: "01",
    title: "Clone & Build the Extension",
    body: "Grab the open-source repository and compile the Manifest V3 bundle into extension/dist/.",
    code: "git clone https://github.com/gsas-bit23/quantumshield.git\ncd quantumshield/packages/risk-engine && pnpm install && pnpm build\ncd ../../extension && pnpm install && pnpm build",
  },
  {
    num: "02",
    title: "Load Unpacked in Chrome, Brave, or Mises Browser",
    body: "Open chrome://extensions (or brave://extensions / Mises Extensions Manager), toggle Developer Mode on, click Load Unpacked, and select extension/dist/.",
    code: null,
  },
  {
    num: "03",
    title: "Create Your Encrypted Guardian Vault",
    body: "Open the Quonx extension popup and set a strong passphrase (8+ characters). Your 32-byte ML-DSA-65 seed is encrypted locally with PBKDF2-SHA256 (210,000 iterations) + AES-256-GCM — plaintext keys never touch storage.",
    code: null,
  },
  {
    num: "04",
    title: "Pair Your X Layer Smart Account (Chain 196)",
    body: "Copy your Guardian Public Key Hash (pkHash) from the extension and register it on your Quonx Smart Account on X Layer. Small sends stay instant; risky approvals and high-value moves require your ML-DSA-65 co-signature.",
    code: null,
  },
] as const;

export default function InstallPage() {
  return (
    <div className="qx-ambient-canvas">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C8FF3D]">
            100% Free &amp; Open Source
          </span>
          <h1 className="font-display mt-2 text-3xl font-bold tracking-[-0.04em] text-[#F4F5F0] sm:text-5xl">
            Install Quonx in minutes.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#8A919E] sm:text-base">
            Works alongside MetaMask, OKX Wallet, and any EIP-6963 wallet in Chrome, Brave, and Mises Browser (mobile).
          </p>
        </div>

        {/* Browser Support Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          {["Chrome (Desktop)", "Brave Browser", "Mises Browser (Mobile)", "Manifest V3"].map(
            (badge) => (
              <span
                key={badge}
                className="rounded-lg border border-[#F4F5F0]/[0.08] bg-[#0E1014] px-3 py-1.5 font-mono text-xs font-medium text-[#F4F5F0]"
              >
                {badge}
              </span>
            )
          )}
        </div>

        {/* Hardware Step Cards */}
        <div className="mt-10 space-y-4">
          {EXTENSION_STEPS.map((step) => (
            <div key={step.num} className="qx-slab rounded-2xl p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C8FF3D]/35 bg-[#15181F] font-mono text-xs font-bold text-[#C8FF3D]">
                  {step.num}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#F4F5F0]">
                    {step.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#8A919E]">
                    {step.body}
                  </p>
                  {step.code && (
                    <pre className="mt-4 overflow-x-auto rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4 font-mono text-xs leading-relaxed text-[#C8FF3D]">
                      <code>{step.code}</code>
                    </pre>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Vault Security + Smart Account Protection Grid */}
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="qx-slab rounded-2xl p-6">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C8FF3D]">
              Local Vault Security
            </div>
            <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.02em] text-[#F4F5F0]">
              Passphrase-Encrypted ML-DSA-65 Key
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#8A919E]">
              <li>• WebCrypto PBKDF2-SHA256 (210,000 iterations) + AES-256-GCM</li>
              <li>• Fresh random 16-byte salt &amp; 12-byte IV per vault</li>
              <li>• Plaintext seed &amp; passphrase buffers zeroized immediately</li>
              <li>• Never stored in localStorage or transmitted to any server</li>
            </ul>
          </div>

          <div className="qx-slab rounded-2xl p-6">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FFB020]">
              Smart Account on X Layer (Chain 196)
            </div>
            <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.02em] text-[#F4F5F0]">
              Hybrid ECDSA + Post-Quantum Protection
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#8A919E]">
              <li>• Fast ECDSA-only path for small sends (&le; 0.1 OKB)</li>
              <li>• ML-DSA-65 required for approvals, permits &amp; large sends</li>
              <li>• Native X Layer precompile verification (~9,006 gas)</li>
              <li>• Built-in 48-hour timelocked recovery if you lose your key</li>
            </ul>
          </div>
        </div>

        {/* Audited & Mainnet Ready Bar */}
        <div className="qx-slab-volt mt-8 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#C8FF3D]">
                <span className="h-2 w-2 rounded-full bg-[#C8FF3D]" />
                Audited &amp; Ready for X Layer Mainnet
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#F4F5F0]/85">
                All smart contracts pass 34 Foundry tests (including fuzz suites) and 21 Risk Engine tests, with every Critical, High, Medium, and Low finding remediated in{" "}
                <code className="font-mono text-xs text-[#C8FF3D]">docs/AUDIT.md</code>.
              </p>
            </div>
            <div className="flex shrink-0 gap-3">
              <a
                href={`${GITHUB_URL}/blob/main/docs/AUDIT.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="qx-btn-slate inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs"
              >
                View Audit Report
              </a>
              <Link
                href="/docs"
                className="qx-btn-volt inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs"
              >
                User Docs
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
