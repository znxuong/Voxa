/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Segoe UI"', 'sans-serif'],
        mono: ['"Cascadia Mono"', '"Consolas"', 'monospace'],
      },
      colors: {
        obsidian: {
          canvas: "#111318",
          panel: "#16181F",
          surface: "#1A1D26",
          elevated: "#222633",
          border: "#282D3B",
          primary: "#3B82F6",
          primaryHover: "#2563EB",
          live: "#22C55E",
          warn: "#F59E0B",
          danger: "#EF4444",
          text: "#F1F5F9",
          secondary: "#A8B1C2",
          muted: "#7D879B",
        },
      },
      animation: {
        "fade-in": "fadeIn 0.12s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0.94", transform: "translateY(3px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
