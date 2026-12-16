/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        canvas: '#F6F8FC',
        ink: '#181A20',
        royal: '#2563EB',
        peach: '#FF9F68',
        lavender: '#C7C9FF',
        mint: '#DCFCE7',
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(15, 23, 42, 0.08)',
        card: '0 14px 36px -12px rgba(37, 99, 235, 0.12)',
        nav: '0 18px 40px -10px rgba(24, 26, 32, 0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
