/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      opacity: { 12: "0.12", 35: "0.35" },
      colors: {
        sidebar: "rgb(var(--color-sidebar) / <alpha-value>)",
        background: "rgb(var(--color-background) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        card: "rgb(var(--color-card) / <alpha-value>)",
        elevated: "rgb(var(--color-elevated) / <alpha-value>)",
        hover: "rgb(var(--color-hover) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",

        primary: "rgb(var(--color-primary) / <alpha-value>)",
        action: "rgb(var(--color-action) / <alpha-value>)",
        outline: "rgb(var(--color-outline) / <alpha-value>)",
        dangerAction: "rgb(var(--color-danger-action) / <alpha-value>)",
        primaryHover: "rgb(var(--color-primary-hover) / <alpha-value>)",

        text: "rgb(var(--color-text) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",

        success: "rgb(var(--color-success) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        danger: "rgb(var(--color-danger) / <alpha-value>)",
        info: "rgb(var(--color-info) / <alpha-value>)",
      },

      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          "system-ui",
          "sans-serif",
        ],
      },

      borderRadius: {
        xl: "12px",
        "2xl": "16px",
        "3xl": "20px",
      },

      boxShadow: {
        card: "var(--shadow-card)",
        glow: "var(--shadow-glow)",
      },
    },
  },
  plugins: [],
};
