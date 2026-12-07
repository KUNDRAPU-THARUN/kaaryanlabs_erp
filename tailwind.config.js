/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        card: 'var(--bg-card)',
        subtle: 'var(--bg-subtle)',
        hover: 'var(--bg-hover)',
        edge: {
          DEFAULT: 'var(--border-default)',
          strong: 'var(--border-strong)',
        },
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        accent: {
          primary: 'var(--accent-primary)',
          hover: 'var(--accent-hover)',
          tint: 'var(--accent-tint)',
          border: 'var(--accent-border)',
        },
        status: {
          'success-base': 'var(--status-success-base)',
          'success-text': 'var(--status-success-text)',
          'success-bg': 'var(--status-success-bg)',
          'success-border': 'var(--status-success-border)',
          'warning-base': 'var(--status-warning-base)',
          'warning-text': 'var(--status-warning-text)',
          'warning-bg': 'var(--status-warning-bg)',
          'warning-border': 'var(--status-warning-border)',
          'danger-base': 'var(--status-danger-base)',
          'danger-text': 'var(--status-danger-text)',
          'danger-bg': 'var(--status-danger-bg)',
          'danger-border': 'var(--status-danger-border)',
          'info-base': 'var(--status-info-base)',
          'info-text': 'var(--status-info-text)',
          'info-bg': 'var(--status-info-bg)',
          'info-border': 'var(--status-info-border)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        login: ['Montserrat', 'Inter', 'Arial', 'sans-serif'],
        serif: ['Instrument Serif', 'serif'],
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '1rem',
      },
      boxShadow: {
        subtle: 'var(--shadow-subtle)',
        card: 'var(--shadow-card)',
        elevated: 'var(--shadow-elevated)',
      },
    },
  },
  plugins: [],
};
