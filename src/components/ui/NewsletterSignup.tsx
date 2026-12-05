'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, CheckCircle, X, Mail } from 'lucide-react'

const gold = {
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
}

interface NewsletterSignupProps {
  variant?: 'inline' | 'popup' | 'footer'
  source?: string
  className?: string
}

export function NewsletterSignup({
  variant = 'inline',
  source = 'website',
  className = '',
}: NewsletterSignupProps) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email) {
      setStatus('error')
      setMessage('Please enter your email')
      return
    }

    // Basic email validation
    if (!email.includes('@') || !email.includes('.')) {
      setStatus('error')
      setMessage('Please enter a valid email address')
      return
    }

    setStatus('loading')

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), source }),
      })

      const data = await response.json()

      if (data.success) {
        setStatus('success')
        setMessage(data.message || 'Subscribed successfully!')
        setEmail('')
        setName('')
        // Auto-hide success message after 5 seconds
        setTimeout(() => {
          setStatus('idle')
          setMessage('')
        }, 5000)
      } else {
        setStatus('error')
        setMessage(data.error || 'Something went wrong. Please try again.')
      }
    } catch (error) {
      setStatus('error')
      setMessage('Failed to subscribe. Please try again.')
    }
  }

  // ─── POPUP VARIANT ──────────────────────────────────────────────────────────
  if (variant === 'popup') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="max-w-md w-full bg-background rounded-2xl border p-8 relative"
          style={{ borderColor: 'rgba(212,175,55,0.3)' }}
        >
          <button
            onClick={() => setStatus('idle')}
            className="absolute top-4 right-4 p-1 rounded-full hover:bg-foreground/10 transition-colors"
          >
            <X size={18} className="text-foreground/40" />
          </button>

          <div className="text-center">
            <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mx-auto mb-4">
              <Mail size={24} className="text-amber-500" />
            </div>
            <h3 className="text-xl font-light mb-2">Join Our Newsletter</h3>
            <p className="text-foreground/60 text-sm mb-6">
              Get monthly inspiration, planning tips, and exclusive offers.
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                placeholder="Your name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
              />
              <input
                type="email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                required
              />
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-50"
                style={{ background: gold.metallic }}
              >
                {status === 'loading' ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
            {message && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`text-xs mt-3 ${status === 'success' ? 'text-green-500' : 'text-red-500'}`}
              >
                {message}
              </motion.p>
            )}
          </div>
        </motion.div>
      </div>
    )
  }

  // ─── INLINE / FOOTER VARIANT ──────────────────────────────────────────────
  return (
    <div className={`${className}`}>
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
          required
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="px-6 py-2 rounded-full text-xs font-bold uppercase tracking-wider text-black whitespace-nowrap disabled:opacity-50 transition-opacity"
          style={{ background: gold.metallic }}
        >
          {status === 'loading' ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
              className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
            />
          ) : (
            'Subscribe'
          )}
        </button>
      </form>
      <AnimatePresence>
        {message && (
          <motion.p
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`text-xs mt-2 ${status === 'success' ? 'text-green-500' : 'text-red-500'}`}
          >
            <span className="inline-flex items-center gap-1">
              {status === 'success' ? (
                <CheckCircle size={13} aria-hidden="true" />
              ) : (
                <X size={13} aria-hidden="true" />
              )}
              {message}
            </span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}
