/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: 'rgb(var(--background))',
        foreground: 'rgb(var(--foreground))',
        'foreground-muted': 'rgb(var(--foreground-muted))',
        danger: 'rgb(var(--danger))',
        'danger-hover': 'rgb(var(--danger-hover))',
        'danger-foreground': 'rgb(var(--danger-foreground))',
      },
      backgroundColor: {
        'gold-metallic': 'var(--gold-metallic)',
      },
      borderColor: {
        gold: 'var(--gold-border)',
      },
      boxShadow: {
        gold: '0 4px 20px var(--gold-shadow)',
        'gold-lg': '0 8px 40px var(--gold-shadow)',
      },
    },
  },
  plugins: [],
}
