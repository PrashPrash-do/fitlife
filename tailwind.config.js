// ProFit AI design system.
// Base: near-black neutrals. Accent: neon lime (progress, goals, primary buttons).
// Energy: orange (streaks, burn). Data: blue (steps, heart rate).
// The app's classes still say emerald/slate/sky; this file points them at the new palette.
const lime = { 50: '#F7FFD6', 100: '#EEFFA8', 200: '#E3FF70', 300: '#D6FF3D', 400: '#C8FF00', 500: '#C8FF00', 600: '#A6D600', 700: '#7E9E00', 800: '#587300', 900: '#3A4A00', 950: '#1E2800' };
const ink = { 50: '#F4F5F7', 100: '#E8EAED', 200: '#D2D5DB', 300: '#B3B8C2', 400: '#8E95A3', 500: '#6B7280', 600: '#3F4450', 700: '#2A2E37', 800: '#1D2028', 900: '#14161B', 950: '#0B0C0F' };
const blue = { 300: '#8FD0F5', 400: '#4FB3EE', 500: '#2D9CDB', 600: '#2183BD' };
const flame = { 300: '#FFB070', 400: '#FF8A2B', 500: '#FF7A1A', 600: '#E05F00' };
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: { emerald: lime, slate: ink, sky: blue, teal: blue, orange: flame, amber: flame },
      fontFamily: {
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', '"Inter Variable"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
