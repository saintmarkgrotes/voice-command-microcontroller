/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.js", "./app/**/*.{js,jsx}", "./src/**/*.{js,jsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#14100d",
        surface: "#1f1a16",
        raised: "#2a2119",
        line: "#2e2620",
        cream: "#f3ece4",
        muted: "#b3a79b",
        accent: "#e8b27a",
        navbg: "#211b16",
        track: "#3a322b",
        dim: "#8c8176",
        deep: "#1a130d",
      },
      fontFamily: {
        manrope: ["Manrope_400Regular"],
        "manrope-semibold": ["Manrope_600SemiBold"],
        "manrope-extrabold": ["Manrope_800ExtraBold"],
      },
    },
  },
  plugins: [],
};
