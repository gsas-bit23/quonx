import type { RiskAssessment } from "@quantumshield/risk-engine";

export const BRAND_NAME = "Quonx" as const;
export const BRIDGE_CHANNEL = "QUONX_BRIDGE_V1" as const;

export const INTERCEPTED_METHODS = new Set<string>([
  "eth_sendTransaction",
  "personal_sign",
  "eth_sign",
  "eth_signTypedData",
  "eth_signTypedData_v3",
  "eth_signTypedData_v4",
]);

export interface InterceptPayload {
  method: string;
  params: unknown[];
  origin: string;
}

export interface BridgeHandshakeInit {
  channel: typeof BRIDGE_CHANNEL;
  type: "HANDSHAKE_INIT";
  bootstrapNonce: string;
  clientNonce: string;
}

export interface BridgeHandshakeAck {
  channel: typeof BRIDGE_CHANNEL;
  type: "HANDSHAKE_ACK";
  bootstrapNonce: string;
  sessionNonce: string;
}

export interface BridgeEvaluateRequest {
  channel: typeof BRIDGE_CHANNEL;
  type: "EVALUATE_REQUEST";
  sessionNonce: string;
  requestId: string;
  payload: InterceptPayload;
}

export interface BridgeEvaluateResponse {
  channel: typeof BRIDGE_CHANNEL;
  type: "EVALUATE_RESPONSE";
  sessionNonce: string;
  requestId: string;
  approved: boolean;
  reason?: string;
  assessment?: RiskAssessment;
}

export interface PendingApprovalItem {
  id: string;
  createdAt: number;
  origin: string;
  method: string;
  params: unknown[];
  assessment: RiskAssessment;
}

export interface VerdictHistoryItem {
  id: string;
  timestamp: number;
  origin: string;
  method: string;
  decision: "APPROVED" | "REJECTED" | "AUTO_ALLOWED" | "SIMULATED";
  assessment: RiskAssessment;
}

export interface AttestationConfig {
  mode: "REMOTE_PRODUCTION" | "LOCAL_DEMO_ONLY";
  serviceUrl: string;
  pinnedPkHash: string;
  allowLocalDemoSigner: boolean;
}

export interface ExtensionStateSnapshot {
  protectionEnabled: boolean;
  liveSimulationEnabled: boolean;
  vaultExists: boolean;
  vaultUnlocked: boolean;
  guardianPkHash: string | null;
  pendingRequests: PendingApprovalItem[];
  recentVerdicts: VerdictHistoryItem[];
  attestationConfig: AttestationConfig;
}
