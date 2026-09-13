'use client'

import { motion } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

const WHATSAPP_NUMBER = '254768842000'
const WHATSAPP_MESSAGE = 'Hi Events District! I have a question about your services.'

export default function WhatsAppBubble() {
  const pathname = usePathname()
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

  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
      className={`fixed z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-500 md:opacity-100 md:pointer-events-auto ${isPastHero ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      style={{
        backgroundColor: '#25D366',
        boxShadow: '0 4px 20px rgba(37, 211, 102, 0.5)',
        bottom: showSticky ? '84px' : '24px',
        right: '24px',
      }}
    >
      <svg
        viewBox="0 0 32 32"
        width="28"
        height="28"
        fill="white"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M16.001 3C9.373 3 4 8.373 4 15.001c0 2.386.696 4.61 1.902 6.481L4 29l7.72-1.865A11.94 11.94 0 0 0 16.001 27C22.629 27 28 21.629 28 15.001 28 8.373 22.629 3 16.001 3zm6.965 17.048c-.29.816-1.687 1.559-2.32 1.659-.594.093-1.348.132-2.175-.137-.494-.16-1.129-.372-1.943-.727-3.42-1.478-5.655-4.912-5.827-5.14-.171-.229-1.397-1.858-1.397-3.545 0-1.687.886-2.517 1.199-2.862.313-.344.684-.43.912-.43.229 0 .458.002.658.012.211.01.494-.08.772.588.29.687.982 2.372 1.068 2.545.086.172.143.373.028.6-.115.229-.172.372-.343.573-.172.2-.36.446-.514.6-.172.172-.352.358-.151.702.2.344.887 1.462 1.906 2.368 1.31 1.166 2.416 1.526 2.762 1.698.343.172.543.143.744-.086.2-.229.858-1.002 1.086-1.346.229-.344.458-.286.772-.172.315.114 1.997.94 2.34 1.112.343.172.572.257.658.4.086.144.086.83-.204 1.646z" />
      </svg>
    </motion.a>
  )
}
