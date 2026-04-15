/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        black: '#000000',
        void: '#050508',
        surface: '#0d0d10',
        card: '#111116',
        border: '#1a1a22',
        'border-bright': '#2a2a35',
      },
      boxShadow: {
        'glow-green': '0 0 20px rgba(16, 185, 129, 0.15)',
        'glow-green-lg': '0 0 40px rgba(16, 185, 129, 0.2)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.15)',
        'glow-card': '0 4px 24px rgba(0,0,0,0.6)',
      },
      backgroundImage: {
        'gradient-card': 'linear-gradient(135deg, #111116 0%, #0d0d10 100%)',
        'gradient-green': 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
        'gradient-red': 'linear-gradient(135deg, #dc2626 0%, #ef4444 100%)',
      },
    },
  },
  plugins: [],
};
