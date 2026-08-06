'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Construction, Calendar, ArrowRight, AlertTriangle, Clock } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

export function UnderConstructionNotification() {
  const [isVisible, setIsVisible] = useState(false)
  const [dismissCount, setDismissCount] = useState(0)
  const pathname = usePathname()
  const reminderTimerRef = useRef<NodeJS.Timeout | null>(null)
  const isFirstRender = useRef(true)

  // ─── SHOW NOTIFICATION ──────────────────────────────────────────────
  const showNotification = () => {
    setIsVisible(true)
  }

  const hideNotification = () => {
    setIsVisible(false)
  }

  // ─── HANDLE DISMISS ──────────────────────────────────────────────
  const handleDismiss = () => {
    hideNotification()
    setDismissCount((prev) => prev + 1)

    // Clear any existing reminder timer
    if (reminderTimerRef.current) {
      clearTimeout(reminderTimerRef.current)
      reminderTimerRef.current = null
    }

    // Set a reminder to show again after 60 seconds
    reminderTimerRef.current = setTimeout(() => {
      showNotification()
      setDismissCount(0)
    }, 60000)
  }

  // ─── SHOW ON EVERY ROUTE CHANGE ──────────────────────────────────
  useEffect(() => {
    if (reminderTimerRef.current) {
      clearTimeout(reminderTimerRef.current)
      reminderTimerRef.current = null
    }

    const timer = setTimeout(() => {
      showNotification()
    }, 300)

    return () => {
      clearTimeout(timer)
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current)
        reminderTimerRef.current = null
      }
    }
  }, [pathname])

  // ─── SHOW ON FIRST MOUNT ──────────────────────────────────────────
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      const timer = setTimeout(() => {
        showNotification()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [])

  // ─── SHOW ON POPSTATE (back/forward) ──────────────────────────────
  useEffect(() => {
    const handlePopState = () => {
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current)
        reminderTimerRef.current = null
      }

      setTimeout(() => {
        showNotification()
      }, 300)
    }

    window.addEventListener('popstate', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current)
        reminderTimerRef.current = null
      }
    }
  }, [])

  // ─── CLEANUP ON UNMOUNT ────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (reminderTimerRef.current) {
        clearTimeout(reminderTimerRef.current)
        reminderTimerRef.current = null
      }
    }
  }, [])

  return (
    <AnimatePresence mode="wait">
      {isVisible && (
        <>
          {/* ─── BACKDROP OVERLAY ─── */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={handleDismiss}
          />

          {/* ─── MODAL ─── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{
              duration: 0.35,
              ease: [0.19, 1, 0.22, 1],
              delay: 0.1,
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="pointer-events-auto relative w-full max-w-sm max-h-[85vh] overflow-y-auto rounded-2xl border bg-background p-5 sm:p-6 shadow-2xl"
              style={{ borderColor: gold.border }}
            >
              {/* ─── CLOSE BUTTON ─── */}
              <button
                onClick={handleDismiss}
                aria-label="Dismiss"
                className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-foreground/5 transition-colors z-10"
              >
                <X
                  size={16}
                  className="text-foreground/40 hover:text-foreground transition-colors"
                />
              </button>

              {/* ─── ICON ─── */}
              <div className="flex justify-center mb-3 sm:mb-4">
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center"
                  style={{
                    background: gold.glow,
                    border: `1px solid ${gold.border}`,
                  }}
                >
                  <Construction size={24} className="text-amber-500" />
                </div>
              </div>

              {/* ─── CONTENT ─── */}
              <div className="text-center">
                <h3 className="text-base sm:text-lg font-medium text-foreground mb-2">
                  Packages Under Construction
                </h3>

                <div className="flex items-center justify-center gap-2 mb-3">
                  <div className="w-10 h-px" style={{ background: gold.metallic }} />
                  <span
                    className="text-[9px] uppercase tracking-[0.3em]"
                    style={{ color: gold.light }}
                  >
                    Coming Soon
                  </span>
                  <div className="w-10 h-px" style={{ background: gold.metallic }} />
                </div>

                <p className="text-xs sm:text-sm text-foreground/60 leading-relaxed mb-4 sm:mb-5">
                  We&apos;re finalizing our wedding packages to give you the best options. In the
                  meantime, our team is ready to create a personalised quote just for you.
                </p>

                {/* ─── REMINDER BADGE ─── */}
                <div className="flex items-center justify-center gap-1.5 mb-3 sm:mb-4">
                  <Clock size={11} className="text-foreground/30" />
                  <span className="text-[8px] text-foreground/30 uppercase tracking-wider">
                    {dismissCount > 0
                      ? "Reminder: we'll show this again in 60 seconds"
                      : "We'll remind you in 60 seconds if you dismiss"}
                  </span>
                </div>

                {/* ─── ACTION BUTTONS ─── */}
                <div className="space-y-2.5">
                  <Link
                    href="https://www.eventsdistrict.co.ke/contact"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider text-black transition-all hover:scale-[1.02]"
                    style={{
                      background: gold.metallic,
                      boxShadow: `0 4px 20px ${gold.shadow}`,
                    }}
                    onClick={handleDismiss}
                  >
                    <Calendar size={14} />
                    Book a Free Consultation
                    <ArrowRight size={14} />
                  </Link>

                  <button
                    onClick={handleDismiss}
                    className="w-full py-2 sm:py-2.5 rounded-full text-[11px] sm:text-xs font-medium text-foreground/50 hover:text-foreground/80 transition-colors border"
                    style={{ borderColor: gold.border }}
                  >
                    Continue to Page
                  </button>
                </div>

                {/* ─── FOOTER NOTE ─── */}
                <div
                  className="mt-3 sm:mt-4 pt-3 border-t flex items-center justify-center gap-2"
                  style={{ borderColor: gold.border }}
                >
                  <AlertTriangle size={10} className="text-amber-500/60" />
                  <p className="text-[9px] text-foreground/30">
                    You can still browse packages and see live pricing
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
