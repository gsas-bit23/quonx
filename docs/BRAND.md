# Quonx — Brand Identity & Hardware-Grade Design System

**Brand Name:** **Quonx** (`quonx`)  
**Pronunciation:** *"kwonks"* (`/kwɒŋks/`)  
**Category:** Post-Quantum Wallet Firewall & Smart Account Guardian for X Layer (Chain 196)  
**Tagline:** *See what you sign. Lock risky moves with post-quantum keys.*

---

## 1. Naming Strategy & Brand Rationale

### Why **Quonx**?
**Quonx** is a coined, 5-letter, single-syllable word that fuses **Qu**antum + **On**chain + **X** Layer into a tactile, memorable product mark.

- **Beats generic "QuantumShield":** "QuantumShield" sounds like a forgettable enterprise antivirus template. **Quonx** sits alongside flagship crypto-native brands (Backpack, Phantom, Rabby, Privy, Gnosis) — short, punchy, lowercase-ready, and unmistakable in a browser toolbar or hackathon demo deck.
- **Built for X Layer:** The terminal **`x`** nods directly to X Layer (Chain 196) and its native FIPS-204 ML-DSA-65 precompile (`0x786c...0100`).
- **Playful yet hardware-grade:** Memorable enough for retail traders on Pump.fun and X Layer, precise enough for institutional smart account treasuries.

### Alternates Evaluated & Selection Log

| Candidate | Verdict | Notes |
|---|---|---|
| **Quonx** | **Selected** | 5 letters, coined, distinctive phonetic snap ("kwonks"), fuses Quantum + Onchain + X Layer, clean lowercase wordmark rhythm. |
| **Quoos** | Runner-up #1 | Playful and short, but skewed slightly too whimsical for a cryptographic key vault. |
| **Quilx** | Runner-up #2 | Sharp X-Layer finish, though slightly harder to pronounce consistently at first glance. |
| **Kuvor** | Runner-up #3 | Hardware-sounding and sturdy, but lacked an immediate phonetic link to Quantum or X Layer. |
| **Qward** | **Eliminated** | Direct trademark/domain clash with `qwardlabs.com`. |

---

## 2. Color System (Hardware Obsidian & Phosphor Lime)

Quonx strictly eliminates generic cyan/indigo dark-mode clichés. The palette draws from precision cryptographic instrumentation, matte-black anodized aluminum, and phosphor oscilloscope telemetry.

### Core Neutrals & Surfaces

| Token | Name | Hex / RGBA | Role |
|---|---|---|---|
| `--qx-canvas` | **Obsidian Carbon** | `#07080A` | Primary page canvas, deep matte foundation |
| `--qx-surface` | **Graphite Slab** | `#0E1014` | Primary panels, bento cards, simulator shell |
| `--qx-slate` | **Machined Slate** | `#15181F` | Elevated controls, pills, secondary buttons, code wells |
| `--qx-hairline` | **Titanium Hairline** | `rgba(244, 245, 240, 0.08)` | Subtle 1px structural rules and borders |
| `--qx-hairline-volt` | **Phosphor Hairline** | `rgba(200, 255, 61, 0.22)` | Active highlight borders and verified PQ callouts |

### Accent & Text Tokens

| Token | Name | Hex | Role |
|---|---|---|---|
| `--qx-volt` | **Phosphor Lime / Signal Volt** | `#C8FF3D` | Signature primary accent, CTA fills, active ML-DSA-65 ring |
| `--qx-volt-deep` | **Deep Phosphor** | `#7CE81E` | Secondary SVG gradient stop paired with `#C8FF3D` |
| `--qx-text` | **Warm Alabaster** | `#F4F5F0` | Primary headlines, high-contrast body text |
| `--qx-muted` | **Cool Graphite** | `#8A919E` | Secondary descriptions, captions, inactive navigation |

### Verdict Semantics

| Verdict | Color Name | Hex | Usage |
|---|---|---|---|
| **SAFE** | Phosphor Lime | `#C8FF3D` | Verified low-risk fast path (`<= 0.1 OKB`, no calldata, trusted origin) |
| **CAUTION** | Signal Amber | `#FFB020` | Unverified contract, moderate transfer, limited approval; demands ML-DSA-65 review |
| **DANGER** | Telemetry Crimson | `#FF3B5C` | Unlimited approval, Permit2 drainer, spoofed domain, or hard-blocked `eth_sign` |

### Browser Compatibility (Mises Browser & Mobile Chromium)
- Every surface and SVG gradient uses **explicit sRGB hex** values (zero `oklab()` / `oklch()` dependency).
- Global CSS enforces `color-scheme: only dark` plus an explicit `@supports not (color: oklab(0 0 0))` fallback block so mobile Web3 browsers never invert or wash out Obsidian Carbon surfaces.

---

## 3. Typography

| Role | Font Family | Weights | Tracking & Rules |
|---|---|---|---|
| **Display & Headlines** | **Space Grotesk** | `600`, `700` | Tight `-0.04em` tracking, compact `1.04–1.12` line-height, geometric precision |
| **UI & Body Copy** | **Inter** | `400`, `500`, `600` | Clean legibility at `14px–16px`, high contrast `#F4F5F0` / `#8A919E` |
| **Cryptographic Telemetry** | **JetBrains Mono** | `400`, `500`, `600`, `700` | Precompile addresses (`0x786c...0100`), key sizes (`1,952 B PK / 3,309 B SIG`), risk scores, gas readouts (`~9,006 gas`) |

---

## 4. Logo Mark — The Lattice Vault

Quonx uses **zero letter-monogram logos** and **zero generic shield clipart**.

### Anatomy of The Lattice Vault
1. **Interlocking Isometric Hexagonal Crystal Facets:** Two machined dark-graphite interlocking facets framed by a Phosphor Lime (`#C8FF3D` → `#7CE81E`) beveled chamfer ring, symbolizing the **dual ECDSA + ML-DSA-65 co-signature vault**.
2. **Suspended 3×3 Quantum Lattice Node Matrix:** Nine crisp geometric lattice vertices suspended at the center, linked by hairline crystal struts — a direct visual representation of the **FIPS-204 ML-DSA-65 Module-Lattice (MLWE/MSIS)** hardness problem.
3. **Wordmark Pairing:** The emblem pairs horizontally with the bold lowercase geometric **`quonx`** wordmark in Warm Alabaster `#F4F5F0` (with a crisp Phosphor Lime accent node).

### Production SVG & Social Assets
All vector assets use explicit hex `<linearGradient>` definitions (100% Mises Browser safe):

- Mark (512×512): `web/public/brand/quonx-mark.svg` & `docs/brand/quonx-mark.svg`
- Horizontal Wordmark: `web/public/brand/quonx-wordmark.svg` & `docs/brand/quonx-wordmark.svg`
- Favicon: `web/app/icon.svg` & `web/public/icon.svg`
- Open Graph Card (1200×630): `docs/brand/og-template.html` → `web/public/brand/og.png` & `docs/brand/og.png`
- X / Twitter Banner (1500×500): `docs/brand/x-banner-template.html` → `docs/brand/x-banner.png` & `web/public/brand/x-banner.png`

---

## 5. Visual Motif — The 1,952-Byte Lattice Made Tangible

Instead of decorative sci-fi grids, Quonx visualizes the actual cryptographic architecture running on X Layer:

- **Live 3D WebGL Module-Lattice Core:** A 3×3×3 suspended crystalline lattice matrix (27 vertices, wireframe struts, octahedral vault core, Warm Alabaster ECDSA fast-path orbital ring, and segmented Phosphor Lime ML-DSA-65 Guardian orbital ring) that reacts in real time to **SAFE**, **CAUTION**, and **DANGER** transaction states.
- **Hairline Telemetry Instrumentation:** Horizontal 1px rules, monochrome micro-dot lattice corners, and exact byte-size telemetry bars comparing `65 B` ECDSA fast-path signatures against `1,952 B` ML-DSA-65 public keys and `3,309 B` signatures verified in `~9,006 gas` at `0x786c...0100`.
- **Voice & Copy Principles:** Concise, punchy, newbie-friendly, and 100% honest — zero fabricated metrics, zero jargon walls, and always highlighting that Quonx is **100% free and open source** for users.
