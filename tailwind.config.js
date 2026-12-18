/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        polynesian_blue: {
          DEFAULT: '#1E3A8A',
          50: '#E6F0FF',
          100: '#CCE1FF',
          200: '#99C3FF',
          300: '#66A5FF',
          400: '#3387FF',
          500: '#1E3A8A',
          600: '#1A3278',
          700: '#162A66',
          800: '#122254',
          900: '#0E1A42'
        },
        moonstone: {
          DEFAULT: '#3AA6B9',
          50: '#E8F7F9',
          100: '#D1EFF3',
          200: '#A3DFE7',
          300: '#75CFDB',
          400: '#47BFCF',
          500: '#3AA6B9',
          600: '#2E8594',
          700: '#23646F',
          800: '#17424A',
          900: '#0C2125'
        },
        tekhelet: {
          DEFAULT: '#5D3587',
          50: '#F1ECFA',
          100: '#E3D9F5',
          200: '#C7B3EB',
          300: '#AB8DE1',
          400: '#8F67D7',
          500: '#5D3587',
          600: '#4A2A6C',
          700: '#382051',
          800: '#251536',
          900: '#130B1B'
        },
        orange_red: {
          DEFAULT: '#FF6B35',
          50: '#FFF2ED',
          100: '#FFE5DB',
          200: '#FFCBB7',
          300: '#FFB193',
          400: '#FF976F',
          500: '#FF6B35',
          600: '#FF4500',
          700: '#CC3700',
          800: '#992900',
          900: '#661B00'
        },
        yellow_green: {
          DEFAULT: '#C7D36F',
          50: '#F6F9E8',
          100: '#EDF3D1',
          200: '#DBE7A3',
          300: '#C9DB75',
          400: '#C7D36F',
          500: '#B5C747',
          600: '#949F39',
          700: '#70772B',
          800: '#4C4F1D',
          900: '#28270F'
        },
        page: '#EEF2F8',
        card: '#FFFFFF',
        ink: '#0F172A',
        muted: '#475569',
        subtle: '#64748B',
        line: '#E2E8F0',
        track: '#E8EEF6',
        accent: '#2563EB',
        'accent-pressed': '#1D4ED8',
        'on-accent': '#FFFFFF',
        knew: '#047857',
        'knew-bg': '#ECFDF5',
        'knew-border': '#6EE7B7',
        'knew-pressed': '#D1FAE5',
        'knew-pressed-border': '#34D399',
        guessed: '#B45309',
        'guessed-bg': '#FFFBEB',
        'guessed-border': '#FCD34D',
        'guessed-pressed': '#FEF3C7',
        'guessed-pressed-border': '#F59E0B',
        missed: '#BE123C',
        'missed-bg': '#FFF1F2',
        'missed-border': '#FECDD3',
        'missed-pressed': '#FFE4E6',
        'missed-pressed-border': '#FB7185'
      },
      borderRadius: {
        control: '12px',
        card: '16px'
      },
      fontFamily: {
        'sans': ['Roboto', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Arial', 'sans-serif'],
        'roboto': ['Roboto', 'sans-serif']
      }
    },
  },
  plugins: [],
};
