/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
      },
      colors: {
        brand: {
          black: '#000000',
          cyan: '#02A9D9',
          turquoise: '#18C6A2',
          emerald: '#16CB9B',
          white: '#FFFFFF',
          red: '#EA6665',
          charcoal: '#111315',
          surface: '#1C2225',
          muted: '#737D82',
          light: '#D4DADD',
        },
      },
    },
  },
  plugins: [],
};
