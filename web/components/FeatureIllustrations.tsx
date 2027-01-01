"use client";

import { motion } from "framer-motion";

/**
 * Custom hardware-grade animated SVG micro-diagrams for Quonx's 3 Editorial Bento Panels.
 * All SVGs use explicit hex <linearGradient> fills (Mises Browser safe).
 */

export function PlainDecoderDiagram() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4">
      <svg
        viewBox="0 0 380 132"
        className="w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dec-volt" x1="0" y1="0" x2="380" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C8FF3D" />
            <stop offset="100%" stopColor="#7CE81E" />
          </linearGradient>
          <linearGradient id="dec-crimson" x1="200" y1="16" x2="364" y2="116" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF3B5C" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FF3B5C" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Left Raw Hex Calldata Box */}
        <rect x="6" y="14" width="142" height="104" rx="10" fill="#0E1014" stroke="#242936" strokeWidth="1.2" />
        <text x="18" y="34" fill="#8A919E" fontSize="9" fontFamily="monospace">RAW CALLDATA</text>
        <text x="18" y="54" fill="#F4F5F0" fontSize="10" fontFamily="monospace">0x095ea7b3</text>
        <text x="18" y="70" fill="#8A919E" fontSize="9" fontFamily="monospace">0000...2222</text>
        <text x="18" y="86" fill="#FF3B5C" fontSize="9" fontFamily="monospace">ffff...ffff</text>
        <rect x="18" y="96" width="118" height="10" rx="3" fill="#15181F" />
        <motion.rect
          x="18"
          y="96"
          width="54"
          height="10"
          rx="3"
          fill="#FF3B5C"
          animate={{ width: [32, 118, 84, 118] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Animated Signal Bridge */}
        <line x1="152" y1="66" x2="206" y2="66" stroke="url(#dec-volt)" strokeWidth="1.6" strokeDasharray="4 4" />
        <motion.circle
          cx="158"
          cy="66"
          r="3.5"
          fill="#C8FF3D"
          animate={{ cx: [154, 204] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
        />

        {/* Right Decoded Plain-English Verdict */}
        <rect x="210" y="14" width="164" height="104" rx="10" fill="url(#dec-crimson)" stroke="#FF3B5C" strokeOpacity="0.45" strokeWidth="1.2" />
        <circle cx="226" cy="34" r="4" fill="#FF3B5C" />
        <text x="236" y="37" fill="#FF3B5C" fontSize="10" fontWeight="700" fontFamily="monospace">DANGER • 90/100</text>
        <text x="222" y="60" fill="#F4F5F0" fontSize="11" fontWeight="600" fontFamily="sans-serif">Unlimited USDT Drain</text>
        <text x="222" y="77" fill="#8A919E" fontSize="9.5" fontFamily="sans-serif">Spender asks for MAX_UINT</text>
        <rect x="222" y="90" width="138" height="18" rx="5" fill="#07080A" stroke="#C8FF3D" strokeOpacity="0.45" strokeWidth="1" />
        <text x="231" y="102" fill="#C8FF3D" fontSize="9" fontWeight="700" fontFamily="monospace">ML-DSA-65 LOCKED</text>
      </svg>
    </div>
  );
}

export function GuardianCoSignDiagram() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4">
      <svg
        viewBox="0 0 340 132"
        className="w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cosign-volt" x1="20" y1="20" x2="320" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C8FF3D" />
            <stop offset="100%" stopColor="#7CE81E" />
          </linearGradient>
        </defs>

        {/* Key A: ECDSA */}
        <rect x="8" y="16" width="114" height="42" rx="8" fill="#0E1014" stroke="#F4F5F0" strokeOpacity="0.16" strokeWidth="1.2" />
        <circle cx="24" cy="37" r="4.5" fill="#F4F5F0" />
        <text x="35" y="34" fill="#F4F5F0" fontSize="10" fontWeight="600" fontFamily="monospace">ECDSA KEY</text>
        <text x="35" y="47" fill="#8A919E" fontSize="8.5" fontFamily="monospace">65 B • Fast Path</text>

        {/* Key B: ML-DSA-65 */}
        <rect x="8" y="74" width="114" height="42" rx="8" fill="#0E1014" stroke="#C8FF3D" strokeOpacity="0.45" strokeWidth="1.2" />
        <circle cx="24" cy="95" r="4.5" fill="#C8FF3D" />
        <text x="35" y="92" fill="#C8FF3D" fontSize="10" fontWeight="700" fontFamily="monospace">ML-DSA-65</text>
        <text x="35" y="105" fill="#8A919E" fontSize="8.5" fontFamily="monospace">1,952 B • Guardian</text>

        {/* Converging Paths */}
        <path d="M122 37 H162 L186 66" stroke="#F4F5F0" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d="M122 95 H162 L186 66" stroke="url(#cosign-volt)" strokeWidth="2" />

        <motion.circle
          cx="124"
          cy="95"
          r="3.2"
          fill="#C8FF3D"
          animate={{ cx: [124, 162, 186], cy: [95, 95, 66] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Precompile Gate */}
        <rect x="190" y="24" width="142" height="84" rx="12" fill="#0E1014" stroke="url(#cosign-volt)" strokeWidth="1.4" />
        <text x="204" y="46" fill="#8A919E" fontSize="8.5" fontFamily="monospace">X LAYER PRECOMPILE</text>
        <text x="204" y="65" fill="#C8FF3D" fontSize="11.5" fontWeight="700" fontFamily="monospace">0x786c...0100</text>
        <line x1="204" y1="76" x2="318" y2="76" stroke="#F4F5F0" strokeOpacity="0.08" />
        <text x="204" y="94" fill="#F4F5F0" fontSize="9.5" fontFamily="monospace">~9,006 gas • Verified</text>
      </svg>
    </div>
  );
}

export function AttestationGuardDiagram() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#F4F5F0]/[0.08] bg-[#07080A] p-4">
      <svg
        viewBox="0 0 340 132"
        className="w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="att-amber" x1="10" y1="20" x2="120" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFB020" />
            <stop offset="100%" stopColor="#C8FF3D" />
          </linearGradient>
        </defs>

        {/* dApp Call Node */}
        <rect x="8" y="34" width="90" height="64" rx="10" fill="#0E1014" stroke="#242936" strokeWidth="1.2" />
        <text x="20" y="58" fill="#8A919E" fontSize="8.5" fontFamily="monospace">X LAYER</text>
        <text x="20" y="74" fill="#F4F5F0" fontSize="11" fontWeight="600" fontFamily="sans-serif">DeFi Vault</text>
        <text x="20" y="88" fill="#FFB020" fontSize="8.5" fontFamily="monospace">withdraw()</text>

        {/* Attestation Gate Center */}
        <line x1="98" y1="66" x2="134" y2="66" stroke="url(#att-amber)" strokeWidth="1.6" />
        <polygon
          points="174,22 214,44 214,88 174,110 134,88 134,44"
          fill="#0E1014"
          stroke="#C8FF3D"
          strokeWidth="1.6"
        />
        <motion.circle
          cx="174"
          cy="66"
          r="16"
          stroke="#C8FF3D"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          animate={{ r: [13, 19, 13], opacity: [0.7, 0.25, 0.7] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        />
        <text x="155" y="64" fill="#C8FF3D" fontSize="8.5" fontWeight="700" fontFamily="monospace">PQ GUARD</text>
        <text x="155" y="76" fill="#F4F5F0" fontSize="8" fontFamily="monospace">1x NONCE</text>

        {/* Verified Pass Output */}
        <line x1="214" y1="66" x2="246" y2="66" stroke="#C8FF3D" strokeWidth="1.6" />
        <rect x="246" y="34" width="86" height="64" rx="10" fill="#0E1014" stroke="#C8FF3D" strokeOpacity="0.4" strokeWidth="1.2" />
        <text x="258" y="57" fill="#C8FF3D" fontSize="10" fontWeight="700" fontFamily="monospace">SAFE PASS</text>
        <text x="258" y="73" fill="#F4F5F0" fontSize="9.5" fontFamily="sans-serif">Domain-bound</text>
        <text x="258" y="87" fill="#8A919E" fontSize="8.5" fontFamily="monospace">Anti-replay</text>
      </svg>
    </div>
  );
}
