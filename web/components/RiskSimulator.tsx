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
    tag: "INTERCEPT",
    title: "Catch every wallet prompt",
    desc: "Quonx's Manifest V3 extension wraps EIP-1193 and EIP-6963 providers at page start, intercepting transactions and signatures before your signer sees them.",
    color: "#F4F5F0",
    metric: "document_start • Nonce Bridge",
  },
  {
    step: "02",
    tag: "DECODE",
    title: "Translate & score locally",
    desc: "Checks website origins for typosquats, punycode, and Unicode homoglyphs, then decodes approvals, Permit2 traps, and blind hashes into plain English.",
    color: "#FFB020",
    metric: "SAFE / CAUTION / DANGER",
  },
  {
    step: "03",
    tag: "ENFORCE ON X LAYER",
    title: "Lock risky moves with ML-DSA-65",
    desc: "Low-risk sends (<= 0.1 OKB) stay instant on the ECDSA fast path. Risky actions require your 1,952-byte FIPS-204 Guardian key verified at 0x786c...0100.",
    color: "#C8FF3D",
    metric: "Chain 196 • ~9,006 gas",
  },
] as const;

function verdictColors(verdict: RiskVerdict) {
  if (verdict === "SAFE") {
    return {
      text: "#C8FF3D",
      bg: "rgba(200, 255, 61, 0.12)",
      border: "rgba(200, 255, 61, 0.34)",
      bar: "#C8FF3D",
    };
  }
  if (verdict === "CAUTION") {
    return {
      text: "#FFB020",
      bg: "rgba(255, 176, 32, 0.13)",
      border: "rgba(255, 176, 32, 0.36)",
      bar: "#FFB020",
    };
  }
  return {
    text: "#FF3B5C",
    bg: "rgba(255, 59, 92, 0.14)",
    border: "rgba(255, 59, 92, 0.42)",
    bar: "#FF3B5C",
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
      {/* 3-Step Scroll Choreography Pipeline: Intercept -> Decode -> Enforce on X Layer */}
      <section className="relative">
        <div className="mb-4 flex items-center justify-between font-mono text-[11px] text-[#8A919E]">
          <span>3-STAGE SECURITY PIPELINE</span>
          <span className="text-[#C8FF3D]">INTERCEPT &rarr; DECODE &rarr; ENFORCE</span>
        </div>

        <div className="relative grid gap-4 md:grid-cols-3">
          {/* Desktop horizontal precision signal beam */}
          <motion.div
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            style={{ originX: 0 }}
            className="pointer-events-none absolute left-10 right-10 top-10 hidden h-[1px] bg-gradient-to-r from-[#F4F5F0]/30 via-[#FFB020]/50 to-[#C8FF3D]/70 md:block"
          />

          {FLOW_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.42, delay: idx * 0.12, ease: "easeOut" }}
              className="qx-slab relative flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl font-mono text-xs font-bold"
                    style={{
                      backgroundColor: "#15181F",
                      color: item.color,
                      border: `1px solid ${item.color}44`,
                    }}
                  >
                    {item.step}
                  </span>
                  <span
                    className="font-mono text-[10px] font-bold tracking-wider"
                    style={{ color: item.color }}
                  >
                    {item.tag}
                  </span>
                </div>
                <h2 className="font-display mt-4 text-lg font-bold tracking-[-0.03em] text-[#F4F5F0]">
                  {item.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#8A919E] sm:text-sm">
                  {item.desc}
                </p>
              </div>
              <div className="mt-4 border-t border-[#F4F5F0]/[0.07] pt-3 font-mono text-[11px] text-[#8A919E]">
                {item.metric}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Interactive Live Quonx Risk Simulator */}
      <section className="qx-slab rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 border-b border-[#F4F5F0]/[0.08] pb-5 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#C8FF3D]">
              Quonx Risk Simulator
            </span>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-[-0.03em] text-[#F4F5F0] sm:text-3xl">
              Test live attacks &amp; safe transfers
            </h2>
          </div>
          <span className="font-mono text-xs text-[#8A919E]">
            100% local deterministic engine
          </span>
        </div>

        {/* 5 Live Preset Buttons */}
        <div className="mt-5">
          <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#8A919E]">
            Select a preset scenario:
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
                    backgroundColor: isSelected ? pColors.bg : "#15181F",
                    border: `1px solid ${isSelected ? pColors.border : "rgba(244, 245, 240, 0.08)"}`,
                    color: isSelected ? "#F4F5F0" : "#8A919E",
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

        {/* Split Controls + Live Verdict Readout */}
        <div className="mt-7 grid gap-6 lg:grid-cols-12">
          {/* Left: Custom Request Controls */}
          <div className="space-y-4 rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4 sm:p-5 lg:col-span-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#8A919E]">
              Customize Request
            </div>

            <div>
              <label
                htmlFor="sim-domain"
                className="mb-1.5 block text-xs font-medium text-[#F4F5F0]"
              >
                Website Domain / Origin
              </label>
              <input
                id="sim-domain"
                type="text"
                value={form.domain}
                onChange={(e) => updateField("domain", e.target.value)}
                placeholder="https://xlayer.tech"
                className="w-full rounded-lg border border-[#F4F5F0]/[0.12] bg-[#0E1014] px-3.5 py-2.5 font-mono text-xs text-[#F4F5F0] placeholder-[#8A919E] outline-none transition-colors focus:border-[#C8FF3D]"
              />
              <p className="mt-1.5 text-[11px] text-[#8A919E]">
                Try typosquats like <code className="text-[#F4F5F0]">okx-xlayer.xyz</code>,{" "}
                <code className="text-[#F4F5F0]">uniswapp.org</code>, or{" "}
                <code className="text-[#F4F5F0]">xn--okx-123.com</code>.
              </p>
            </div>

            <div>
              <label
                htmlFor="sim-action"
                className="mb-1.5 block text-xs font-medium text-[#F4F5F0]"
              >
                Action Type
              </label>
              <select
                id="sim-action"
                value={form.actionType}
                onChange={(e) => updateField("actionType", e.target.value as SimulatorActionType)}
                className="w-full rounded-lg border border-[#F4F5F0]/[0.12] bg-[#0E1014] px-3.5 py-2.5 text-xs text-[#F4F5F0] outline-none transition-colors focus:border-[#C8FF3D] sm:text-sm"
              >
                {ACTION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0E1014] text-[#F4F5F0]">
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
                    className="text-xs font-medium text-[#F4F5F0]"
                  >
                    OKB Value Sent
                  </label>
                  <span className="font-mono text-[11px] text-[#8A919E]">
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
                  className="w-full rounded-lg border border-[#F4F5F0]/[0.12] bg-[#0E1014] px-3.5 py-2.5 font-mono text-xs text-[#F4F5F0] outline-none transition-colors focus:border-[#C8FF3D]"
                />
              </div>
            )}

            <div className="rounded-lg border border-[#F4F5F0]/[0.07] bg-[#0E1014] p-3 text-[11px] leading-relaxed text-[#8A919E]">
              <span className="font-semibold text-[#F4F5F0]">Deterministic Engine Parity:</span> Runs the exact domain homoglyph, Levenshtein typosquat, selector, and threshold logic shipped in the Quonx extension.
            </div>
          </div>

          {/* Right: Live Verdict Telemetry Panel */}
          <div
            className="flex flex-col justify-between rounded-xl p-5 lg:col-span-7"
            style={{
              backgroundColor: "#15181F",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div>
              {/* Top Verdict Badge + Risk Score */}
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
                  {assessment.blocked ? "DANGER • HARD BLOCKED" : assessment.verdict}
                </span>

                <div className="flex items-center gap-2 font-mono text-xs text-[#8A919E]">
                  <span>RISK SCORE</span>
                  <span className="font-bold" style={{ color: colors.text }}>
                    {assessment.score} / 100
                  </span>
                </div>
              </div>

              {/* Risk Meter Bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#07080A]">
                <motion.div
                  initial={false}
                  animate={{ width: `${Math.max(4, assessment.score)}%` }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: colors.bar }}
                />
              </div>

              {/* Plain-English Verdict */}
              <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.02em] text-[#F4F5F0]">
                {assessment.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#F4F5F0]/85">
                {assessment.plainExplanation}
              </p>

              {/* Decoded Metadata */}
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-lg border border-[#F4F5F0]/[0.07] bg-[#07080A] px-3 py-2.5">
                  <div className="font-mono text-[10px] uppercase text-[#8A919E]">
                    Decoded Action
                  </div>
                  <div className="mt-0.5 truncate text-xs font-medium text-[#F4F5F0]">
                    {assessment.decodedAction}
                  </div>
                </div>
                <div className="rounded-lg border border-[#F4F5F0]/[0.07] bg-[#07080A] px-3 py-2.5">
                  <div className="font-mono text-[10px] uppercase text-[#8A919E]">
                    Parsed Hostname
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-medium text-[#F4F5F0]">
                    {assessment.hostname}
                  </div>
                </div>
              </div>

              {/* Triggered Risk Signals */}
              <div className="mt-5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8A919E]">
                  Triggered Signals ({assessment.reasons.length})
                </div>
                {assessment.reasons.length === 0 ? (
                  <div className="mt-2 rounded-lg border border-[#C8FF3D]/25 bg-[#C8FF3D]/[0.08] px-3.5 py-2.5 text-xs text-[#C8FF3D]">
                    No risk flags triggered. Verified origin and safe transaction payload.
                  </div>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {assessment.reasons.map((reason) => (
                      <li
                        key={reason}
                        className="rounded-lg border border-[#F4F5F0]/[0.07] bg-[#07080A] px-3.5 py-2.5 text-xs leading-relaxed text-[#F4F5F0]/85"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* On-Chain Enforcement Telemetry Footer */}
            <div className="mt-6 rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[10px] uppercase text-[#8A919E]">
                    On-Chain Smart Account Enforcement
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[#F4F5F0]">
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
                      assessment.enforcement === "BLOCKED_HARD"
                        ? "rgba(255, 59, 92, 0.14)"
                        : "rgba(200, 255, 61, 0.12)",
                    color:
                      assessment.enforcement === "BLOCKED_HARD"
                        ? "#FF3B5C"
                        : "#C8FF3D",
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
