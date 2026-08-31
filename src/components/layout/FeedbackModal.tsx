'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  CheckCircle,
  Loader2,
  Bug,
  CircleHelp,
  Turtle,
  Lightbulb,
  Banknote,
  MessageCircle,
} from 'lucide-react'
import { useGold } from '@/hooks/useGold'

export const FEEDBACK_CATEGORIES = [
  { value: 'bug', label: 'Something broke', icon: Bug },
  { value: 'confusing', label: 'Confusing to use', icon: CircleHelp },
  { value: 'slow', label: 'Slow to load', icon: Turtle },
  { value: 'missing_feature', label: 'Missing something I needed', icon: Lightbulb },
  { value: 'pricing', label: 'Pricing/quote felt off', icon: Banknote },
  { value: 'other', label: 'Something else', icon: MessageCircle },
] as const

type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]['value']

interface FeedbackModalProps {
  open: boolean
  onClose: () => void
}

type SubmitState = 'idle' | 'loading' | 'success' | 'error'

export default function FeedbackModal({ open, onClose }: FeedbackModalProps) {
  const { colors: gold } = useGold()
  const [category, setCategory] = useState<FeedbackCategory | null>(null)
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [state, setState] = useState<SubmitState>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const resetForm = () => {
    setCategory(null)
    setMessage('')
    setName('')
    setEmail('')
    setState('idle')
    setErrorMessage('')
  }

  const handleClose = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    resetForm()
    onClose()
  }

  useEffect(() => {
    if (!open) return

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose()
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    }
  }, [])

  if (!open) return null

  const trimmedMessage = message.trim()
  const canSubmit = category !== null && trimmedMessage.length >= 3 && state !== 'loading'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return

    setState('loading')
    setErrorMessage('')

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          message: trimmedMessage,
          name,
          email,
          pageUrl: window.location.pathname,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setState('success')
        closeTimeoutRef.current = setTimeout(() => {
          handleClose()
        }, 2000)
      } else {
        setState('error')
        setErrorMessage(data.error || 'Something went wrong. Please try again.')
      }
    } catch {
      setState('error')
      setErrorMessage('Network error. Please try again.')
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        key="feedback-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        onClick={handleClose}
      >
        <motion.div
          key="feedback-panel"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md rounded-2xl bg-background border shadow-2xl p-6"
          style={{ borderColor: gold.border }}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close feedback form"
            className="absolute right-4 top-4 rounded-full p-1.5 text-foreground/50 hover:text-foreground hover:bg-foreground/5 transition-colors"
          >
            <X size={16} />
          </button>

          <h2 id="feedback-modal-title" className="text-lg font-light text-foreground mb-1">
            Share your feedback
          </h2>
          <p className="text-sm text-foreground/50 mb-5">
            Help us improve Events District. This takes less than a minute.
          </p>

          {state === 'success' ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle size={32} style={{ color: gold.light }} />
              <p className="text-sm text-foreground/80">
                Thank you! Your feedback has been received.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-foreground/40 mb-2">
                  What&apos;s this about?
                </p>
                <div className="flex flex-wrap gap-2">
                  {FEEDBACK_CATEGORIES.map((cat) => {
                    const selected = category === cat.value
                    const Icon = cat.icon
                    return (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setCategory(cat.value)}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-all ${
                          selected
                            ? 'text-black'
                            : 'text-foreground/70 hover:text-foreground border-foreground/15'
                        }`}
                        style={
                          selected
                            ? { background: gold.metallic, borderColor: 'transparent' }
                            : undefined
                        }
                      >
                        <Icon size={14} aria-hidden="true" />
                        <span>{cat.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="feedback-message"
                  className="text-xs uppercase tracking-widest text-foreground/40 mb-2 block"
                >
                  Tell us more
                </label>
                <textarea
                  id="feedback-message"
                  required
                  minLength={3}
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What happened? What would you like to see?"
                  className="w-full rounded-lg border border-foreground/15 bg-transparent p-3 text-sm text-foreground placeholder:text-foreground/35 focus:outline-none focus:border-foreground/40 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="feedback-name"
                    className="text-xs uppercase tracking-widest text-foreground/40 mb-2 block"
                  >
                    Name
                  </label>
                  <input
                    id="feedback-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-foreground/35 focus:outline-none focus:border-foreground/40"
                  />
                </div>
                <div>
                  <label
                    htmlFor="feedback-email"
                    className="text-xs uppercase tracking-widest text-foreground/40 mb-2 block"
                  >
                    Email
                  </label>
                  <input
                    id="feedback-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-foreground/15 bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-foreground/35 focus:outline-none focus:border-foreground/40"
                  />
                </div>
              </div>
              <p className="text-[10px] text-foreground/35">
                Name and email are optional. We only use them if we need to follow up.
              </p>

              {state === 'error' && (
                <p className="text-sm text-red-500" role="alert">
                  {errorMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-[11px] uppercase tracking-widest font-bold text-black transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: gold.metallic }}
              >
                {state === 'loading' ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Feedback'
                )}
              </button>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
