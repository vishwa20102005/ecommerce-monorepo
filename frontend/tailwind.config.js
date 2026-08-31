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
        gold: {
          50: '#fbf8ea',
          100: '#f6f0cb',
          200: '#eddca1',
          300: '#e3c572',
          400: '#dcad4b',
          500: '#cb912c',
          600: '#ae7223',
          700: '#8c531f',
          800: '#73431f',
          900: '#61371e',
        },
        obsidian: {
          50: '#f8fafc',
          100: '#f1f5f9',
          800: '#141824',
          850: '#0f131d',
          900: '#090c13',
          950: '#04060a',
        },
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'glow-sm': '0 0 15px rgba(203, 145, 44, 0.15)',
        'glow-md': '0 0 25px rgba(203, 145, 44, 0.25)',
        'glow-emerald': '0 0 25px rgba(16, 185, 129, 0.2)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      backgroundImage: {
        'radial-gradient': 'radial-gradient(circle at 50% 50%, var(--tw-gradient-stops))',
        'luxury-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 100%)',
      }
    },
  },
  plugins: [],
};
