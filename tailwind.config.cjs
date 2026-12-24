/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          bg: '#FFFFFF',
          surface: '#F7F7F7',
          ink: '#111111',
          muted: '#666666',
          border: '#E5E5E5',
          cta: '#000000',
          ctaHover: '#262626',
          success: '#16A34A',
          sale: '#DC2626',
        },
      },
    },
  },
  plugins: [],
};
