import {
  BRIDGE_CHANNEL,
  type BridgeEvaluateRequest,
  type BridgeEvaluateResponse,
  type BridgeHandshakeAck,
  type BridgeHandshakeInit,
} from "./protocol.js";

function randomHex(byteLen = 32): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

(() => {
  const bootstrapNonce = randomHex(32);
  let sessionNonce: string | null = null;
  let handshakeCompleted = false;

  // Inject hardened EIP-1193/EIP-6963 interceptor into MAIN world at document_start.
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("inpage.js");
  script.dataset.qsBootstrapNonce = bootstrapNonce;
  script.async = false;
  (document.head || document.documentElement).prepend(script);

  // Bridge authenticated page messages to the MV3 background service worker.
  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as Record<string, unknown> | null;
    if (!data || data.channel !== BRIDGE_CHANNEL) return;

    if (data.type === "HANDSHAKE_INIT" && !handshakeCompleted) {
      const init = data as unknown as BridgeHandshakeInit;
      if (
        typeof init.bootstrapNonce === "string" &&
        typeof init.clientNonce === "string" &&
        constantTimeEquals(init.bootstrapNonce, bootstrapNonce) &&
        init.clientNonce.length >= 64
      ) {
        sessionNonce = randomHex(32);
        handshakeCompleted = true;
        const ack: BridgeHandshakeAck = {
          channel: BRIDGE_CHANNEL,
          type: "HANDSHAKE_ACK",
          bootstrapNonce,
          sessionNonce,
        };
        window.postMessage(ack, "*");
      }
      return;
    }

    if (data.type === "EVALUATE_REQUEST") {
      const req = data as unknown as BridgeEvaluateRequest;
      if (
        !sessionNonce ||
        typeof req.sessionNonce !== "string" ||
        !constantTimeEquals(req.sessionNonce, sessionNonce)
      ) {
        return;
      }

      const activeNonce = sessionNonce;
      chrome.runtime.sendMessage(
        {
          type: "QS_EVALUATE_RPC",
          requestId: req.requestId,
          payload: req.payload,
        },
        (bgResponse?: { approved: boolean; reason?: string; assessment?: BridgeEvaluateResponse["assessment"] }) => {
          const lastError = chrome.runtime.lastError;
          const reply: BridgeEvaluateResponse = {
            channel: BRIDGE_CHANNEL,
            type: "EVALUATE_RESPONSE",
            sessionNonce: activeNonce,
            requestId: req.requestId,
            approved: !lastError && Boolean(bgResponse?.approved),
            reason: lastError
              ? "QuantumShield background service unavailable; fail-closed."
              : bgResponse?.reason,
            assessment: bgResponse?.assessment,
          };
          window.postMessage(reply, "*");
        }
      );
    }
  });
})();
