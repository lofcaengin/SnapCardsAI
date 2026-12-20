/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Bklit chart classes; values live in index.css.
        'chart-tooltip-background': 'var(--chart-tooltip-background)',
        'chart-tooltip-foreground': 'var(--chart-tooltip-foreground)',
        'chart-tooltip-muted': 'var(--chart-tooltip-muted)',
        'chart-label': 'var(--chart-label)',
        'chart-line-primary': 'var(--chart-line-primary)',
        'chart-line-secondary': 'var(--chart-line-secondary)',
        polynesian_blue: {
          DEFAULT: '#16171A',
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
        // DESIGN.md tokens, uiarc-style neutrals: near-black actions on light grey.
        page: '#F7F7F7',
        card: '#FFFFFF',
        ink: '#262931',
        muted: '#5B626D',
        subtle: '#6B7079',
        line: '#ECECEC',
        track: '#ECECEC',
        accent: '#16171A',
        'accent-pressed': '#2C2D31',
        'on-accent': '#FFFFFF',
        // Tappable words in a text (word picker and the landing demo).
        mark: '#2F5FD0',
        'mark-bg': '#DCE7FC',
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
        control: '14px',
        card: '20px'
      },
      fontFamily: {
        'sans': ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Arial', 'sans-serif'],
        // Landing page type: Geist for headings, Inter for text.
        'display': ['Geist', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        'text': ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      keyframes: {
        // Landing hero: each headline word rises out of a blur.
        'word-in': {
          '0%': { transform: 'translateY(0.62em)', opacity: '0', filter: 'blur(8px)' }
        },
        'fade-up': {
          '0%': { transform: 'translateY(16px)', opacity: '0' }
        }
      },
      animation: {
        'word-in': 'word-in 0.76s cubic-bezier(0.16, 1, 0.3, 1) backwards',
        'fade-up': 'fade-up 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.32s backwards'
      }
    },
  },
  plugins: [],
};
