import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#164B35", 600: "#1F5A40", 50: "#E6EFE9" },
        sage: { DEFAULT: "#3F8064", light: "#9CC3AE" },
        cream: { DEFAULT: "#F8F5EB", paper: "#FFFDF7" },
        gold: { DEFAULT: "#D6AD60", soft: "#F6ECD7", deep: "#8A6420" },
        ink: { DEFAULT: "#22352B", muted: "#5E6E64" },
        line: "#E4DFCF",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
