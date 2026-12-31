import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['var(--font-lexend)', 'system-ui', 'sans-serif'] },
      colors: {
        page: '#EEF1F6',
        ink: '#161F33',
        muted: '#56607A',
        line: '#D6DCE7',
        // Navy is the brand; the other five are the "house" colours.
        // Each has a tint for fills, a base for marks and a deep for text.
        brand: { tint: '#DDE5F3', DEFAULT: '#1E3A6E', deep: '#14264A' },
        pine: { tint: '#DBEAE3', DEFAULT: '#1F6B57', deep: '#12372F' },
        sky: { tint: '#DBE9F7', DEFAULT: '#4C8FD0', deep: '#1D4E80' },
        marigold: { tint: '#FBEBC4', DEFAULT: '#E8A91C', deep: '#6B4A05' },
        brick: { tint: '#F9DFDA', DEFAULT: '#D65A45', deep: '#8C2F22' },
        plum: { tint: '#EADFF2', DEFAULT: '#8E5BB5', deep: '#5B2F7A' },
      },
      keyframes: {
        'sheet-in': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'dialog-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        'sheet-in': 'sheet-in 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        'dialog-in': 'dialog-in 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        'fade-in': 'fade-in 180ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
