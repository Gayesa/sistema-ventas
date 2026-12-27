/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        brandPrimary: 'var(--color-primario)',
        brandSecondary: 'var(--color-secundario)',
        brandAccent: 'var(--color-acento)',
        brandBg: 'var(--color-fondo)',
        brandText: 'var(--color-texto)',
        brandBtnText: 'var(--color-boton-texto)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
