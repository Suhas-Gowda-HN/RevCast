/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        paper: "var(--paper)",
        surface: "var(--surface)",
        ink: {
          DEFAULT: "var(--ink)",
          soft: "var(--ink-soft)"
        },
        rule: "var(--rule)",
        signal: "var(--signal)",
        history: "var(--history)",
        band: "var(--band)",
        gain: "var(--gain)",
        loss: "var(--loss)"
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        sans: ["Hanken Grotesk", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"]
      },
      borderRadius: {
        DEFAULT: "3px",
        sm: "2px",
        md: "4px"
      }
    },
  },
  plugins: [],
}
