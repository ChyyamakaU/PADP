/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        padp: {
          50: '#eef7f3',
          100: '#d5ece2',
          200: '#addac7',
          300: '#7bc1a5',
          400: '#48a380',
          500: '#248561',
          600: '#166534',
          700: '#115137',
          800: '#0d3e2b',
          900: '#092c1f',
          950: '#051b13',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
