/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#060607",
        ink: "#0A0A0C",
        panel: "#0F0F12",
        brand: "#E8232A",
        "brand-hot": "#FF4A2A",
        sky: "#FF7A1A",
        orange: "#FFB020",
        violet: "#CBD5E1",
        pink: "#F5F5F5",
        teal: "#FF8F70",
        gold: "#FFD166",
      },
      fontFamily: { sans: ["Inter", "Cairo", "system-ui", "sans-serif"], ar: ["Cairo", "Inter", "system-ui", "sans-serif"] },
      boxShadow: {
        brand: "0 0 44px -12px rgba(232,35,42,0.55)",
        soft: "0 24px 60px -30px rgba(0,0,0,0.9)",
      },
      borderRadius: { card: "28px" },
    },
  },
  plugins: [],
};
