'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Sun, Moon } from 'lucide-react'

interface ThemeToggleProps {
  className?: string
  iconClassName?: string
}

export function ThemeToggle({ className = '', iconClassName }: ThemeToggleProps = {}) {
  const [mounted, setMounted] = useState(false)
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    // The mounted check prevents a server/client theme-icon mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="w-8 h-8 rounded-full" />
  }

  return (
    <button
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className={`p-2 rounded-full transition-all duration-300 hover:scale-105 ${className}`}
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? (
        <Sun
          size={18}
          className={iconClassName ?? 'text-white/80 hover:text-white transition-colors'}
        />
      ) : (
        <Moon
          size={18}
          className={iconClassName ?? 'text-black/60 hover:text-black transition-colors'}
        />
      )}
    </button>
  )
}
