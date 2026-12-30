/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Core Showed Up tokens — dark only.
        app: '#050706',
        glow: '#101A10',
        card: {
          DEFAULT: '#0E1410',
          from: '#0E1410',
          to: '#151F16',
        },
        lime: '#B7FF00',
        cream: '#F4F7F2',
        muted: '#A4AEA5',
        ink: '#101800',
        // Card border: white @ 9%, 1px.
        line: 'rgba(255, 255, 255, 0.09)',
      },
      fontFamily: {
        sans: [
          'Gilroy',
          'Manrope',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
      },
      fontSize: {
        // display 32–40px bold · heading 20–24px bold · body 15–16px · caption 12–13px
        display: ['2.125rem', { lineHeight: '1.06', letterSpacing: '-0.03em', fontWeight: '800' }],
        'display-lg': ['2.5rem', { lineHeight: '1.02', letterSpacing: '-0.035em', fontWeight: '800' }],
        'heading-lg': ['1.5rem', { lineHeight: '1.18', letterSpacing: '-0.02em', fontWeight: '700' }],
        heading: ['1.375rem', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '700' }],
        'heading-sm': ['1.25rem', { lineHeight: '1.25', letterSpacing: '-0.015em', fontWeight: '700' }],
        'body-lg': ['1rem', { lineHeight: '1.55' }],
        body: ['0.9375rem', { lineHeight: '1.55' }],
        caption: ['0.8125rem', { lineHeight: '1.45' }],
        'caption-sm': ['0.75rem', { lineHeight: '1.4' }],
      },
      borderRadius: {
        card: '18px',
        phone: '36px',
      },
      backgroundImage: {
        'top-glow':
          'radial-gradient(ellipse 85% 60% at 50% 0%, #101A10 0%, rgba(16, 26, 16, 0.6) 42%, rgba(5, 7, 6, 0) 78%)',
        'card-gradient': 'linear-gradient(155deg, #0E1410 0%, #151F16 100%)',
      },
      boxShadow: {
        card: 'inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 18px 40px -28px rgba(0, 0, 0, 0.95)',
        phone:
          '0 0 0 1px rgba(255, 255, 255, 0.05), 0 0 90px -18px rgba(183, 255, 0, 0.16), 0 40px 120px 10px rgba(0, 0, 0, 0.75)',
        nav: '0 20px 50px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
        pill: '0 12px 32px -12px rgba(0, 0, 0, 0.75)',
        'btn-lime': '0 12px 28px -12px rgba(183, 255, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
