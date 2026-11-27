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
          canvas: "#0C0D0F",
          panel: "#121316",
          surface: "#181A1F",
          elevated: "#20232A",
          border: "rgba(255, 255, 255, 0.07)",
          primary: "#2E6BE6",
          primaryHover: "#2459C7",
          live: "#22C55E",
          warn: "#E5A00D",
          danger: "#E5484D",
          text: "#ECEEF2",
          secondary: "#8F95A3",
          muted: "#5A606D",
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
