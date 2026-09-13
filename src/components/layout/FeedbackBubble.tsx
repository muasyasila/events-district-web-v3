'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { MessageSquare } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useGold } from '@/hooks/useGold'
import FeedbackModal from './FeedbackModal'

export default function FeedbackBubble() {
  const pathname = usePathname()
  const { colors: gold } = useGold()
  const [open, setOpen] = useState(false)
  const [showSticky, setShowSticky] = useState(false)
  const [isPastHero, setIsPastHero] = useState(false)

  // ─── Detect when sticky bar is visible ──────────────────────────────────
  useEffect(() => {
    const onScroll = () => {
      const stickyBar = document.querySelector('.fixed.bottom-0.z-50')
      const heroElement = document.querySelector('[data-hero-section]')

      if (heroElement) {
        const rect = heroElement.getBoundingClientRect()
        const pastHero = rect.bottom < window.innerHeight - 24
        setIsPastHero(pastHero)
        setShowSticky(Boolean(stickyBar) && pastHero)
        return
      }

      if (stickyBar) {
        const stickyRect = stickyBar.getBoundingClientRect()
        setShowSticky(stickyRect.top < window.innerHeight)
      } else {
        setShowSticky(false)
      }
      setIsPastHero(true)
    }

    // Initial check after a short delay
    setTimeout(onScroll, 200)

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // ─── Hide on admin routes (AFTER hooks) ─────────────────────────────────
  if (pathname?.startsWith('/admin')) return null

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Share feedback"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className={`fixed z-50 flex h-14 w-14 items-center justify-center rounded-full text-black shadow-lg transition-all duration-500 md:opacity-100 md:pointer-events-auto ${isPastHero ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        style={{
          background: gold.metallic,
          boxShadow: `0 4px 20px ${gold.shadow}`,
          bottom: showSticky ? '84px' : '24px',
          left: '24px',
        }}
      >
        <MessageSquare size={24} />
      </motion.button>

      <FeedbackModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
