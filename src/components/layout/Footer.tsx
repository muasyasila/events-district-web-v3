'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Mail, Phone, MapPin, Send, Heart, ArrowRight, CheckCircle, User, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import BrandLogo from './BrandLogo'

// Gold colors now use CSS variables - NO hardcoded values
const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// SVG Icons for social media (works without lucide-react exports)
const InstagramIcon = ({ size = 14, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
)

const TikTokIcon = ({ size = 14, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* TikTok logo - simplified elegant design */}
    <path d="M16 2a4 4 0 0 0 4 4v3a7 7 0 0 1-4-2.5V15a7 7 0 1 1-7-7h1v4a3 3 0 1 0 3 3V2h3z" />
    <path d="M16 2a4 4 0 0 0 4 4" />
  </svg>
)

const FacebookIcon = ({ size = 14, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
)

const PinterestIcon = ({ size = 14, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path
      d="M8.5 21c.9-2.2 1.5-4.2 1.9-6.1-.8-1.3-1-2.8-.5-4.2.7-2.1 2.4-3.2 4.3-3.2 1.7 0 3 1.2 3 2.8 0 1.9-1.1 3.8-1.7 5.9-.5 1.8.9 3.2 2.6 3.2 3.1 0 5.2-3 5.2-6.9 0-4.5-3.2-7.6-7.8-7.6-5.3 0-8.4 4-8.4 8.1 0 1.6.6 3.4 1.4 4.3.2.2.2.4.1.7l-.5 1.8c-.2.6-.6.8-1.1.5-2.1-.9-3.4-3.8-3.4-6.9C3.6 8.1 7.6 3 15.3 3 21.4 3 26 7.4 26 13.2 26 19.2 22.2 24 17 24c-1.8 0-3.5-.9-4.1-2l-1.1 4.2c-.4 1.5-1.4 3.4-2.1 4.5"
      transform="translate(-3 -3) scale(.86)"
    />
  </svg>
)

const YouTubeIcon = ({ size = 14, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2" y="6" width="20" height="12" rx="4" ry="4"></rect>
    <polygon points="10 9.5 15 12 10 14.5 10 9.5"></polygon>
  </svg>
)

const SERVICE_LINKS = [
  { name: 'Wedding Décor', href: '/quote' },
  { name: 'Birthday Celebrations', href: '/quote/birthday' },
  { name: 'Graduation Parties', href: '/quote/graduation' },
  { name: 'Picnic Dates', href: '/quote/picnic' },
  { name: 'Traditional Ceremony', href: '/quote/traditional-ceremony' },
  { name: 'Corporate Galas', href: '/contact' },
  { name: 'Baby Showers', href: '/contact' },
  { name: 'Product Launches', href: '/contact' },
  { name: 'Award Ceremonies', href: '/contact' },
  { name: 'Community Festivals', href: '/contact' },
  { name: 'Private Dining', href: '/contact' },
  { name: 'All Services →', href: '/services' },
]

const QUICK_LINKS = [
  { name: 'Portfolio', href: '/portfolio' },
  { name: 'Wedding Quote', href: '/quote' },
  { name: 'The Journal', href: '/blog' },
  { name: 'About Us', href: '/about' },
  { name: 'Contact', href: '/contact' },
  { name: 'Privacy Policy', href: '/privacy' },
  { name: 'Terms of Service', href: '/terms' },
]

const SOCIALS = [
  {
    name: 'Instagram',
    icon: InstagramIcon,
    href: 'https://www.instagram.com/events_districtt?igsh=bHhmcDBxMjFybzcz',
    hoverColor: '#E1306C',
  },
  {
    name: 'TikTok',
    icon: TikTokIcon,
    href: 'https://www.tiktok.com/@events_district',
    hoverColor: '#1DA1F2',
  },
  {
    name: 'Facebook',
    icon: FacebookIcon,
    href: 'https://www.facebook.com/events_district',
    hoverColor: '#4267B2',
  },
  {
    name: 'Pinterest',
    icon: PinterestIcon,
    href: 'https://www.pinterest.com/events_district/',
    hoverColor: '#E60023',
  },
  {
    name: 'YouTube',
    icon: YouTubeIcon,
    href: 'https://www.youtube.com/@eventsdistrict',
    hoverColor: '#FF0000',
  },
  {
    name: 'Email',
    icon: Mail,
    href: 'mailto:hello@eventsdistrict.co.ke',
    hoverColor: gold.light,
  },
]

function GoldRule({ className = '' }: { className?: string }) {
  return <div className={`h-px flex-shrink-0 ${className}`} style={{ background: gold.metallic }} />
}

export default function LuxuryFooter() {
  const pathname = usePathname()
  const [name, setName] = useState('') // ← NEW: Name state
  const [email, setEmail] = useState('')
  const [subState, setSubState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  // Hide footer on admin routes
  const isAdminRoute = pathname?.startsWith('/admin')
  if (isAdminRoute) return null

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate name
    if (!name.trim()) {
      setSubState('error')
      setErrorMessage('Please enter your name')
      setTimeout(() => setSubState('idle'), 3000)
      return
    }

    // Validate email
    if (!email) {
      setSubState('error')
      setErrorMessage('Please enter your email address')
      setTimeout(() => setSubState('idle'), 3000)
      return
    }

    setSubState('loading')
    setErrorMessage('')

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim(), // ← Sending name!
          source: 'footer',
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSubState('success')
        setEmail('')
        setName('') // ← Reset name
        setTimeout(() => setSubState('idle'), 5000)
      } else {
        setSubState('error')
        setErrorMessage(data.message || 'Something went wrong. Please try again.')
        setTimeout(() => setSubState('idle'), 3000)
      }
    } catch (error) {
      setSubState('error')
      setErrorMessage('Network error. Please try again.')
      setTimeout(() => setSubState('idle'), 3000)
    }
  }

  const year = new Date().getFullYear()

  return (
    <footer
      className="relative bg-background overflow-hidden border-t"
      style={{ borderColor: gold.border }}
    >
      <GoldRule />

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute bottom-0 left-0 w-80 h-80 rounded-full"
          style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }}
        />
        <div
          className="absolute top-0 right-0 w-72 h-72 rounded-full"
          style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-14 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12 mb-12 md:mb-16">
          <div className="space-y-5">
            <Link href="/" className="group inline-flex">
              <BrandLogo />
            </Link>

            <p className="text-sm text-foreground/50 font-light leading-relaxed">
              Creating extraordinary moments through exceptional design. We transform your vision
              into unforgettable experiences, across Kenya and beyond.
            </p>

            <div className="flex gap-2.5 pt-1">
              {SOCIALS.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  className="group/social w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 hover:scale-105"
                  style={{ borderColor: gold.border }}
                >
                  <s.icon
                    size={14}
                    className="text-foreground/45 transition-colors group-hover/social:text-foreground"
                  />
                </a>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t" style={{ borderColor: gold.border }}>
              {[
                {
                  icon: <Mail size={12} />,
                  text: 'hello@eventsdistrict.co.ke',
                  href: 'mailto:hello@eventsdistrict.co.ke',
                },
                { icon: <Phone size={12} />, text: '+254 768 842 000', href: 'tel:+254768842000' },
                { icon: <Phone size={12} />, text: '+254 722 967 379', href: 'tel:+254722967379' },
                { icon: <Phone size={12} />, text: '+254 707 057 070', href: 'tel:+254707057070' },
                { icon: <MapPin size={12} />, text: 'Nairobi, Kenya', href: undefined },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span style={{ color: gold.light }}>{item.icon}</span>
                  {item.href ? (
                    <a
                      href={item.href}
                      className="text-xs text-foreground/50 hover:text-foreground transition-colors"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span className="text-xs text-foreground/50">{item.text}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <h5
              className="text-[9px] uppercase tracking-[0.35em] mb-5"
              style={{ color: gold.light }}
            >
              Services
            </h5>
            <ul className="space-y-2.5">
              {SERVICE_LINKS.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="group flex items-center gap-2 text-sm text-foreground/55 hover:text-foreground transition-colors"
                  >
                    <span>{link.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h5
              className="text-[9px] uppercase tracking-[0.35em] mb-5"
              style={{ color: gold.light }}
            >
              Quick Links
            </h5>
            <ul className="space-y-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-foreground/55 hover:text-foreground transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <div>
              <h5
                className="text-[9px] uppercase tracking-[0.35em] mb-2"
                style={{ color: gold.light }}
              >
                Newsletter
              </h5>
              <p className="text-sm text-foreground/50 font-light mb-4 leading-relaxed">
                Monthly inspiration, planning tips, and exclusive offers. No spam.
              </p>

              <AnimatePresence mode="wait">
                {subState === 'success' ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 text-sm"
                    style={{ color: gold.light }}
                  >
                    <CheckCircle size={16} />
                    <span>Welcome to the inner circle!</span>
                  </motion.div>
                ) : subState === 'error' ? (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 text-sm text-red-500"
                  >
                    <X size={14} aria-hidden="true" />
                    <span>{errorMessage}</span>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleSubscribe}
                    className="flex flex-col gap-2"
                  >
                    {/* ─── NAME INPUT (NEW) ─── */}
                    <div className="flex items-center gap-2 border-b border-foreground/20 focus-within:border-foreground transition-colors">
                      <User size={14} className="text-foreground/30 flex-shrink-0" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="flex-1 bg-transparent py-2 text-sm text-foreground placeholder:text-foreground/35 focus:outline-none min-w-0"
                      />
                    </div>

                    {/* ─── EMAIL INPUT ─── */}
                    <div className="flex items-center gap-2 border-b border-foreground/20 focus-within:border-foreground transition-colors">
                      <Mail size={14} className="text-foreground/30 flex-shrink-0" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="flex-1 bg-transparent py-2 text-sm text-foreground placeholder:text-foreground/35 focus:outline-none min-w-0"
                      />
                    </div>

                    {/* ─── SUBMIT BUTTON ─── */}
                    <button
                      type="submit"
                      disabled={subState === 'loading'}
                      className="w-full py-2.5 rounded-lg text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-[1.02] disabled:opacity-50 flex items-center justify-center gap-2"
                      style={{ background: gold.metallic }}
                    >
                      {subState === 'loading' ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                          className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
                        />
                      ) : (
                        <>
                          <Send size={12} style={{ color: '#1a1400' }} />
                          Subscribe
                        </>
                      )}
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>
              <p className="text-[9px] text-foreground/28 mt-2">Unsubscribe anytime.</p>
            </div>

            <div
              className="rounded-xl p-4 border"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <p className="text-xs text-foreground/50 mb-3 leading-snug">
                Ready to start planning? Get a quote for your wedding.
              </p>
              <Link
                href="/quote"
                className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold"
                style={{ color: gold.light }}
              >
                Get Wedding Quote <ArrowRight size={10} />
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-7 border-t" style={{ borderColor: gold.border }}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-xs text-foreground/35 order-2 md:order-1">
              © {year} Events District. All rights reserved.
            </p>

            <div className="flex flex-wrap justify-center gap-5 text-xs text-foreground/35 order-1 md:order-2">
              {['About Us', 'Portfolio', 'Privacy Policy', 'Terms of Service'].map((item) => {
                const href =
                  item === 'Privacy Policy'
                    ? '/privacy'
                    : item === 'Terms of Service'
                      ? '/terms'
                      : item === 'About Us'
                        ? '/about'
                        : item === 'Portfolio'
                          ? '/portfolio'
                          : `/${item.toLowerCase().replace(/ /g, '-')}`
                return (
                  <Link key={item} href={href} className="hover:text-foreground transition-colors">
                    {item}
                  </Link>
                )
              })}
            </div>

            <p className="text-[10px] text-foreground/28 order-3">
              Made by{' '}
              <a
                href="https://curtissila.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground/40 hover:text-foreground transition-colors cursor-pointer"
              >
                Muasya Sila
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
