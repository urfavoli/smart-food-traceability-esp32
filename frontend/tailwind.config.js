/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Consolas', "'Cascadia Mono'", "'Courier New'", 'monospace'],
        mono: ['Consolas', "'Cascadia Mono'", "'Courier New'", 'monospace'],
      },
    },
  },
  plugins: [],
};
