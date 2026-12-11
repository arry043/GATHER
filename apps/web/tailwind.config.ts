import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        'ink-black': 'var(--color-ink-black)',
        'paper-white': 'var(--color-paper-white)',
        'mist-gray': 'var(--color-mist-gray)',
        'fog-white': 'var(--color-fog-white)',
        'slate-gray': 'var(--color-slate-gray)',
        'ash-gray': 'var(--color-ash-gray)',
        'smoke-gray': 'var(--color-smoke-gray)',
        'blush-peach': 'var(--color-blush-peach)',
        'sienna-brown': 'var(--color-sienna-brown)',
        hairline: 'var(--color-hairline)',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        full: 'var(--radius-full)',
      },
      spacing: {
        s4: 'var(--spacing-4)',
        s8: 'var(--spacing-8)',
        s12: 'var(--spacing-12)',
        s16: 'var(--spacing-16)',
        s20: 'var(--spacing-20)',
        s24: 'var(--spacing-24)',
        s28: 'var(--spacing-28)',
        s32: 'var(--spacing-32)',
        s40: 'var(--spacing-40)',
        s64: 'var(--spacing-64)',
        s80: 'var(--spacing-80)',
        s96: 'var(--spacing-96)',
        s124: 'var(--spacing-124)',
        s128: 'var(--spacing-128)',
        s160: 'var(--spacing-160)',
      },
      fontFamily: {
        display: ['var(--font-source-serif-4)', 'Georgia', 'serif'],
        heading: ['var(--font-source-serif-4)', 'Georgia', 'serif'],
        subheading: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        body: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        caption: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        label: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-source-code-pro)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['90px', { lineHeight: '1.3', letterSpacing: '-2.25px', fontWeight: '400' }],
        'display-mobile': [
          '32px',
          { lineHeight: '1.25', letterSpacing: '-0.5px', fontWeight: '400' },
        ],
        'heading-lg': ['64px', { lineHeight: '1.3', letterSpacing: '-0.96px', fontWeight: '400' }],
        'heading-lg-mobile': [
          '28px',
          { lineHeight: '1.25', letterSpacing: '-0.4px', fontWeight: '400' },
        ],
        heading: ['44px', { lineHeight: '1.3', letterSpacing: '-0.66px', fontWeight: '400' }],
        'heading-mobile': [
          '24px',
          { lineHeight: '1.3', letterSpacing: '-0.3px', fontWeight: '400' },
        ],
        'heading-sm': ['26px', { lineHeight: '1.18', letterSpacing: '-0.23px', fontWeight: '500' }],
        subheading: ['22px', { lineHeight: '1.5', letterSpacing: '-0.16px', fontWeight: '400' }],
        'body-lg': ['20px', { lineHeight: '1.35', letterSpacing: '0px', fontWeight: '400' }],
        body: ['17px', { lineHeight: '1.35', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '1.45', letterSpacing: '0px', fontWeight: '400' }],
        caption: ['15px', { lineHeight: '1.5', letterSpacing: '0px', fontWeight: '400' }],
        'label-sm': ['14px', { lineHeight: '1.4', letterSpacing: '0px', fontWeight: '400' }],
        'mono-sm': ['13px', { lineHeight: '1.4', letterSpacing: '0px', fontWeight: '400' }],
      },
      boxShadow: {
        subtle: 'var(--shadow-subtle)',
        elevated: 'var(--shadow-elevated)',
      },
      transitionDuration: {
        'state-change': 'var(--duration-state-change)',
        'surface-enter': 'var(--duration-surface-enter)',
        'surface-exit': 'var(--duration-surface-exit)',
      },
      transitionTimingFunction: {
        'state-change': 'var(--ease-state-change)',
        'surface-enter': 'var(--ease-surface-enter)',
        'surface-exit': 'var(--ease-surface-exit)',
      },
      maxWidth: {
        container: 'var(--container-max-width)',
      },
    },
  },
  plugins: [],
};

export default config;
