'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquare } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useGold } from '@/hooks/useGold'
import FeedbackModal from './FeedbackModal'

export default function FeedbackBubble() {
  const pathname = usePathname()
  const { colors: gold } = useGold()
  const [open, setOpen] = useState(false)

  // Hide on admin routes
  if (pathname?.startsWith('/admin')) return null

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Share feedback"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 left-6 z-50 flex h-14 w-14 items-center justify-center rounded-full text-black shadow-lg"
        style={{ background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }}
      >
        <MessageSquare size={24} />
      </motion.button>

      <FeedbackModal open={open} onClose={() => setOpen(false)} />
    </>
  )
}
