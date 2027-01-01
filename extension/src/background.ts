import {
  analyzePersonalSign,
  analyzeTransaction,
  analyzeTypedData,
  generateMLDSA65Keypair,
  signAttestation,
  type Address,
  type Hex,
  type RiskAssessment,
  type SignedAttestation,
} from "@quantumshield/risk-engine";
import type {
  AttestationConfig,
  ExtensionStateSnapshot,
  InterceptPayload,
  PendingApprovalItem,
  VerdictHistoryItem,
} from "./protocol.js";
import { GuardianKeyVault } from "./vault.js";

const SETTINGS_STORAGE_KEY = "quantumshield_settings_v1";
const VERDICTS_STORAGE_KEY = "quantumshield_recent_verdicts_v1";
const MAX_VERDICT_HISTORY = 25;

const vault = new GuardianKeyVault();

let protectionEnabled = true;
let liveSimulationEnabled = false;
let attestationConfig: AttestationConfig = {
  mode: "REMOTE_PRODUCTION",
  serviceUrl: "https://attestation.quantumshield.xlayer.example/v1/attest",
  pinnedPkHash: "0x0000000000000000000000000000000000000000000000000000000000000000",
  allowLocalDemoSigner: false,
};

// Ephemeral dev-only demo signer (STRICTLY opt-in, never persisted, never enabled in production).
let ephemeralDemoSigner: ReturnType<typeof generateMLDSA65Keypair> | null = null;

interface PendingEntry {
  item: PendingApprovalItem;
  resolve: (result: { approved: boolean; reason?: string; assessment: RiskAssessment }) => void;
}

const pendingQueue = new Map<string, PendingEntry>();
let recentVerdicts: VerdictHistoryItem[] = [];

async function loadPersistedState(): Promise<void> {
  try {
    const stored = await chrome.storage.local.get([SETTINGS_STORAGE_KEY, VERDICTS_STORAGE_KEY]);
    const settings = stored[SETTINGS_STORAGE_KEY] as
      | Partial<{
          protectionEnabled: boolean;
          liveSimulationEnabled: boolean;
          attestationConfig: AttestationConfig;
        }>
      | undefined;

    if (settings) {
      if (typeof settings.protectionEnabled === "boolean") {
        protectionEnabled = settings.protectionEnabled;
      }
      if (typeof settings.liveSimulationEnabled === "boolean") {
        liveSimulationEnabled = settings.liveSimulationEnabled;
      }
      if (settings.attestationConfig) {
        attestationConfig = { ...attestationConfig, ...settings.attestationConfig };
      }
    }

    if (Array.isArray(stored[VERDICTS_STORAGE_KEY])) {
      recentVerdicts = (stored[VERDICTS_STORAGE_KEY] as VerdictHistoryItem[]).slice(0, MAX_VERDICT_HISTORY);
    }
  } catch {
    // Ignore storage bootstrap errors in non-extension contexts
  }
}

async function persistSettings(): Promise<void> {
  await chrome.storage.local.set({
    [SETTINGS_STORAGE_KEY]: {
      protectionEnabled,
      liveSimulationEnabled,
      attestationConfig,
    },
  });
}

async function recordVerdict(entry: VerdictHistoryItem): Promise<void> {
  recentVerdicts = [entry, ...recentVerdicts].slice(0, MAX_VERDICT_HISTORY);
  await chrome.storage.local.set({ [VERDICTS_STORAGE_KEY]: recentVerdicts });
}

function updateBadge(): void {
  const count = pendingQueue.size;
  if (typeof chrome !== "undefined" && chrome.action) {
    chrome.action.setBadgeText({ text: count > 0 ? String(count) : "" });
    chrome.action.setBadgeBackgroundColor({ color: count > 0 ? "#FF3B5C" : "#C8FF3D" });
  }
}

/**
 * Runs the QuantumShield risk engine against an intercepted EIP-1193 RPC call.
 */
export function evaluateInterceptedRpc(payload: InterceptPayload): RiskAssessment {
  const { method, params, origin } = payload;

  if (method === "eth_sendTransaction") {
    const tx = (params[0] ?? {}) as { to?: string; value?: string; data?: string };
    return analyzeTransaction({
      to: tx.to,
      value: tx.value ?? "0x0",
      data: tx.data ?? "0x",
      origin,
    });
  }

  if (
    method === "eth_signTypedData" ||
    method === "eth_signTypedData_v3" ||
    method === "eth_signTypedData_v4"
  ) {
    // Standard param order is [address, typedDataJson] for v3/v4, or [typedData, address] for legacy v1
    const typedDataParam =
      typeof params[1] === "string" || (typeof params[1] === "object" && params[1] !== null)
        ? params[1]
        : params[0];
    return analyzeTypedData({
      typedData: typedDataParam as string | Record<string, unknown>,
      origin,
    });
  }

  if (method === "eth_sign") {
    const msg = String(params[1] ?? params[0] ?? "");
    return analyzePersonalSign({
      method: "eth_sign",
      message: msg,
      origin,
    });
  }

  // personal_sign: params = [message, address]
  const message = String(params[0] ?? "");
  return analyzePersonalSign({
    method: "personal_sign",
    message,
    origin,
  });
}

/**
 * Requests a post-quantum ML-DSA-65 risk attestation for PQAttestationGuard-protected dApps.
 *
 * Security boundary (QS-03):
 * - Production mode queries a remote attestation backend and enforces pinned `pkHash` matching
 *   `AttestationRegistry.sol`, so compromising the user's browser never leaks the attestation signing key.
 * - Local demo signer mode is strictly opt-in (`allowLocalDemoSigner === true`) for local hackathon demos.
 */
export async function requestRiskAttestation(params: {
  caller: Address;
  target: Address;
  callDataHash: Hex;
  chainId: bigint;
  origin: string;
  assessment: RiskAssessment;
}): Promise<{ mode: "REMOTE_PRODUCTION" | "LOCAL_DEMO_ONLY"; signed: SignedAttestation }> {
  if (attestationConfig.mode === "REMOTE_PRODUCTION") {
    if (!attestationConfig.serviceUrl.startsWith("https://")) {
      throw new Error("Production attestation endpoint must use HTTPS.");
    }
    const resp = await fetch(attestationConfig.serviceUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caller: params.caller,
        target: params.target,
        callDataHash: params.callDataHash,
        chainId: params.chainId.toString(),
        origin: params.origin,
      }),
    });
    if (!resp.ok) {
      throw new Error(`Remote attestation service rejected request (HTTP ${resp.status}).`);
    }
    const body = (await resp.json()) as { signed: SignedAttestation };
    if (
      attestationConfig.pinnedPkHash !==
        "0x0000000000000000000000000000000000000000000000000000000000000000" &&
      body.signed.attestation.signerPkHash.toLowerCase() !==
        attestationConfig.pinnedPkHash.toLowerCase()
    ) {
      throw new Error("Remote attestation signerPkHash does not match pinned AttestationRegistry key!");
    }
    return { mode: "REMOTE_PRODUCTION", signed: body.signed };
  }

  // Strictly opt-in local demo signer (never active by default)
  if (!attestationConfig.allowLocalDemoSigner) {
    throw new Error("Local demo attestation signer is disabled. Enable opt-in dev mode or configure remote endpoint.");
  }

  if (!ephemeralDemoSigner) {
    ephemeralDemoSigner = generateMLDSA65Keypair();
  }

  const nowSec = BigInt(Math.floor(Date.now() / 1000));
  const signed = signAttestation(
    {
      caller: params.caller,
      target: params.target,
      callDataHash: params.callDataHash,
      verdict: params.assessment.verdict,
      expiry: nowSec + 300n,
      nonce: BigInt(Date.now()),
      chainId: params.chainId,
      signerPkHash: ephemeralDemoSigner.pkHash,
    },
    ephemeralDemoSigner.secretKey,
    ephemeralDemoSigner.publicKey
  );

  return { mode: "LOCAL_DEMO_ONLY", signed };
}

async function getStateSnapshot(): Promise<ExtensionStateSnapshot> {
  const meta = await vault.getMetadata();
  return {
    protectionEnabled,
    liveSimulationEnabled,
    vaultExists: meta.exists,
    vaultUnlocked: vault.isUnlocked(),
    guardianPkHash: vault.getUnlockedPkHash() ?? meta.pkHash,
    pendingRequests: Array.from(pendingQueue.values()).map((e) => e.item),
    recentVerdicts,
    attestationConfig,
  };
}

void loadPersistedState();

chrome.runtime.onMessage.addListener((message: Record<string, unknown>, _sender, sendResponse) => {
  const type = String(message?.type ?? "");

  if (type === "QS_EVALUATE_RPC") {
    const requestId = String(message.requestId ?? crypto.randomUUID());
    const payload = message.payload as InterceptPayload;

    if (!protectionEnabled) {
      sendResponse({ approved: true, reason: "Protection paused by user." });
      return false;
    }

    const assessment = evaluateInterceptedRpc(payload);

    // Low-risk fast path (SAFE + no guardian required + not in interactive simulation mode)
    if (assessment.verdict === "SAFE" && !assessment.requiresGuardian && !liveSimulationEnabled) {
      void recordVerdict({
        id: requestId,
        timestamp: Date.now(),
        origin: payload.origin,
        method: payload.method,
        decision: "AUTO_ALLOWED",
        assessment,
      });
      sendResponse({ approved: true, assessment });
      return false;
    }

    // Queue risky / guardian-required request for explicit user review in popup
    const item: PendingApprovalItem = {
      id: requestId,
      createdAt: Date.now(),
      origin: payload.origin,
      method: payload.method,
      params: payload.params,
      assessment,
    };

    pendingQueue.set(requestId, {
      item,
      resolve: (result) => sendResponse(result),
    });
    updateBadge();
    return true; // Keep message channel open asynchronously until user decides
  }

  if (type === "GET_STATE") {
    void getStateSnapshot().then((snapshot) => sendResponse({ ok: true, state: snapshot }));
    return true;
  }

  if (type === "TOGGLE_PROTECTION") {
    protectionEnabled = Boolean(message.enabled);
    void persistSettings()
      .then(() => getStateSnapshot())
      .then((state) => sendResponse({ ok: true, state }));
    return true;
  }

  if (type === "TOGGLE_SIMULATION") {
    liveSimulationEnabled = Boolean(message.enabled);
    void persistSettings()
      .then(() => getStateSnapshot())
      .then((state) => sendResponse({ ok: true, state }));
    return true;
  }

  if (type === "RESOLVE_PENDING") {
    const id = String(message.id ?? "");
    const approve = Boolean(message.approve);
    const entry = pendingQueue.get(id);
    if (!entry) {
      sendResponse({ ok: false, error: "Pending request no longer exists." });
      return false;
    }

    // Enforce unlocked Guardian Vault when approving DANGER or guardian-required actions
    if (approve && entry.item.assessment.requiresGuardian && !vault.isUnlocked()) {
      sendResponse({
        ok: false,
        error: "Unlock your ML-DSA-65 Guardian Vault before approving a risky transaction.",
      });
      return false;
    }

    pendingQueue.delete(id);
    updateBadge();

    void recordVerdict({
      id,
      timestamp: Date.now(),
      origin: entry.item.origin,
      method: entry.item.method,
      decision: approve ? "APPROVED" : "REJECTED",
      assessment: entry.item.assessment,
    });

    entry.resolve({
      approved: approve,
      reason: approve ? undefined : entry.item.assessment.headline,
      assessment: entry.item.assessment,
    });

    void getStateSnapshot().then((state) => sendResponse({ ok: true, state }));
    return true;
  }

  if (type === "VAULT_CREATE") {
    const passphrase = String(message.passphrase ?? "");
    void vault
      .createVault(passphrase)
      .then(async () => sendResponse({ ok: true, state: await getStateSnapshot() }))
      .catch((err: unknown) =>
        sendResponse({ ok: false, error: err instanceof Error ? err.message : "Vault creation failed" })
      );
    return true;
  }

  if (type === "VAULT_UNLOCK") {
    const passphrase = String(message.passphrase ?? "");
    void vault
      .unlock(passphrase)
      .then(async () => sendResponse({ ok: true, state: await getStateSnapshot() }))
      .catch((err: unknown) =>
        sendResponse({ ok: false, error: err instanceof Error ? err.message : "Unlock failed" })
      );
    return true;
  }

  if (type === "VAULT_LOCK") {
    vault.lock();
    void getStateSnapshot().then((state) => sendResponse({ ok: true, state }));
    return true;
  }

  if (type === "RUN_DEMO_SIMULATION") {
    const scenario = String(message.scenario ?? "phishing_approve");
    const simulatedPayload: InterceptPayload =
      scenario === "safe_transfer"
        ? {
            method: "eth_sendTransaction",
            origin: "https://xlayer.tech",
            params: [
              {
                to: "0x2222222222222222222222222222222222222222",
                value: "0xB1A2BC2EC50000", // 0.05 OKB
                data: "0x",
              },
            ],
          }
        : {
            method: "eth_sendTransaction",
            origin: "https://okx-xlayer.xyz",
            params: [
              {
                to: "0x1111111111111111111111111111111111111111",
                value: "0x0",
                // approve(0x2222..., type(uint256).max)
                data:
                  "0x095ea7b30000000000000000000000002222222222222222222222222222222222222222" +
                  "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
              },
            ],
          };

    const assessment = evaluateInterceptedRpc(simulatedPayload);
    void recordVerdict({
      id: `sim-${Date.now()}`,
      timestamp: Date.now(),
      origin: simulatedPayload.origin,
      method: simulatedPayload.method,
      decision: "SIMULATED",
      assessment,
    })
      .then(() => getStateSnapshot())
      .then((state) => sendResponse({ ok: true, state }));
    return true;
  }

  if (type === "UPDATE_ATTESTATION_CONFIG") {
    const patch = (message.config ?? {}) as Partial<AttestationConfig>;
    attestationConfig = { ...attestationConfig, ...patch };
    void persistSettings()
      .then(() => getStateSnapshot())
      .then((state) => sendResponse({ ok: true, state }));
    return true;
  }

  return false;
});
