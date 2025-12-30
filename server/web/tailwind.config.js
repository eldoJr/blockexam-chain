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
        'bg-primary': '#42005a',
        'bg-primary-dark': '#10001b',
        'bg-secondary': '#21003b',
        'bg-secondary-dark': '#110125',
        'bg-light': '#f8fafc',
        'bg-light-secondary': '#f1f5f9',
        'text-primary': '#ffffff',
        'text-secondary': '#e2e8f0',
        'text-muted': '#94a3b8',
        'text-accent': '#a855f7',
        'text-success': '#10b981',
        'text-warning': '#f59e0b',
        'text-error': '#ef4444',
        'text-info': '#3b82f6',
        'text-dark': '#1e293b',
        'text-dark-secondary': '#475569',
        'text-dark-muted': '#64748b',
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'mono': ['JetBrains Mono', 'Fira Code', 'monospace'],
        'display': ['Poppins', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1rem' }],
        'sm': ['0.875rem', { lineHeight: '1.25rem' }],
        'base': ['1rem', { lineHeight: '1.5rem' }],
        'lg': ['1.125rem', { lineHeight: '1.75rem' }],
        'xl': ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
      },
    },
  },
  plugins: [],
}