import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Install Extension & Smart Account — QuantumShield",
  description:
    "Install the QuantumShield Manifest V3 browser extension in Chrome, Brave, or Mises Browser and activate your ML-DSA-65 Guardian Key on X Layer.",
};

const GITHUB_URL = "https://github.com/gsas-bit23/quantumshield";

const EXTENSION_STEPS = [
  {
    num: "1",
    title: "Clone & Build the Extension",
    body: "Grab the open-source repository and compile the Manifest V3 bundle into extension/dist/.",
    code: "git clone https://github.com/gsas-bit23/quantumshield.git\ncd quantumshield/packages/risk-engine && pnpm install && pnpm build\ncd ../../extension && pnpm install && pnpm build",
  },
  {
    num: "2",
    title: "Load Unpacked in Chrome, Brave, or Mises Browser",
    body: "Open chrome://extensions (or brave://extensions / Mises Extensions Manager), toggle Developer Mode on, click Load Unpacked, and select quantumshield/extension/dist/.",
    code: null,
  },
  {
    num: "3",
    title: "Create Your Encrypted Guardian Key Vault",
    body: "Open the QuantumShield extension popup and set a strong passphrase (8+ characters). Your 32-byte ML-DSA-65 seed is encrypted locally with PBKDF2-SHA256 (210,000 iterations) + AES-256-GCM — plaintext keys never touch storage.",
    code: null,
  },
  {
    num: "4",
    title: "Connect Your X Layer Smart Account (Chain 196)",
    body: "Copy your Guardian Public Key Hash (pkHash) from the extension and pair it with your QuantumShield Smart Account on X Layer. Small transfers stay fast; risky approvals and large moves require your Guardian co-signature.",
    code: null,
  },
] as const;

export default function InstallPage() {
  return (
    <div className="qs-grid-bg">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
            100% Free &amp; Open Source
          </span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F8FAFC] sm:text-4xl">
            Install QuantumShield in minutes.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            Works alongside MetaMask, OKX Wallet, and EIP-6963 wallets in Chrome, Brave, and Mises Browser (mobile).
          </p>
        </div>

        {/* Browser Support Pills */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          {["Chrome (Desktop)", "Brave Browser", "Mises Browser (Mobile)", "Manifest V3"].map(
            (badge) => (
              <span
                key={badge}
                className="rounded-lg border border-white/[0.08] bg-[#11131C] px-3 py-1.5 text-xs font-medium text-[#CBD5E1]"
              >
                {badge}
              </span>
            )
          )}
        </div>

        {/* Visual Step Cards */}
        <div className="mt-10 space-y-4">
          {EXTENSION_STEPS.map((step) => (
            <div key={step.num} className="qs-card rounded-2xl p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#6366F1] font-mono text-sm font-bold text-[#FFFFFF]">
                  {step.num}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold text-[#F8FAFC] sm:text-lg">
                    {step.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
                    {step.body}
                  </p>
                  {step.code && (
                    <pre className="mt-4 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#090A0F] p-4 font-mono text-xs leading-relaxed text-[#38BDF8]">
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
          <div className="qs-card rounded-2xl p-6">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#10B981]">
              Local Vault Security
            </div>
            <h3 className="mt-2 text-lg font-semibold text-[#F8FAFC]">
              Passphrase-Encrypted ML-DSA-65 Key
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>• WebCrypto PBKDF2-SHA256 (210,000 iterations) + AES-256-GCM</li>
              <li>• Fresh random 16-byte salt &amp; 12-byte IV per vault</li>
              <li>• Plaintext seed &amp; passphrase buffers zeroized immediately</li>
              <li>• Never stored in localStorage or sent to any server</li>
            </ul>
          </div>

          <div className="qs-card rounded-2xl p-6">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Smart Account on X Layer (Chain 196)
            </div>
            <h3 className="mt-2 text-lg font-semibold text-[#F8FAFC]">
              Hybrid ECDSA + Post-Quantum Protection
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#94A3B8]">
              <li>• Fast ECDSA-only path for small sends (&le; 0.1 OKB)</li>
              <li>• ML-DSA-65 required for approvals, permits &amp; large sends</li>
              <li>• Native X Layer precompile verification (~9,006 gas)</li>
              <li>• Built-in 48-hour timelocked recovery if you lose your key</li>
            </ul>
          </div>
        </div>

        {/* Audit & Mainnet Readiness Notice */}
        <div className="mt-8 rounded-2xl border border-[#10B981]/30 bg-[#10B981]/[0.07] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10B981]">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                Audited &amp; Ready for X Layer Mainnet
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                All smart contracts pass 34 Foundry tests (including fuzz tests) and 21 Risk Engine tests, with every Critical, High, Medium, and Low finding remediated in{" "}
                <code className="font-mono text-xs text-[#F8FAFC]">docs/AUDIT.md</code>. Ready for X Layer Mainnet (Chain 196) deployment.
              </p>
            </div>
            <div className="flex shrink-0 gap-3">
              <a
                href={`${GITHUB_URL}/blob/main/docs/AUDIT.md`}
                target="_blank"
                rel="noopener noreferrer"
                className="qs-btn-secondary inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold"
              >
                View Audit Report
              </a>
              <Link
                href="/docs"
                className="qs-btn-primary inline-flex h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold"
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
