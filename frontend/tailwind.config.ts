import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1b1340',
        mute: '#554c7a',
        lavender: { 50: '#faf8ff', 100: '#f1edff', 200: '#e4dcff', 300: '#cfc2ff' },
        violet: {
          400: '#9b6bff', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9', 800: '#5b21b6', 900: '#3b1f7c', 950: '#231352',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans Variable"', '"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 10px 40px -18px rgba(91,52,201,.45)',
        lift: '0 18px 50px -22px rgba(91,52,201,.55)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { shimmer: 'shimmer 1.6s infinite' },
    },
  },
  plugins: [],
};
export default config;
