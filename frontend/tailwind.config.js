/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: {
          light: '#F5F4F0',
          dark: '#0B0C0F',
        },
        accent: {
          DEFAULT: '#0F766E',
          hover: '#115E59',
          light: '#14B8A6',
        },
      },
    },
  },
  plugins: [],
};
