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
      return { bg: "rgba(200, 255, 61, 0.12)", fg: "#C8FF3D", border: "rgba(200, 255, 61, 0.36)" };
    case "CAUTION":
      return { bg: "rgba(255, 176, 32, 0.13)", fg: "#FFB020", border: "rgba(255, 176, 32, 0.38)" };
    case "DANGER":
      return { bg: "rgba(255, 59, 92, 0.14)", fg: "#FF3B5C", border: "rgba(255, 59, 92, 0.44)" };
  }
}

function shortHash(hash: string | null): string {
  if (!hash) return "Not initialized";
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}

function QuonxMiniMark(): React.ReactElement {
  return (
    <svg width="28" height="28" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="qx-pop-volt" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C8FF3D" />
          <stop offset="100%" stopColor="#7CE81E" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="15" fill="#0E1014" stroke="#262B36" strokeWidth="1.6" />
      <polygon points="32,8 53,20 53,44 32,56 11,44 11,20" fill="#07080A" stroke="url(#qx-pop-volt)" strokeWidth="2.6" strokeLinejoin="round" />
      <polygon points="32,17 45,24.5 45,39.5 32,47 19,39.5 19,24.5" fill="#0E1014" stroke="#C8FF3D" strokeOpacity="0.45" strokeWidth="1.3" />
      <circle cx="32" cy="32" r="4.5" fill="#07080A" stroke="url(#qx-pop-volt)" strokeWidth="2" />
      <circle cx="32" cy="32" r="1.8" fill="#C8FF3D" />
    </svg>
  );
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
      <div style={{ padding: 18, fontSize: 13, color: "#8A919E", background: "#07080A" }}>
        Initializing Quonx Guardian...
      </div>
    );
  }

  return (
    <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 12, background: "#07080A", color: "#F4F5F0" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid rgba(244, 245, 240, 0.08)",
          paddingBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <QuonxMiniMark />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: -0.5, lineHeight: 1.1 }}>
              quon<span style={{ color: "#C8FF3D" }}>x</span>
            </div>
            <div style={{ fontSize: 10.5, color: "#8A919E", fontFamily: "monospace", marginTop: 2 }}>
              X LAYER ML-DSA-65 GUARDIAN
            </div>
          </div>
        </div>
        <button
          disabled={busy}
          onClick={() => handleAction({ type: "TOGGLE_PROTECTION", enabled: !state.protectionEnabled })}
          style={{
            background: state.protectionEnabled ? "#C8FF3D" : "#15181F",
            color: state.protectionEnabled ? "#07080A" : "#8A919E",
            border: state.protectionEnabled ? "none" : "1px solid rgba(244, 245, 240, 0.12)",
            borderRadius: 999,
            padding: "5px 12px",
            fontSize: 10.5,
            fontWeight: 700,
            fontFamily: "monospace",
            letterSpacing: 0.4,
            cursor: "pointer",
          }}
        >
          {state.protectionEnabled ? "ACTIVE" : "PAUSED"}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: "rgba(255, 59, 92, 0.14)",
            border: "1px solid rgba(255, 59, 92, 0.45)",
            color: "#FF8599",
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
          background: "#0E1014",
          border: "1px solid rgba(244, 245, 240, 0.08)",
          borderRadius: 12,
          padding: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#F4F5F0" }}>ML-DSA-65 Guardian Vault</span>
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              fontFamily: "monospace",
              color: state.vaultUnlocked ? "#C8FF3D" : "#FFB020",
            }}
          >
            {state.vaultUnlocked ? "UNLOCKED" : state.vaultExists ? "LOCKED" : "NOT CREATED"}
          </span>
        </div>
        <div style={{ fontSize: 11, color: "#8A919E", marginBottom: 8, fontFamily: "monospace" }}>
          pkHash: <span style={{ color: "#F4F5F0" }}>{shortHash(state.guardianPkHash)}</span>
        </div>

        {state.vaultUnlocked ? (
          <button
            disabled={busy}
            onClick={() => handleAction({ type: "VAULT_LOCK" })}
            style={{
              width: "100%",
              padding: "7px 10px",
              borderRadius: 8,
              border: "1px solid rgba(244, 245, 240, 0.12)",
              background: "#15181F",
              color: "#F4F5F0",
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
                background: "#07080A",
                border: "1px solid rgba(244, 245, 240, 0.12)",
                color: "#F4F5F0",
                borderRadius: 8,
                padding: "6px 8px",
                fontSize: 12,
                outline: "none",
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
                padding: "6px 12px",
                borderRadius: 8,
                border: "none",
                background: "#C8FF3D",
                color: "#07080A",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                opacity: passphrase.length < 8 ? 0.45 : 1,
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
          <div style={{ fontSize: 11.5, fontWeight: 700, fontFamily: "monospace", color: "#FF3B5C" }}>
            PENDING GUARDIAN REVIEW ({state.pendingRequests.length})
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
                  <span style={{ fontWeight: 700, fontFamily: "monospace", color: palette.fg }}>
                    {req.assessment.verdict} (Score {req.assessment.score})
                  </span>
                  <span style={{ color: "#F4F5F0", fontFamily: "monospace" }}>{req.method}</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4, color: "#F4F5F0" }}>
                  {req.assessment.headline}
                </div>
                <div style={{ fontSize: 11, color: "#8A919E", marginBottom: 6 }}>
                  Origin: {req.origin}
                </div>
                {req.assessment.reasons.slice(0, 3).map((r, i) => (
                  <div key={i} style={{ fontSize: 11, color: "#F4F5F0", marginBottom: 2 }}>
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
                      borderRadius: 7,
                      border: "none",
                      background: "#FF3B5C",
                      color: "#FFFFFF",
                      fontSize: 12,
                      fontWeight: 700,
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
                      borderRadius: 7,
                      border: "1px solid rgba(200, 255, 61, 0.35)",
                      background: "#15181F",
                      color: "#C8FF3D",
                      fontSize: 12,
                      fontWeight: 700,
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
          background: "#0E1014",
          border: "1px solid rgba(244, 245, 240, 0.08)",
          borderRadius: 12,
          padding: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#F4F5F0" }}>Live Simulation Mode</div>
            <div style={{ fontSize: 10.5, color: "#8A919E" }}>
              Prompt review even on SAFE low-risk calls
            </div>
          </div>
          <input
            type="checkbox"
            checked={state.liveSimulationEnabled}
            onChange={(e) => handleAction({ type: "TOGGLE_SIMULATION", enabled: e.target.checked })}
            style={{ accentColor: "#C8FF3D" }}
          />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            disabled={busy}
            onClick={() => handleAction({ type: "RUN_DEMO_SIMULATION", scenario: "safe_transfer" })}
            style={{
              flex: 1,
              padding: "6px 8px",
              borderRadius: 7,
              border: "1px solid rgba(200, 255, 61, 0.32)",
              background: "rgba(200, 255, 61, 0.1)",
              color: "#C8FF3D",
              fontSize: 11,
              fontWeight: 700,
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
              borderRadius: 7,
              border: "1px solid rgba(255, 59, 92, 0.36)",
              background: "rgba(255, 59, 92, 0.12)",
              color: "#FF3B5C",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Test Phishing Tx
          </button>
        </div>
      </div>

      {/* Recent Verdicts */}
      <div>
        <div style={{ fontSize: 11.5, fontWeight: 700, fontFamily: "monospace", marginBottom: 6, color: "#8A919E" }}>
          RECENT VERDICTS ({state.recentVerdicts.length})
        </div>
        {state.recentVerdicts.length === 0 ? (
          <div style={{ fontSize: 11, color: "#8A919E", padding: "8px 0" }}>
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
                    background: "#0E1014",
                    border: "1px solid rgba(244, 245, 240, 0.08)",
                    borderRadius: 9,
                    padding: "7px 9px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        fontFamily: "monospace",
                        padding: "2px 6px",
                        borderRadius: 4,
                        background: palette.bg,
                        color: palette.fg,
                        border: `1px solid ${palette.border}`,
                      }}
                    >
                      {v.assessment.verdict} · {v.assessment.score}
                    </span>
                    <span style={{ fontSize: 10, fontFamily: "monospace", color: "#8A919E" }}>{v.decision}</span>
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 4, color: "#F4F5F0" }}>
                    {v.assessment.headline}
                  </div>
                  <div style={{ fontSize: 10, color: "#8A919E", fontFamily: "monospace" }}>{v.origin}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Security Mode Indicator */}
      <div
        style={{
          fontSize: 10,
          fontFamily: "monospace",
          color: "#8A919E",
          borderTop: "1px solid rgba(244, 245, 240, 0.08)",
          paddingTop: 8,
        }}
      >
        Quonx • <strong style={{ color: "#C8FF3D" }}>{state.attestationConfig.mode}</strong> • PBKDF2-210k AES-GCM
        <div style={{ marginTop: 6, display: "flex", gap: 12 }}>
          <a href="https://quonx.vercel.app/docs" target="_blank" rel="noreferrer" style={{ color: "#C8FF3D" }}>Docs</a>
          <a href="https://github.com/gsas-bit23/quonx" target="_blank" rel="noreferrer" style={{ color: "#C8FF3D" }}>GitHub</a>
        </div>
      </div>
    </div>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<PopupApp />);
}
