/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        finance: { DEFAULT: "#10b981", soft: "#d1fae5", border: "#6ee7b7" },
        marketing: { DEFAULT: "#8b5cf6", soft: "#ede9fe", border: "#c4b5fd" },
        inventory: { DEFAULT: "#0ea5e9", soft: "#e0f2fe", border: "#7dd3fc" },
        customer: { DEFAULT: "#f59e0b", soft: "#fef3c7", border: "#fcd34d" },
        analyst: { DEFAULT: "#6366f1", soft: "#e0e7ff", border: "#a5b4fc" },
        verify: { DEFAULT: "#64748b", soft: "#f1f5f9", border: "#cbd5e1" },
      },
      borderRadius: { xl2: "1rem" },
      boxShadow: { soft: "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)" },
    },
  },
  plugins: [],
};
