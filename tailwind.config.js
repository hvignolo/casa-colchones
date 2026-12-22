/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#ff5e3a',
          light: '#ff7a56',
          dark: '#e5441f',
        },
        secondary: {
          DEFAULT: '#f8f9fa',
        },
        gradient: {
          start: '#ff5e3a',
          end: '#ff8a80',
        },
        // Paleta de la tienda pública (landing + catálogo)
        sage: {
          50: '#F1F5F4',
          100: '#E3ECEA',
          200: '#C7D8D6',
          300: '#9FBDBC',
          400: '#79A1A2',
          500: '#5F8A8C',
          600: '#4C7275',
          700: '#3E5D60',
          800: '#324B4D',
          900: '#243638',
        },
        honey: {
          200: '#F8E2AE',
          300: '#F3CF7E',
          400: '#EDBE55',
          500: '#E3A92E',
          600: '#C98F1A',
        },
        ink: {
          DEFAULT: '#1E2B2C',
          soft: '#56666A',
        },
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #ff5e3a 0%, #ff8a80 100%)',
        'gradient-secondary': 'linear-gradient(135deg, #ff7a56 0%, #ffa726 100%)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        site: '1800px',
      },
      boxShadow: {
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'card-hover': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        'soft': '0 18px 40px -20px rgba(36, 54, 56, 0.28)',
        'soft-lg': '0 30px 60px -28px rgba(36, 54, 56, 0.35)',
      }
    },
  },
  plugins: [],
}