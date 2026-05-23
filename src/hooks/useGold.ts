// src/hooks/useGold.ts

'use client'

import { useTheme } from 'next-themes'

export function useGold() {
  const { theme, resolvedTheme } = useTheme()
  const isDark = theme === 'dark' || resolvedTheme === 'dark'
  
  return {
    isDark,
    colors: {
      light: 'var(--gold-light)',
      dark: 'var(--gold-dark)',
      metallic: 'var(--gold-metallic)',
      border: 'var(--gold-border)',
      shadow: 'var(--gold-shadow)',
      glow: 'var(--gold-glow)',
    },
    // Helper to get inline style for gold elements
    getMetallicStyle: () => ({
      background: 'var(--gold-metallic)',
    }),
    getBorderStyle: () => ({
      borderColor: 'var(--gold-border)',
    }),
    getShadowStyle: () => ({
      boxShadow: `0 4px 20px var(--gold-shadow)`,
    }),
  }
}