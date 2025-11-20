/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
      colors: {
        'system-blue': '#007AFF',
        'system-green': '#34C759',
        'system-red': '#FF3B30',
        'system-orange': '#FF9500',
        'system-yellow': '#FFCC00',
        'system-purple': '#AF52DE',
        'system-teal': '#5AC8FA',
        'system-indigo': '#5856D6',
        'system-gray': '#8E8E93',
        'system-gray2': '#AEAEB2',
        'system-gray3': '#C7C7CC',
        'system-gray4': '#D1D1D6',
        'system-gray5': '#E5E5EA',
        'system-gray6': '#F2F2F7',
        'system-background': '#F5F5F7',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'subtle': '0 2px 15px rgba(0, 0, 0, 0.03)',
        'card': '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.1)',
      },
      keyframes: {
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'shimmer': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        }
      },
      animation: {
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'shimmer': 'shimmer 2s infinite',
      }
    },
  },
  plugins: [],
}

