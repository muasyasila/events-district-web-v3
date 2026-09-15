'use client'

// src/components/blog/ReadingProgressBar.tsx
// The only piece of a blog post page that needs to be a Client Component -
// it tracks scroll position to fill a thin sticky bar under the fixed nav.

import { useEffect, useState } from 'react'

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0
      setProgress(Math.min(100, Math.max(0, pct)))
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll)
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  return (
    <div
      className="fixed top-16 lg:top-20 left-0 right-0 h-0.5 z-40 bg-foreground/10"
      aria-hidden="true"
    >
      <div
        className="h-full"
        style={{ width: `${progress}%`, background: 'var(--gold-metallic)' }}
      />
    </div>
  )
}
