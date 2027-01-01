import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: "#07080A",
          slab: "#0E1014",
          slate: "#15181F",
          hover: "#1C202A",
        },
        volt: {
          DEFAULT: "#C8FF3D",
          deep: "#7CE81E",
        },
        alabaster: "#F4F5F0",
        graphite: "#8A919E",
        safe: "#C8FF3D",
        caution: "#FFB020",
        danger: "#FF3B5C",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "var(--font-inter)", "system-ui", "sans-serif"],
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: {
        display: "-0.04em",
      },
      boxShadow: {
        hardware: "0 1px 0 0 rgba(244, 245, 240, 0.05) inset, 0 24px 60px -24px rgba(0, 0, 0, 0.85)",
        voltGlow: "0 0 40px -10px rgba(200, 255, 61, 0.38)",
        amberGlow: "0 0 36px -10px rgba(255, 176, 32, 0.35)",
        crimsonGlow: "0 0 36px -10px rgba(255, 59, 92, 0.38)",
      },
    },
  },
  plugins: [],
};

export default config;
