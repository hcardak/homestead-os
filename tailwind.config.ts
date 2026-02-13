import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Architectural Digest inspired palette
        primary: {
          50: "#faf9f7",
          100: "#f5f3ef",
          200: "#e8e4dc",
          300: "#d4cdc0",
          400: "#b8ad9a",
          500: "#9d8e78",
          600: "#857562",
          700: "#6b5d4f",
          800: "#574c42",
          900: "#473f37",
          950: "#262220",
        },
        sage: {
          50: "#f6f7f4",
          100: "#e3e7dd",
          200: "#c8d0be",
          300: "#a5b296",
          400: "#849574",
          500: "#687959",
          600: "#516045",
          700: "#404b37",
          800: "#353e2f",
          900: "#2d3528",
          950: "#171c14",
        },
        cream: {
          50: "#fdfcfb",
          100: "#faf8f5",
          200: "#f5f1eb",
          300: "#ede6db",
          400: "#e0d5c4",
          500: "#cfc0a8",
          600: "#b9a586",
          700: "#9d8768",
          800: "#816e56",
          900: "#6a5b48",
          950: "#382f25",
        },
        charcoal: {
          50: "#f6f6f6",
          100: "#e7e7e7",
          200: "#d1d1d1",
          300: "#b0b0b0",
          400: "#888888",
          500: "#6d6d6d",
          600: "#5d5d5d",
          700: "#4f4f4f",
          800: "#454545",
          900: "#3d3d3d",
          950: "#1a1a1a",
        },
        terracotta: {
          50: "#fdf6f3",
          100: "#fceae3",
          200: "#fad7cb",
          300: "#f5bba6",
          400: "#ee9374",
          500: "#e4714c",
          600: "#d15733",
          700: "#af4528",
          800: "#903b25",
          900: "#773524",
          950: "#40190f",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        display: ["var(--font-playfair)", "Georgia", "serif"],
      },
      fontSize: {
        "display-xl": ["4rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "display-lg": ["3rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        "display-md": ["2.25rem", { lineHeight: "1.2", letterSpacing: "-0.01em" }],
        "display-sm": ["1.875rem", { lineHeight: "1.25", letterSpacing: "-0.01em" }],
      },
      boxShadow: {
        "editorial": "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06)",
        "editorial-md": "0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)",
        "editorial-lg": "0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.03)",
      },
    },
  },
  plugins: [],
};

export default config;
