'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { AdminSidebarNav } from './AdminSidebarNav'
import type { NotificationType } from '@/types/notifications'

interface MobileNavDrawerProps {
  open: boolean
  onClose: () => void
  pathname: string
  onLogout: () => void
  unreadByType?: Partial<Record<NotificationType, number>>
}

export function MobileNavDrawer({
  open,
  onClose,
  pathname,
  onLogout,
  unreadByType,
}: MobileNavDrawerProps) {
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  useEffect(() => {
    onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'tween', duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="absolute left-0 top-0 h-full w-72 max-w-[85vw] transform-gpu overflow-hidden bg-background shadow-2xl will-change-transform"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-foreground/10 transition-colors"
              aria-label="Close menu"
            >
              <X size={18} className="text-foreground/60" />
            </button>
            <AdminSidebarNav
              pathname={pathname}
              onNavigate={onClose}
              onLogout={onLogout}
              unreadByType={unreadByType}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
