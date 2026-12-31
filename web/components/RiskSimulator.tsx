"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ACTION_OPTIONS,
  SIMULATOR_PRESETS,
  evaluateScenario,
  type RiskVerdict,
  type SimulatorActionType,
  type SimulatorFormState,
} from "@/lib/risk-simulator";

const FLOW_STEPS = [
  {
    step: "01",
    title: "Intercept",
    desc: "Our MV3 extension catches every wallet prompt (EIP-1193 & EIP-6963) before it reaches your signer.",
    color: "#38BDF8",
  },
  {
    step: "02",
    title: "Decode & Score",
    desc: "Checks the website domain for typosquats/homoglyphs and decodes approvals, Permit2, and blind hashes.",
    color: "#F59E0B",
  },
  {
    step: "03",
    title: "Enforce On-Chain",
    desc: "Low-risk sends pass with ECDSA. Risky moves require your ML-DSA-65 Guardian key on X Layer (0x786c...0100).",
    color: "#10B981",
  },
] as const;

function verdictColors(verdict: RiskVerdict) {
  if (verdict === "SAFE") {
    return {
      text: "#10B981",
      bg: "rgba(16, 185, 129, 0.14)",
      border: "rgba(16, 185, 129, 0.35)",
      bar: "#10B981",
    };
  }
  if (verdict === "CAUTION") {
    return {
      text: "#F59E0B",
      bg: "rgba(245, 158, 11, 0.14)",
      border: "rgba(245, 158, 11, 0.35)",
      bar: "#F59E0B",
    };
  }
  return {
    text: "#EF4444",
    bg: "rgba(239, 68, 68, 0.14)",
    border: "rgba(239, 68, 68, 0.38)",
    bar: "#EF4444",
  };
}

export function RiskSimulator() {
  const [activePresetId, setActivePresetId] = useState<string>(SIMULATOR_PRESETS[0].id);
  const [form, setForm] = useState<SimulatorFormState>(SIMULATOR_PRESETS[0].state);

  const assessment = useMemo(() => evaluateScenario(form), [form]);
  const colors = verdictColors(assessment.verdict);

  function selectPreset(presetId: string) {
    const found = SIMULATOR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setForm({ ...found.state });
  }

  function updateField<K extends keyof SimulatorFormState>(key: K, value: SimulatorFormState[K]) {
    setActivePresetId("custom");
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const showAmountInput =
    form.actionType !== "permit2_signature" &&
    form.actionType !== "legacy_eth_sign" &&
    form.actionType !== "plain_message_sign";

  return (
    <div className="space-y-12">
      {/* Visual 3-Step Animated Flow */}
      <section>
        <div className="grid gap-4 md:grid-cols-3">
          {FLOW_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              className="qs-card relative rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.04)",
                    color: item.color,
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {item.step}
                </span>
                <span className="font-mono text-[11px] text-[#64748B]">
                  {idx < 2 ? "NEXT ->" : "ON-CHAIN"}
                </span>
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#F8FAFC]">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Interactive Live Simulator */}
      <section className="qs-card rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
              Interactive Risk Engine Playground
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#F8FAFC] sm:text-2xl">
              Try real attack &amp; safe scenarios live
            </h2>
          </div>
          <span className="font-mono text-xs text-[#64748B]">
            Runs 100% locally in your browser
          </span>
        </div>

        {/* Preset Buttons */}
        <div className="mt-5">
          <div className="mb-2.5 text-xs font-medium text-[#94A3B8]">
            Choose a preset scenario:
          </div>
          <div className="flex flex-wrap gap-2">
            {SIMULATOR_PRESETS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              const pColors = verdictColors(preset.shortTag);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id)}
                  className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-medium transition-all sm:text-sm"
                  style={{
                    backgroundColor: isSelected ? pColors.bg : "#161925",
                    border: `1px solid ${isSelected ? pColors.border : "rgba(255,255,255,0.08)"}`,
                    color: isSelected ? "#F8FAFC" : "#CBD5E1",
                  }}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: pColors.text }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Split Controls + Live Verdict */}
        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          {/* Left: Editable Form */}
          <div className="space-y-4 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-4 sm:p-5 lg:col-span-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Customize Request
            </div>

            <div>
              <label
                htmlFor="sim-domain"
                className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
              >
                Website Domain / Origin
              </label>
              <input
                id="sim-domain"
                type="text"
                value={form.domain}
                onChange={(e) => updateField("domain", e.target.value)}
                placeholder="https://xlayer.tech"
                className="w-full rounded-lg border border-white/[0.1] bg-[#11131C] px-3.5 py-2.5 font-mono text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none transition-colors focus:border-[#38BDF8]"
              />
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Try typosquats like <code className="text-[#94A3B8]">okx-xlayer.xyz</code>,{" "}
                <code className="text-[#94A3B8]">uniswapp.org</code>, or{" "}
                <code className="text-[#94A3B8]">xn--okx-123.com</code>.
              </p>
            </div>

            <div>
              <label
                htmlFor="sim-action"
                className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
              >
                Action Type
              </label>
              <select
                id="sim-action"
                value={form.actionType}
                onChange={(e) => updateField("actionType", e.target.value as SimulatorActionType)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#11131C] px-3.5 py-2.5 text-xs text-[#F8FAFC] outline-none transition-colors focus:border-[#38BDF8] sm:text-sm"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#11131C] text-[#F8FAFC]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {showAmountInput && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="sim-amount"
                    className="text-xs font-medium text-[#CBD5E1]"
                  >
                    OKB Value Sent
                  </label>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    Safe fast path &le; 0.1 OKB
                  </span>
                </div>
                <input
                  id="sim-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.okbAmount}
                  onChange={(e) => updateField("okbAmount", e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#11131C] px-3.5 py-2.5 font-mono text-xs text-[#F8FAFC] outline-none transition-colors focus:border-[#38BDF8]"
                />
              </div>
            )}

            <div className="rounded-lg border border-white/[0.06] bg-[#11131C] p-3 text-[11px] leading-relaxed text-[#94A3B8]">
              <span className="font-semibold text-[#F8FAFC]">Real Engine Parity:</span> Uses the exact domain homoglyph, Levenshtein typosquat, selector, and value threshold rules from{" "}
              <code className="font-mono text-[#38BDF8]">@quantumshield/risk-engine</code>.
            </div>
          </div>

          {/* Right: Live Verdict Output */}
          <div
            className="flex flex-col justify-between rounded-xl p-5 lg:col-span-7"
            style={{
              backgroundColor: "#161925",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div>
              {/* Top Verdict Badge + Score */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs font-bold"
                  style={{
                    backgroundColor: colors.bg,
                    color: colors.text,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: colors.text }}
                  />
                  {assessment.blocked ? "DANGER • BLOCKED" : assessment.verdict}
                </span>

                <div className="flex items-center gap-2 font-mono text-xs text-[#94A3B8]">
                  <span>Risk Score</span>
                  <span className="font-bold" style={{ color: colors.text }}>
                    {assessment.score} / 100
                  </span>
                </div>
              </div>

              {/* Risk Meter Bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#090A0F]">
                <motion.div
                  initial={false}
                  animate={{ width: `${Math.max(4, assessment.score)}%` }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: colors.bar }}
                />
              </div>

              {/* Plain-Language Headline & Explanation */}
              <h3 className="mt-5 text-lg font-bold text-[#F8FAFC] sm:text-xl">
                {assessment.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                {assessment.plainExplanation}
              </p>

              {/* Decoded Metadata */}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-white/[0.06] bg-[#0B0D14] px-3 py-2.5">
                  <div className="font-mono text-[10px] uppercase text-[#64748B]">
                    Decoded Action
                  </div>
                  <div className="mt-0.5 truncate text-xs font-medium text-[#F8FAFC]">
                    {assessment.decodedAction}
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#0B0D14] px-3 py-2.5">
                  <div className="font-mono text-[10px] uppercase text-[#64748B]">
                    Parsed Hostname
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-medium text-[#F8FAFC]">
                    {assessment.hostname}
                  </div>
                </div>
              </div>

              {/* Reasons List */}
              <div className="mt-5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Triggered Signals ({assessment.reasons.length})
                </div>
                {assessment.reasons.length === 0 ? (
                  <div className="mt-2 rounded-lg border border-[#10B981]/25 bg-[#10B981]/10 px-3.5 py-2.5 text-xs text-[#A7F3D0]">
                    No risk flags triggered. Verified origin and safe transaction payload.
                  </div>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {assessment.reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-lg border border-white/[0.06] bg-[#0B0D14] px-3.5 py-2.5 text-xs leading-relaxed text-[#CBD5E1]"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* On-Chain Enforcement Footer */}
            <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#0B0D14] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#64748B]">
                    On-Chain Smart Account Enforcement
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                    {assessment.enforcement === "BLOCKED_HARD"
                      ? "Blocked at Extension Firewall (Never Signed)"
                      : assessment.enforcement === "ECDSA_PLUS_MLDSA65"
                        ? "ECDSA + ML-DSA-65 Guardian Co-Signature Required"
                        : "ECDSA-Only Fast Path (Instant Approval)"}
                  </div>
                </div>
                <span
                  className="rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold"
                  style={{
                    backgroundColor:
                      assessment.enforcement === "ECDSA_FAST_PATH"
                        ? "rgba(16, 185, 129, 0.14)"
                        : assessment.enforcement === "BLOCKED_HARD"
                          ? "rgba(239, 68, 68, 0.14)"
                          : "rgba(56, 189, 248, 0.14)",
                    color:
                      assessment.enforcement === "ECDSA_FAST_PATH"
                        ? "#10B981"
                        : assessment.enforcement === "BLOCKED_HARD"
                          ? "#EF4444"
                          : "#38BDF8",
                  }}
                >
                  {assessment.enforcement === "ECDSA_FAST_PATH"
                    ? "65 B ECDSA"
                    : assessment.enforcement === "BLOCKED_HARD"
                      ? "BLOCKED"
                      : "0x786c...0100 • ~9,006 gas"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
