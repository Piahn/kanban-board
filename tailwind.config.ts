import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        neu: {
          base: "var(--neu-base)",
          surface: "var(--neu-surface)",
          dark: "#0f172a",
          subtle: "#64748b",
          border: "var(--neu-border)",
          primary: "#4f46e5",
          accent: "#3b82f6",
          success: "#10b981",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
      },
      boxShadow: {
        // Ultra-subtle, natural Soft UI (zero muddiness)
        "neu-flat": "3px 3px 12px rgba(0, 0, 0, 0.035), -3px -3px 12px rgba(255, 255, 255, 0.9)",
        "neu-flat-sm": "2px 2px 6px rgba(0, 0, 0, 0.025), -2px -2px 6px rgba(255, 255, 255, 0.9)",
        "neu-flat-lg": "6px 6px 20px rgba(0, 0, 0, 0.05), -6px -6px 20px rgba(255, 255, 255, 0.95)",
        "neu-flat-xl": "10px 10px 28px rgba(0, 0, 0, 0.06), -10px -10px 28px rgba(255, 255, 255, 0.95)",

        // Dark mode subtle soft shadows
        "neu-dark-flat": "4px 4px 16px rgba(0, 0, 0, 0.45), -3px -3px 12px rgba(255, 255, 255, 0.025)",
        "neu-dark-sm": "2px 2px 8px rgba(0, 0, 0, 0.4), -2px -2px 8px rgba(255, 255, 255, 0.02)",

        // Inset shadows
        "neu-pressed": "inset 2px 2px 5px rgba(0, 0, 0, 0.04), inset -2px -2px 5px rgba(255, 255, 255, 0.8)",
        "neu-pressed-sm": "inset 1.5px 1.5px 3.5px rgba(0, 0, 0, 0.03), inset -1.5px -1.5px 3.5px rgba(255, 255, 255, 0.7)",
        "neu-dark-pressed": "inset 2px 2px 5px rgba(0, 0, 0, 0.5), inset -1px -1px 3px rgba(255, 255, 255, 0.03)",

        // Colored ambient glow
        "neu-primary": "0 4px 14px rgba(79, 70, 229, 0.25)",
        "neu-danger": "0 4px 14px rgba(239, 68, 68, 0.25)",
        "neu-success": "0 4px 14px rgba(16, 185, 129, 0.25)",
        "sunrise-glow": "0 0 25px 6px rgba(245, 158, 11, 0.45), 0 0 50px 15px rgba(251, 191, 36, 0.2)",
        "moonrise-glow": "0 0 25px 6px rgba(99, 102, 241, 0.45), 0 0 50px 15px rgba(139, 92, 246, 0.2)",
      },
      keyframes: {
        sunrise: {
          "0%": { transform: "scale(0.3) rotate(-80deg) translateY(12px)", opacity: "0", filter: "blur(4px)" },
          "50%": { transform: "scale(1.2) rotate(12deg) translateY(-2px)", opacity: "0.95", filter: "blur(0px)" },
          "100%": { transform: "scale(1) rotate(0deg) translateY(0)", opacity: "1" },
        },
        moonrise: {
          "0%": { transform: "scale(0.3) rotate(80deg) translateY(12px)", opacity: "0", filter: "blur(4px)" },
          "50%": { transform: "scale(1.2) rotate(-12deg) translateY(-2px)", opacity: "0.95", filter: "blur(0px)" },
          "100%": { transform: "scale(1) rotate(0deg) translateY(0)", opacity: "1" },
        },
        sunburst: {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "50%": { transform: "scale(1.3)", opacity: "0.8" },
          "100%": { transform: "scale(1.5)", opacity: "0" },
        },
      },
      animation: {
        sunrise: "sunrise 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        moonrise: "moonrise 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards",
        sunburst: "sunburst 0.7s ease-out forwards",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};

export default config;
