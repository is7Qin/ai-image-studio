/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Theme-driven semantic tokens — swapped by .dark on <html>
        canvas: 'rgb(var(--c-canvas-rgb) / <alpha-value>)',
        ink: 'rgb(var(--c-ink-rgb) / <alpha-value>)',
        paper: 'rgb(var(--c-paper-rgb) / <alpha-value>)',
        // Override Tailwind's hard-coded black/white so existing classes follow theme.
        // Both follow the alpha-aware <alpha-value> pattern so /50, /70 etc. work.
        black: 'rgb(var(--c-ink-rgb) / <alpha-value>)',
        white: 'rgb(var(--c-paper-rgb) / <alpha-value>)',
        // Always-true white & black for use as fixed text on accent buttons
        pure: {
          white: '#FFFFFF',
          black: '#000000',
        },
        // Accents — slightly brighter pair under .dark via CSS vars
        hyper: 'rgb(var(--c-hyper-rgb) / <alpha-value>)',
        signal: 'rgb(var(--c-signal-rgb) / <alpha-value>)',
        alert: 'rgb(var(--c-alert-rgb) / <alpha-value>)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        btn: 'var(--shadow-btn)',
      },
    },
  },
  plugins: [],
};
