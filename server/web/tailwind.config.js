/** @type {import('tailwindcss').Config} */
// Design tokens: light graphite ramp, one ink-blue accent, toned semantic colors.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#f7f7f8', // page background
        surface: '#ffffff', // cards, panels
        raised: '#f2f2f4', // inputs, hovered / active rows
        sidebar: '#fbfbfc',
        line: 'rgb(23 23 23 / 0.08)', // hairline
        'line-strong': 'rgb(23 23 23 / 0.14)',
        ink: '#18181b', // primary text
        'ink-2': '#52525b', // secondary text
        'ink-3': '#71717a', // muted text, icons
        accent: { DEFAULT: '#2848c8', hover: '#203ba6', soft: '#eef1fc' },
        positive: { DEFAULT: '#15803d', soft: '#edf7f0' },
        negative: { DEFAULT: '#c4302b', soft: '#fcf0ef' },
        caution: { DEFAULT: '#a15c07', soft: '#fdf5e8' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '16px' }],
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['13px', { lineHeight: '20px' }],
        base: ['14px', { lineHeight: '20px' }],
        lg: ['16px', { lineHeight: '24px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['24px', { lineHeight: '28px' }],
        '3xl': ['28px', { lineHeight: '32px' }],
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.04)',
        float: '0 8px 24px rgb(0 0 0 / 0.08), 0 1px 2px rgb(0 0 0 / 0.04)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
