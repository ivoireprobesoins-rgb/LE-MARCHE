import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F0F7F1",
          100: "#D9ECDC",
          200: "#B4DAB9",
          300: "#82C08C",
          400: "#4E9F5D",
          500: "#2E7D3B",
          600: "#1F622B",
          700: "#184E23",
          800: "#143E1D",
          900: "#0F2F16",
          950: "#091D0D",
        },
        gold: {
          50: "#FDF8EC",
          100: "#F9ECCB",
          200: "#F3D792",
          300: "#EBC058",
          400: "#E2A932",
          500: "#C98C1A",
          600: "#A66D13",
          700: "#855213",
          800: "#6C4116",
          900: "#583515",
        },
        cream: {
          50: "#FEFDF9",
          100: "#FBF8F1",
          200: "#F4EDE0",
          300: "#E8DCC8",
          400: "#D5C3A5",
        },
        ink: {
          900: "#1A241C",
          700: "#344237",
          500: "#5A6B5D",
          400: "#7E8F81",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 2px 16px -4px rgba(20, 46, 26, 0.08)",
        card: "0 4px 24px -8px rgba(20, 46, 26, 0.10)",
        lift: "0 12px 32px -12px rgba(20, 46, 26, 0.16)",
      },
    },
  },
  plugins: [],
};

export default config;
