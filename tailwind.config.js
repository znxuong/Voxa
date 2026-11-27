/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        studio: {
          rail: "#16171E",
          sidebar: "#1B1C24",
          bg: "#13141A",
          surface: "#1E1F29",
          elevated: "#262835",
          border: "rgba(255, 255, 255, 0.07)",
          primary: "#5B61F6",
          primaryHover: "#4C52E2",
          mint: "#5EEAD4",
          accent: "#34D399",
          danger: "#EF4444",
          text: "#F3F4F6",
          muted: "#8E92A4",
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
