/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: "#12151B",
          sidebar: "#1A1E26",
          surface: "#222731",
          elevated: "#29303D",
          border: "#2D3340",
          accent: "#34D399",
          blue: "#5B8DEF",
          danger: "#EF4444",
          warn: "#F59E0B",
          text: "#E5E7EB",
          muted: "#8B93A4",
        },
      },
      animation: {
        "fade-in": "fadeIn 0.14s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};
