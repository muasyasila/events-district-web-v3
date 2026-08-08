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

  // ─── Detect when sticky bar is visible ──────────────────────────────────
  useEffect(() => {
    const onScroll = () => {
      // Only check for sticky bar if it actually exists on the page
      const stickyBar = document.querySelector('.fixed.bottom-0.z-50')

      if (stickyBar) {
        // Sticky bar exists - check if it's visible (hero is scrolled past)
        const heroElement = document.querySelector('[data-hero-section]')
        if (heroElement) {
          const rect = heroElement.getBoundingClientRect()
          setShowSticky(rect.bottom < 0)
        } else {
          // If no hero section, check if sticky bar is in viewport
          const stickyRect = stickyBar.getBoundingClientRect()
          setShowSticky(stickyRect.top < window.innerHeight)
        }
      } else {
        // No sticky bar on this page - bubbles stay at normal position
        setShowSticky(false)
      }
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
        className="fixed z-50 flex h-14 w-14 items-center justify-center rounded-full text-black shadow-lg transition-all duration-300"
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
