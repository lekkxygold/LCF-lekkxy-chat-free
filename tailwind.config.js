/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      colors: {
        lcf: {
          background: "#0F172A",
          surface: "#1E293B",
          border: "#334155",
          gold: "#F59E0B"
        }
      }
    }
  },
  plugins: []
};