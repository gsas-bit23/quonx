import {
  BRIDGE_CHANNEL,
  INTERCEPTED_METHODS,
  type BridgeEvaluateRequest,
  type BridgeEvaluateResponse,
  type BridgeHandshakeAck,
  type BridgeHandshakeInit,
} from "./protocol.js";

interface EIP1193Provider {
  request(args: { method: string; params?: unknown[] | Record<string, unknown> }): Promise<unknown>;
  send?(
    methodOrPayload: string | { method: string; params?: unknown[] },
    paramsOrCallback?: unknown
  ): unknown;
  sendAsync?(
    payload: { id?: unknown; jsonrpc?: string; method: string; params?: unknown[] },
    callback: (error: unknown, response?: unknown) => void
  ): void;
  isQuantumShieldProtected?: boolean;
  [key: string]: unknown;
}

interface EIP6963ProviderDetail {
  info: { uuid: string; name: string; icon: string; rdns: string };
  provider: EIP1193Provider;
}

// Immediately capture and purge the one-time bootstrap nonce from DOM before page scripts execute.
const currentScriptEl = document.currentScript as HTMLScriptElement | null;
const bootstrapNonce = currentScriptEl?.dataset?.qsBootstrapNonce ?? "";
if (currentScriptEl) {
  currentScriptEl.removeAttribute("data-qs-bootstrap-nonce");
  currentScriptEl.remove();
}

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
  if (!bootstrapNonce) {
    // Refuse to initialize without an authenticated bootstrap nonce from content script.
    return;
  }

  let sessionNonce: string | null = null;
  let handshakeLocked = false;
  const wrappedProviders = new WeakSet<object>();
  const pendingEvaluations = new Map<
    string,
    { resolve: (res: BridgeEvaluateResponse) => void; reject: (err: Error) => void }
  >();

  const clientNonce = randomHex(32);

  // Listen strictly to same-window messages authenticated by bootstrapNonce or sessionNonce.
  window.addEventListener("message", (event: MessageEvent) => {
    if (event.source !== window) return;
    const data = event.data as Record<string, unknown> | null;
    if (!data || data.channel !== BRIDGE_CHANNEL) return;

    if (data.type === "HANDSHAKE_ACK" && !handshakeLocked) {
      const ack = data as unknown as BridgeHandshakeAck;
      if (
        typeof ack.bootstrapNonce === "string" &&
        typeof ack.sessionNonce === "string" &&
        constantTimeEquals(ack.bootstrapNonce, bootstrapNonce) &&
        ack.sessionNonce.length >= 64
      ) {
        sessionNonce = ack.sessionNonce;
        handshakeLocked = true;
      }
      return;
    }

    if (data.type === "EVALUATE_RESPONSE") {
      const res = data as unknown as BridgeEvaluateResponse;
      if (
        !sessionNonce ||
        typeof res.sessionNonce !== "string" ||
        !constantTimeEquals(res.sessionNonce, sessionNonce)
      ) {
        // Drop spoofed page-forged verdicts silently.
        return;
      }
      const entry = pendingEvaluations.get(res.requestId);
      if (entry) {
        pendingEvaluations.delete(res.requestId);
        entry.resolve(res);
      }
    }
  });

  // Initiate one-time nonce handshake with content script.
  const initMsg: BridgeHandshakeInit = {
    channel: BRIDGE_CHANNEL,
    type: "HANDSHAKE_INIT",
    bootstrapNonce,
    clientNonce,
  };
  window.postMessage(initMsg, "*");

  function evaluateWithGuardian(method: string, params: unknown[]): Promise<BridgeEvaluateResponse> {
    return new Promise((resolve, reject) => {
      if (!sessionNonce) {
        reject(new Error("QuantumShield security channel not ready; blocking unverified wallet call."));
        return;
      }
      const requestId = randomHex(16);
      pendingEvaluations.set(requestId, { resolve, reject });

      const req: BridgeEvaluateRequest = {
        channel: BRIDGE_CHANNEL,
        type: "EVALUATE_REQUEST",
        sessionNonce,
        requestId,
        payload: {
          method,
          params,
          origin: window.location.origin,
        },
      };
      window.postMessage(req, "*");
    });
  }

  function normalizeParams(params: unknown): unknown[] {
    if (Array.isArray(params)) return params;
    if (params === undefined || params === null) return [];
    return [params];
  }

  function createRejectionError(reason: string): Error & { code: number } {
    const err = new Error(`QuantumShield Blocked: ${reason}`) as Error & { code: number };
    err.code = 4001; // EIP-1193 User Rejected Request
    return err;
  }

  function wrapProvider(provider: EIP1193Provider | undefined | null): EIP1193Provider | undefined | null {
    if (!provider || typeof provider !== "object") return provider;
    if (wrappedProviders.has(provider)) return provider;
    wrappedProviders.add(provider);

    const originalRequest =
      typeof provider.request === "function" ? provider.request.bind(provider) : null;
    const originalSend = typeof provider.send === "function" ? provider.send.bind(provider) : null;
    const originalSendAsync =
      typeof provider.sendAsync === "function" ? provider.sendAsync.bind(provider) : null;

    if (originalRequest) {
      const guardedRequest = async (args: {
        method: string;
        params?: unknown[] | Record<string, unknown>;
      }): Promise<unknown> => {
        const method = typeof args?.method === "string" ? args.method : "";
        if (INTERCEPTED_METHODS.has(method)) {
          const decision = await evaluateWithGuardian(method, normalizeParams(args.params));
          if (!decision.approved) {
            throw createRejectionError(
              decision.reason ?? decision.assessment?.headline ?? "Transaction rejected by QuantumShield Guardian."
            );
          }
        }
        return originalRequest(args);
      };

      try {
        Object.defineProperty(provider, "request", {
          value: guardedRequest,
          writable: false,
          configurable: false,
          enumerable: true,
        });
      } catch {
        provider.request = guardedRequest;
      }
    }

    if (originalSendAsync) {
      const guardedSendAsync = (
        payload: { id?: unknown; jsonrpc?: string; method: string; params?: unknown[] },
        callback: (error: unknown, response?: unknown) => void
      ): void => {
        const method = typeof payload?.method === "string" ? payload.method : "";
        if (!INTERCEPTED_METHODS.has(method)) {
          originalSendAsync(payload, callback);
          return;
        }
        evaluateWithGuardian(method, normalizeParams(payload.params))
          .then((decision) => {
            if (!decision.approved) {
              callback(
                createRejectionError(
                  decision.reason ?? decision.assessment?.headline ?? "Blocked by QuantumShield"
                )
              );
              return;
            }
            originalSendAsync(payload, callback);
          })
          .catch((err) => callback(err));
      };

      try {
        Object.defineProperty(provider, "sendAsync", {
          value: guardedSendAsync,
          writable: false,
          configurable: false,
          enumerable: true,
        });
      } catch {
        provider.sendAsync = guardedSendAsync;
      }
    }

    if (originalSend) {
      const guardedSend = (
        methodOrPayload: string | { method: string; params?: unknown[] },
        paramsOrCallback?: unknown
      ): unknown => {
        // Legacy callback form: send(payload, callback)
        if (typeof methodOrPayload === "object" && typeof paramsOrCallback === "function") {
          const cb = paramsOrCallback as (error: unknown, response?: unknown) => void;
          const method = methodOrPayload?.method ?? "";
          if (!INTERCEPTED_METHODS.has(method)) {
            return originalSend(methodOrPayload, paramsOrCallback);
          }
          evaluateWithGuardian(method, normalizeParams(methodOrPayload.params))
            .then((decision) => {
              if (!decision.approved) {
                cb(createRejectionError(decision.reason ?? "Blocked by QuantumShield"));
                return;
              }
              originalSend(methodOrPayload, paramsOrCallback);
            })
            .catch((err) => cb(err));
          return undefined;
        }

        // Promise form: send(method, params) or send(payload)
        const method =
          typeof methodOrPayload === "string" ? methodOrPayload : methodOrPayload?.method ?? "";
        const params =
          typeof methodOrPayload === "string"
            ? normalizeParams(paramsOrCallback)
            : normalizeParams(methodOrPayload?.params);

        if (!INTERCEPTED_METHODS.has(method)) {
          return originalSend(methodOrPayload, paramsOrCallback);
        }

        return evaluateWithGuardian(method, params).then((decision) => {
          if (!decision.approved) {
            throw createRejectionError(decision.reason ?? "Blocked by QuantumShield");
          }
          return originalSend(methodOrPayload, paramsOrCallback);
        });
      };

      try {
        Object.defineProperty(provider, "send", {
          value: guardedSend,
          writable: false,
          configurable: false,
          enumerable: true,
        });
      } catch {
        provider.send = guardedSend;
      }
    }

    try {
      Object.defineProperty(provider, "isQuantumShieldProtected", {
        value: true,
        writable: false,
        configurable: false,
        enumerable: true,
      });
    } catch {
      // Ignore if provider itself is already frozen
    }

    return provider;
  }

  // 1. Intercept existing and future window.ethereum providers
  const win = window as unknown as { ethereum?: EIP1193Provider };
  let activeEthereum: EIP1193Provider | undefined = win.ethereum
    ? (wrapProvider(win.ethereum) ?? undefined)
    : undefined;

  const existingDesc = Object.getOwnPropertyDescriptor(window, "ethereum");
  if (!existingDesc || existingDesc.configurable) {
    Object.defineProperty(window, "ethereum", {
      configurable: false,
      enumerable: true,
      get() {
        return activeEthereum;
      },
      set(nextProvider: EIP1193Provider) {
        activeEthereum = wrapProvider(nextProvider) ?? undefined;
      },
    });
  }

  // 2. Intercept EIP-6963 multi-wallet announcements
  window.addEventListener(
    "eip6963:announceProvider",
    (event: Event) => {
      const custom = event as CustomEvent<EIP6963ProviderDetail>;
      if (custom?.detail?.provider) {
        wrapProvider(custom.detail.provider);
      }
    },
    true // Capture phase ensures QuantumShield wraps before dApp listeners receive it
  );
})();
