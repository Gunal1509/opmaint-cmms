import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0F172A',
        foreground: '#F8FAFC',
        card: '#111827',
        'card-foreground': '#F8FAFC',
        primary: '#16A34A',
        secondary: '#22C55E',
        accent: '#DC2626',
        muted: '#1E293B',
        'muted-foreground': '#94A3B8',
        border: '#334155',
      },
    },
  },
  plugins: [],
};

export default config;
