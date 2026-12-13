/** @type {import('tailwindcss').Config} */
// All values point at CSS custom properties in src/styles/tokens.css, so the
// token file is the single source of truth. Opacity modifiers (bg-ink/10) are
// applied with color-mix in oklab.
const token = (name) => `color-mix(in oklab, var(--${name}) calc(<alpha-value> * 100%), transparent)`;
const radius = 'var(--radius-default)';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    // Square corners everywhere; only true circles (dots, avatars-as-dots, spinners) stay round.
    borderRadius: { none: '0', sm: radius, DEFAULT: radius, md: radius, lg: radius, xl: radius, '2xl': radius, full: '9999px' },
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        raised: token('raised'),
        sidebar: token('sidebar'),
        line: 'var(--line)',
        'line-strong': 'var(--line-strong)',
        ink: token('ink'),
        'ink-2': token('ink-2'),
        'ink-3': token('ink-3'),
        'on-ink': token('on-ink'),
        chart: token('chart-neutral'),
        accent: { DEFAULT: token('accent'), hover: token('accent-hover'), soft: token('accent-soft'), on: token('on-accent') },
        positive: { DEFAULT: token('positive'), soft: token('positive-soft') },
        negative: { DEFAULT: token('negative'), soft: token('negative-soft') },
        caution: { DEFAULT: token('caution'), soft: token('caution-soft') },
      },
      fontFamily: {
        sans: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '16px' }],
        xs: ['var(--text-meta)', { lineHeight: 'var(--text-meta-lh)' }],
        sm: ['var(--text-small)', { lineHeight: 'var(--text-small-lh)' }],
        base: ['var(--text-body)', { lineHeight: 'var(--text-body-lh)' }],
        lg: ['18px', { lineHeight: '24px' }],
        xl: ['22px', { lineHeight: '28px' }],
        '2xl': ['var(--text-h2)', { lineHeight: 'var(--text-h2-lh)' }],
        '3xl': ['var(--text-h1)', { lineHeight: 'var(--text-h1-lh)' }],
      },
      spacing: {
        's1': 'var(--space-1)',
        's2': 'var(--space-2)',
        's3': 'var(--space-3)',
        's4': 'var(--space-4)',
        's5': 'var(--space-5)',
      },
      boxShadow: {
        card: '0 1px 2px var(--shadow-color)',
        float: '0 12px 32px -8px var(--shadow-strong), 0 1px 2px var(--shadow-color)',
        seg: '0 1px 2px var(--shadow-color), 0 0 0 1px var(--line-strong)',
        highlight: 'none',
        sheet: '0 1px 2px var(--shadow-color), 0 16px 32px -16px var(--shadow-strong)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
