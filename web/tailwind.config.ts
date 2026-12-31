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
          DEFAULT: "#090A0F",
          card: "#11131C",
          elevated: "#161925",
          hover: "#1C2030",
        },
        safe: "#10B981",
        caution: "#F59E0B",
        danger: "#EF4444",
        cyanAccent: "#38BDF8",
        indigoAccent: "#6366F1",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255, 255, 255, 0.04) inset, 0 20px 50px -20px rgba(0, 0, 0, 0.7)",
        glowCyan: "0 0 36px -8px rgba(56, 189, 248, 0.35)",
        glowSafe: "0 0 32px -8px rgba(16, 185, 129, 0.35)",
        glowDanger: "0 0 32px -8px rgba(239, 68, 68, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
