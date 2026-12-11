/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './**/*.{ts,tsx}', '!./node_modules/**', '!./api/**'],
  theme: {
    extend: {
      colors: {
        brand: { 50:'#eef2ff',100:'#e0e7ff',200:'#c7d2fe',300:'#a5b4fc',400:'#818cf8',500:'#6366f1',600:'#4f46e5',700:'#4338ca',800:'#3730a3',900:'#312e81' },
        ink: '#0F172A',
      },
      fontFamily: {
        sans: ['Inter','system-ui','-apple-system','Segoe UI','Roboto','Noto Sans','Noto Sans Devanagari','Noto Sans Kannada','sans-serif'],
        display: ['"Plus Jakarta Sans"','Inter','system-ui','sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(15,23,42,0.08)',
        lift: '0 20px 45px rgba(79,70,229,0.18)',
      },
      animation: {
        'fade-up': 'fadeUp 0.7s cubic-bezier(0.16,1,0.3,1) both',
        'float': 'float 6s ease-in-out infinite',
        'marquee': 'marquee 70s linear infinite',
      },
    },
  },
  plugins: [],
};
