import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#08111f",
          900: "#0b1526",
          800: "#12213a",
          700: "#1b2d4a",
          600: "#2d4263",
          500: "#4a5e7d",
          400: "#70819d",
          300: "#9ba9bf",
          200: "#c8d0dc",
          100: "#e7ebf1",
        },
        cream: {
          50: "#fbfaf6",
          100: "#f6f3ea",
          200: "#ece7da",
          300: "#ded6c4",
        },
        emerald: {
          700: "#087a55",
          600: "#0a9166",
          500: "#10a878",
          400: "#3fc79a",
          100: "#d9f5ea",
          50: "#eefbf6",
        },
        amber: {
          600: "#c8790a",
          500: "#e69512",
          400: "#f2ad3d",
          100: "#fdf0d5",
          50: "#fff9ed",
        },
        coral: {
          600: "#c44f4f",
          500: "#dc6666",
          400: "#ea8585",
          100: "#fbe4e4",
          50: "#fdf1f1",
        },
        violet: {
          500: "#7c6aef",
          100: "#ece8ff",
        },
      },
      fontFamily: {
        sans: ["Manrope Variable", "Manrope", "system-ui", "sans-serif"],
        serif: ["Instrument Serif", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(8,17,31,.04), 0 12px 32px rgba(8,17,31,.06)",
        lift: "0 2px 4px rgba(8,17,31,.05), 0 24px 60px rgba(8,17,31,.12)",
        inset: "inset 0 1px 0 rgba(255,255,255,.08)",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      animation: {
        "fade-up": "fadeUp .55s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fadeIn .4s ease both",
        float: "float 7s ease-in-out infinite",
        "pulse-soft": "pulseSoft 2.8s ease-in-out infinite",
        shimmer: "shimmer 1.8s linear infinite",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0) rotate(-1deg)" },
          "50%": { transform: "translateY(-12px) rotate(1deg)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: ".55" },
          "50%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
