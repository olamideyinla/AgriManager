/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2D6A4F',
          50: '#E8F5EE',
          100: '#C5E4D1',
          200: '#9BCFB0',
          300: '#71BA8F',
          400: '#4DA876',
          500: '#2D6A4F',
          600: '#256040',
          700: '#1B5132',
          800: '#123D24',
          900: '#092918',
        },
        secondary: {
          DEFAULT: '#8B6914',
          50: '#FDF5E6',
          100: '#F7E3B3',
          200: '#F0CF7D',
          300: '#E9BB47',
          400: '#DDA820',
          500: '#8B6914',
          600: '#7A5C11',
          700: '#634A0D',
          800: '#4C380A',
          900: '#352606',
        },
        accent: {
          DEFAULT: '#DAA520',
          light: '#F0CC5A',
          dark: '#B8891A',
        },
        earth: {
          50: '#FAF7F2',
          100: '#F0E8D8',
          200: '#E0CEAF',
          300: '#CBB086',
          400: '#B89460',
          500: '#8B6914',
        },
        // ── Homepage design system (mirrors the reference tokens exactly) ──
        ag: {
          50: '#e8f5ee', 100: '#cfe8da', 200: '#9bcfb0', 400: '#3f8f68',
          600: '#2d6a4f', 700: '#256040', 800: '#123d24', 900: '#0a1f13',
          bg: '#fcfdfd', surface: '#f3f4f6',
          ink: '#111827', body: '#4b5563',
          border: '#e5e7eb', 'border-strong': '#d1d5db',
          link: '#256040', subtle: '#e8f5ee',
        },
        appc: {
          ink: '#0d0d0d', text: '#3f3f46', muted: '#7c7c85', faint: '#a6a6ae',
          line: '#ebebf0', panel: '#f9f8fd', up: '#21b558', income: '#21c459', cost: '#3bbbf8',
        },
        code: { amber: '#f2a516', coral: '#f2695c', green: '#21c459', sky: '#3bbbf8' },
      },
      fontSize: {
        'display-xl': ['3.6875rem', { lineHeight: '1', letterSpacing: '-0.025em' }],
        'display-lg': ['2.9375rem', { lineHeight: '3.25rem', letterSpacing: '-0.025em' }],
        'display-md': ['2.1875rem', { lineHeight: '2.75rem', letterSpacing: '-0.02em' }],
        'display-xs': ['1.4375rem', { lineHeight: '2rem', letterSpacing: '-0.015em' }],
      },
      maxWidth: { '7xl': '80rem' },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ["'Playfair Display'", 'Georgia', 'serif'],
        body: ["'DM Sans'", 'system-ui', 'sans-serif'],
      },
      screens: {
        xs: '375px',
      },
      height: {
        dvh: '100dvh',
      },
      minHeight: {
        dvh: '100dvh',
      },
    },
  },
  plugins: [],
}
