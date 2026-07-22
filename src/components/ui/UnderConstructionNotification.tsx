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
    setDismissCount(prev => prev + 1)
    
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
          {/* ─── BACKDROP OVERLAY - SOLID DARK ─── */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-50"
            style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
            onClick={handleDismiss}
          />
          
          {/* ─── MODAL - SOLID BACKGROUND ─── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 30 }}
            transition={{ 
              duration: 0.4, 
              ease: [0.19, 1, 0.22, 1],
              delay: 0.1
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div 
              className="pointer-events-auto relative w-full max-w-md rounded-2xl border p-6 shadow-2xl"
              style={{ 
                borderColor: gold.border,
                backgroundColor: '#1a1a1a', // Solid dark background
                boxShadow: `0 24px 80px rgba(0,0,0,0.8), 0 0 40px ${gold.glow}`
              }}
            >
              {/* ─── SOLID BACKGROUND COVER ─── */}
              <div 
                className="absolute inset-0 rounded-2xl -z-10" 
                style={{ 
                  backgroundColor: '#1a1a1a',
                  border: `1px solid ${gold.border}`
                }} 
              />
              
              {/* ─── CLOSE BUTTON ─── */}
              <button
                onClick={handleDismiss}
                className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-white/10 transition-colors z-10"
              >
                <X size={18} className="text-white/40 hover:text-white transition-colors" />
              </button>

              {/* ─── ICON ─── */}
              <div className="flex justify-center mb-4">
                <div 
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{ 
                    background: `${gold.glow}`,
                    border: `2px solid ${gold.border}`
                  }}
                >
                  <Construction size={32} className="text-amber-400" />
                </div>
              </div>

              {/* ─── CONTENT ─── */}
              <div className="text-center">
                <h3 className="text-xl font-medium text-white mb-2">
                  Packages Under Construction
                </h3>
                
                <div className="flex items-center justify-center gap-2 mb-3">
                  <div className="w-12 h-px" style={{ background: gold.metallic }} />
                  <span className="text-[9px] uppercase tracking-[0.3em]" style={{ color: gold.light }}>
                    Coming Soon
                  </span>
                  <div className="w-12 h-px" style={{ background: gold.metallic }} />
                </div>
                
                <p className="text-sm text-white/60 leading-relaxed mb-6">
                  We're finalizing our wedding packages to give you the best options. 
                  In the meantime, our team is ready to create a personalised quote just for you.
                </p>

                {/* ─── REMINDER BADGE ─── */}
                <div className="flex items-center justify-center gap-1.5 mb-4">
                  <Clock size={12} className="text-white/30" />
                  <span className="text-[8px] text-white/30 uppercase tracking-wider">
                    {dismissCount > 0 ? 'Reminder: We\'ll show this again in 60 seconds' : 'We\'ll remind you in 60 seconds if you dismiss'}
                  </span>
                </div>

                {/* ─── ACTION BUTTONS ─── */}
                <div className="space-y-3">
                  <Link
                    href="https://www.eventsdistrict.co.ke/contact"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider text-black transition-all hover:scale-[1.02]"
                    style={{ 
                      background: gold.metallic,
                      boxShadow: `0 4px 20px ${gold.shadow}`
                    }}
                    onClick={handleDismiss}
                  >
                    <Calendar size={16} />
                    Book a Free Consultation
                    <ArrowRight size={16} />
                  </Link>
                  
                  <button
                    onClick={handleDismiss}
                    className="w-full py-2.5 rounded-full text-xs font-medium text-white/40 hover:text-white/70 transition-colors border"
                    style={{ borderColor: 'rgba(212,175,55,0.2)' }}
                  >
                    Continue to Page
                  </button>
                </div>

                {/* ─── FOOTER NOTE ─── */}
                <div className="mt-4 pt-3 border-t flex items-center justify-center gap-2" style={{ borderColor: 'rgba(212,175,55,0.15)' }}>
                  <AlertTriangle size={10} className="text-amber-500/60" />
                  <p className="text-[9px] text-white/30">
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