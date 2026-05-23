// src/lib/theme.ts

export const brandColors = {
  // Primary brand color - Change this ONE value to update entire site
  primary: {
    light: '#D4AF37',      // ← CHANGE THIS for main gold color
    dark: '#FFD700',       // ← CHANGE THIS for dark mode gold
    metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  },
  // Secondary / accent colors
  secondary: {
    light: '#9CA3AF',
    dark: '#6B7280',
  },
  // UI elements
  ui: {
    border: 'rgba(212, 175, 55, 0.22)',
    shadow: 'rgba(212, 175, 55, 0.18)',
    glow: 'rgba(212, 175, 55, 0.07)',
  }
}

// Helper to get gradient with custom colors
export function getMetallicGradient(color1: string = brandColors.primary.light, color2: string = '#FFF2A8', color3: string = brandColors.primary.light) {
  return `linear-gradient(135deg, ${color1} 0%, ${color2} 50%, ${color3} 100%)`
}

// CSS variables for Tailwind to consume
export const themeCSSVariables = {
  '--gold-light': brandColors.primary.light,
  '--gold-dark': brandColors.primary.dark,
  '--gold-metallic': brandColors.primary.metallic,
  '--gold-border': brandColors.ui.border,
  '--gold-shadow': brandColors.ui.shadow,
  '--gold-glow': brandColors.ui.glow,
}