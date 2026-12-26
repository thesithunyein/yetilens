/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"]
      },
      colors: {
        obsidian: "#0A0E17",
        ink: "#0F172A",
        mist: "#F5F6FA",
        crimson: "#A63F46",
        indigoDeep: "#1B2E6B"
      }
    }
  },
  plugins: []
};
