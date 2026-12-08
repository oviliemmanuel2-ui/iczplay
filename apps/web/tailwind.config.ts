import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#101C35',
          'navy-deep': '#0B1427',
          slate: '#1E2B43',
          'slate-light': '#273856',
          border: '#2D3F61',
          green: '#00E676',
          'green-hover': '#00CC69',
          gold: '#FFB020',
          light: '#F2F5F8',
          'light-border': '#D8E1EC',
        },
      },
      boxShadow: {
        'brand-card': '0 10px 30px -12px rgba(5, 10, 24, 0.65)',
        'brand-glow': '0 0 24px -4px rgba(0, 230, 118, 0.28)',
        'brand-gold': '0 0 20px -4px rgba(255, 176, 32, 0.25)',
      },
    },
  },
  plugins: [],
};

export default config;
