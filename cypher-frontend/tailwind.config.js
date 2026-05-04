/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ── Semantic theme tokens (map directly to CSS variables) ──────────────
        // These update automatically in light/dark mode so every Tailwind class
        // like text-gray-400, bg-gray-800 etc. responds to the html.light class.
        gray: {
          950: 'var(--bg)',       // deepest bg
          900: 'var(--panel)',    // panel / sidebar bg
          800: 'var(--surface)',  // card / input surface
          750: 'var(--surface)',  // (alias)
          700: 'var(--surface-2)',// hover / secondary surface
          600: 'var(--border)',   // border
          500: 'var(--text-4)',   // placeholder / faintest text
          400: 'var(--text-3)',   // subdued text (common: gray-400)
          300: 'var(--text-2)',   // secondary text (common: gray-300)
          200: 'var(--text-2)',   // (alias)
          100: 'var(--text)',     // primary text (light shade)
          50:  'var(--text)',     // (alias)
        },

        // ── Brand accent (static — same in both themes) ─────────────────────
        indigo: {
          600: '#5e6ad2',
          500: '#7170ff',
          400: '#828fff',
          300: '#a8aff8',
          900: 'rgba(94,106,210,0.08)',
          800: 'rgba(94,106,210,0.15)',
        },

        // ── Legacy cyber namespace (kept for backward compat) ───────────────
        cyber: {
          bg:           'var(--bg)',
          surface:      'var(--surface)',
          border:       'var(--border)',
          accent:       '#5e6ad2',
          'accent-dark':'#4f46e5',
          success:      '#10b981',
          danger:       '#ef4444',
          warning:      '#f59e0b',
          muted:        'var(--text-3)',
        },
      },

      // ── Typography ───────────────────────────────────────────────────────
      fontWeight: {
        '510': '510',
        '590': '590',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        space: ['Space Grotesk', 'sans-serif'],
        mono: ['ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}
