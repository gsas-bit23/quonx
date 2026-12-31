import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { ExtensionStateSnapshot, VerdictHistoryItem } from "./protocol.js";

function sendBg<T = { ok: boolean; state?: ExtensionStateSnapshot; error?: string }>(
  msg: Record<string, unknown>
): Promise<T> {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (response: T) => {
      resolve(response);
    });
  });
}

function verdictColor(verdict: "SAFE" | "CAUTION" | "DANGER"): { bg: string; fg: string; border: string } {
  switch (verdict) {
    case "SAFE":
      return { bg: "rgba(16, 185, 129, 0.14)", fg: "#34d399", border: "rgba(16, 185, 129, 0.4)" };
    case "CAUTION":
      return { bg: "rgba(245, 158, 11, 0.14)", fg: "#fbbf24", border: "rgba(245, 158, 11, 0.4)" };
    case "DANGER":
      return { bg: "rgba(239, 68, 68, 0.16)", fg: "#f87171", border: "rgba(239, 68, 68, 0.45)" };
  }
}

function shortHash(hash: string | null): string {
  if (!hash) return "Not initialized";
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}

function PopupApp(): React.ReactElement {
  const [state, setState] = useState<ExtensionStateSnapshot | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const res = await sendBg({ type: "GET_STATE" });
    if (res?.ok && res.state) {
      setState(res.state);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleAction = async (msg: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await sendBg(msg);
      if (!res?.ok) {
        setError(res?.error ?? "Operation failed.");
      } else if (res.state) {
        setState(res.state);
        if (msg.type === "VAULT_CREATE" || msg.type === "VAULT_UNLOCK") {
          setPassphrase("");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (
      <div style={{ padding: 18, fontSize: 13, color: "#94a3b8" }}>
        Initializing QuantumShield Guardian...
      </div>
    );
  }

  return (
    <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #1e293b",
          paddingBottom: 10,
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: 0.2 }}>
            QuantumShield
          </div>
          <div style={{ fontSize: 11, color: "#94a3b8" }}>
            X Layer ML-DSA-65 Guardian
          </div>
        </div>
        <button
          disabled={busy}
          onClick={() => handleAction({ type: "TOGGLE_PROTECTION", enabled: !state.protectionEnabled })}
          style={{
            background: state.protectionEnabled ? "#059669" : "#334155",
            color: "#fff",
            border: "none",
            borderRadius: 999,
            padding: "5px 12px",
            fontSize: 11,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {state.protectionEnabled ? "ACTIVE" : "PAUSED"}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.14)",
            border: "1px solid rgba(239, 68, 68, 0.45)",
            color: "#fca5a5",
            borderRadius: 8,
            padding: "8px 10px",
            fontSize: 12,
          }}
        >
          {error}
        </div>
      )}

      {/* Encrypted ML-DSA-65 Guardian Vault */}
      <div
        style={{
          background: "#111827",
          border: "1px solid #1f2937",
          borderRadius: 10,
          padding: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600 }}>ML-DSA-65 Guardian Vault</span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: state.vaultUnlocked ? "#34d399" : "#fbbf24",
            }}
          >
            {state.vaultUnlocked ? "UNLOCKED" : state.vaultExists ? "LOCKED" : "NOT CREATED"}
          </span>
        </div>
        <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 8, fontFamily: "monospace" }}>
          pkHash: {shortHash(state.guardianPkHash)}
        </div>

        {state.vaultUnlocked ? (
          <button
            disabled={busy}
            onClick={() => handleAction({ type: "VAULT_LOCK" })}
            style={{
              width: "100%",
              padding: "7px 10px",
              borderRadius: 7,
              border: "1px solid #334155",
              background: "#1e293b",
              color: "#e2e8f0",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Lock Guardian Vault (Zeroize Key)
          </button>
        ) : (
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="password"
              placeholder={state.vaultExists ? "Enter vault passphrase" : "Create passphrase (8+ chars)"}
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              style={{
                flex: 1,
                background: "#0a0d14",
                border: "1px solid #334155",
                color: "#e2e8f0",
                borderRadius: 7,
                padding: "6px 8px",
                fontSize: 12,
              }}
            />
            <button
              disabled={busy || passphrase.length < 8}
              onClick={() =>
                handleAction({
                  type: state.vaultExists ? "VAULT_UNLOCK" : "VAULT_CREATE",
                  passphrase,
                })
              }
              style={{
                padding: "6px 11px",
                borderRadius: 7,
                border: "none",
                background: "#2563eb",
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                opacity: passphrase.length < 8 ? 0.5 : 1,
              }}
            >
              {state.vaultExists ? "Unlock" : "Create"}
            </button>
          </div>
        )}
      </div>

      {/* Pending Approvals */}
      {state.pendingRequests.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#f87171" }}>
            Pending Guardian Review ({state.pendingRequests.length})
          </div>
          {state.pendingRequests.map((req) => {
            const palette = verdictColor(req.assessment.verdict);
            return (
              <div
                key={req.id}
                style={{
                  background: palette.bg,
                  border: `1px solid ${palette.border}`,
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, color: palette.fg }}>
                    {req.assessment.verdict} (Score {req.assessment.score})
                  </span>
                  <span style={{ color: "#cbd5e1" }}>{req.method}</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  {req.assessment.headline}
                </div>
                <div style={{ fontSize: 11, color: "#cbd5e1", marginBottom: 6 }}>
                  Origin: {req.origin}
                </div>
                {req.assessment.reasons.slice(0, 3).map((r, i) => (
                  <div key={i} style={{ fontSize: 11, color: "#e2e8f0", marginBottom: 2 }}>
                    • {r}
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button
                    disabled={busy}
                    onClick={() => handleAction({ type: "RESOLVE_PENDING", id: req.id, approve: false })}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "none",
                      background: "#dc2626",
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Block
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => handleAction({ type: "RESOLVE_PENDING", id: req.id, approve: true })}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #475569",
                      background: "#1e293b",
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    PQ Approve
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Simulation Toggle & Quick Test */}
      <div
        style={{
          background: "#111827",
          border: "1px solid #1f2937",
          borderRadius: 10,
          padding: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Live Simulation Mode</div>
            <div style={{ fontSize: 10, color: "#94a3b8" }}>
              Prompt review even on SAFE low-risk calls
            </div>
          </div>
          <input
            type="checkbox"
            checked={state.liveSimulationEnabled}
            onChange={(e) => handleAction({ type: "TOGGLE_SIMULATION", enabled: e.target.checked })}
          />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            disabled={busy}
            onClick={() => handleAction({ type: "RUN_DEMO_SIMULATION", scenario: "safe_transfer" })}
            style={{
              flex: 1,
              padding: "6px 8px",
              borderRadius: 6,
              border: "1px solid #065f46",
              background: "rgba(16,185,129,0.12)",
              color: "#34d399",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Test Safe Tx
          </button>
          <button
            disabled={busy}
            onClick={() => handleAction({ type: "RUN_DEMO_SIMULATION", scenario: "phishing_approve" })}
            style={{
              flex: 1,
              padding: "6px 8px",
              borderRadius: 6,
              border: "1px solid #991b1b",
              background: "rgba(239,68,68,0.12)",
              color: "#f87171",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Test Phishing Tx
          </button>
        </div>
      </div>

      {/* Recent Verdicts */}
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6, color: "#cbd5e1" }}>
          Recent Verdicts ({state.recentVerdicts.length})
        </div>
        {state.recentVerdicts.length === 0 ? (
          <div style={{ fontSize: 11, color: "#64748b", padding: "8px 0" }}>
            No intercepted requests yet. Use the simulation buttons above or connect to a dApp.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 160, overflowY: "auto" }}>
            {state.recentVerdicts.slice(0, 8).map((v: VerdictHistoryItem) => {
              const palette = verdictColor(v.assessment.verdict);
              return (
                <div
                  key={v.id}
                  style={{
                    background: "#111827",
                    border: "1px solid #1f2937",
                    borderRadius: 8,
                    padding: "7px 9px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: 4,
                        background: palette.bg,
                        color: palette.fg,
                        border: `1px solid ${palette.border}`,
                      }}
                    >
                      {v.assessment.verdict} · {v.assessment.score}
                    </span>
                    <span style={{ fontSize: 10, color: "#94a3b8" }}>{v.decision}</span>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 600, marginTop: 4 }}>
                    {v.assessment.headline}
                  </div>
                  <div style={{ fontSize: 10, color: "#64748b" }}>{v.origin}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Security Mode Indicator */}
      <div style={{ fontSize: 10, color: "#64748b", borderTop: "1px solid #1e293b", paddingTop: 8 }}>
        Attestation mode: <strong style={{ color: "#94a3b8" }}>{state.attestationConfig.mode}</strong> · PBKDF2-210k AES-GCM
      </div>
    </div>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<PopupApp />);
}
