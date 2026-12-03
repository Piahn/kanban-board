import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./store/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "IBM Plex Sans", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "IBM Plex Mono", "ui-monospace", "monospace"],
      },
      colors: {
        background: "var(--bg-canvas)",
        foreground: "var(--ink-primary)",
        surface: "var(--bg-surface)",
        card: "var(--bg-card)",
        elevated: "var(--bg-elevated)",
        border: "var(--border-hairline)",
        "border-strong": "var(--border-strong)",
        muted: "var(--ink-muted)",
        accent: "var(--accent-cobalt)",
        amber: "var(--status-amber)",
        sage: "var(--status-sage)",
        crimson: "var(--status-crimson)",
      },
      boxShadow: {
        overlay: "var(--shadow-overlay)",
        "card-inset": "var(--shadow-card-inset)",
      },
      borderRadius: {
        control: "6px",
        sheet: "12px",
      },
    },
  },
  plugins: [],
};

export default config;
