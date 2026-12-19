import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: "#0b0a12",
        "night-2": "#14111f",
        gold: "#f5c26b",
        saffron: "#ff9a3c",
        ember: "#e0573a",
        rose: "#c2426b",
        ink: "#f6efe4",
        muted: "#a79c90",
        ok: "#5fd69a",
        danger: "#ff6b6b",
        line: "rgba(245, 194, 107, 0.16)",
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["'Iowan Old Style'", "'Palatino Linotype'", "Georgia", "serif"],
      },
      boxShadow: {
        glow: "0 24px 70px -28px rgba(245, 194, 107, 0.28)",
      },
      keyframes: {
        drift: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(30px,-24px,0) scale(1.08)" },
        },
        "drift-slow": {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(-28px,20px,0) scale(0.95)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.45", transform: "scale(0.8)" },
        },
      },
      animation: {
        drift: "drift 22s ease-in-out infinite",
        "drift-slow": "drift-slow 30s ease-in-out infinite",
        "pulse-soft": "pulse-soft 2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
