'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  MapPin,
  Mail,
  Phone,
  Clock,
  Send,
  Check,
  MessageCircle,
  ArrowRight,
  Calendar,
  Users,
  Heart,
  AlertTriangle,
} from 'lucide-react'
import Link from 'next/link'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// SVG Icons for social media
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

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <span className="text-[9px] uppercase tracking-[0.35em]" style={{ color: gold.light }}>
        {children}
      </span>
    </div>
  )
}

// ─── Contact Form Component ───────────────────────────────────────────────
function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // ─── Validate required fields ──────────────────────────────────────────
    if (!formData.name.trim()) {
      setErrorMessage('Please enter your name')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }
    if (!formData.email.trim()) {
      setErrorMessage('Please enter your email address')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }
    if (!formData.phone.trim()) {
      setErrorMessage('Please enter your phone number')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }
    if (!formData.subject) {
      setErrorMessage('Please select a subject')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }
    if (!formData.message.trim()) {
      setErrorMessage('Please enter your message')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }

    setSubmitting(true)
    setErrorMessage('')

    try {
      const subjectLabels: Record<string, string> = {
        wedding: 'Wedding Inquiry',
        birthday: 'Birthday Celebration',
        corporate: 'Corporate Event',
        graduation: 'Graduation Party',
        baby_shower: 'Baby Shower',
        general: 'General Inquiry',
      }

      const response = await fetch('/api/consultation/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          tier: 'general',
          tierLabel: subjectLabels[formData.subject] || 'General Inquiry',
          message: formData.message.trim(),
          source: 'contact_page',
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setSubmitted(true)
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
        setTimeout(() => setSubmitted(false), 5000)
      } else {
        setErrorMessage(data.error || 'Failed to send message. Please try again.')
        setTimeout(() => setErrorMessage(''), 3000)
      }
    } catch (error) {
      setErrorMessage('Network error. Please try again.')
      setTimeout(() => setErrorMessage(''), 3000)
    }

    setSubmitting(false)
  }

  const update =
    (k: keyof typeof formData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setFormData((prev) => ({ ...prev, [k]: e.target.value }))

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Error Message */}
      {errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-500 text-sm text-center"
        >
          <AlertTriangle size={14} className="inline mr-1" aria-hidden="true" />
          {errorMessage}
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Your Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={update('name')}
            className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            placeholder="Your full name"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            required
            value={formData.email}
            onChange={update('email')}
            className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            placeholder="hello@example.com"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Phone Number <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            required
            value={formData.phone}
            onChange={update('phone')}
            className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            placeholder="+254 768 842 000"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Subject / Event Type <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <select
              required
              value={formData.subject}
              onChange={update('subject')}
              className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors appearance-none cursor-pointer pr-6"
            >
              <option value="" className="bg-background text-foreground/60">
                -- Select a subject --
              </option>
              <option value="wedding" className="bg-background text-foreground">
                Wedding Inquiry
              </option>
              <option value="birthday" className="bg-background text-foreground">
                Birthday Celebration
              </option>
              <option value="corporate" className="bg-background text-foreground">
                Corporate Event
              </option>
              <option value="graduation" className="bg-background text-foreground">
                Graduation Party
              </option>
              <option value="baby_shower" className="bg-background text-foreground">
                Baby Shower
              </option>
              <option value="general" className="bg-background text-foreground">
                General Inquiry
              </option>
            </select>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg
                className="w-3 h-3 text-foreground/40"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
          Message <span className="text-red-500">*</span>
        </label>
        <textarea
          rows={5}
          required
          value={formData.message}
          onChange={update('message')}
          className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors resize-none"
          placeholder="Tell us about your event vision, ideas, and requirements..."
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-[1.02] disabled:opacity-50"
        style={{ background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }}
      >
        {submitting ? (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
            className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full"
          />
        ) : submitted ? (
          <>
            <Check size={12} /> Message Sent!
          </>
        ) : (
          <>
            <Send size={12} /> Send Message
          </>
        )}
      </button>

      {submitted && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-xs text-green-500"
        >
          <Check size={14} className="inline mr-1" aria-hidden="true" />
          Thank you! We&apos;ll respond within 24 hours.
        </motion.p>
      )}
    </form>
  )
}

// ─── Social Icons Component ───────────────────────────────────────────────
function SocialIcons() {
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
      href: 'https://www.tiktok.com/@muasya_sila',
      hoverColor: '#1DA1F2',
    },
    {
      name: 'Facebook',
      icon: FacebookIcon,
      href: 'https://www.facebook.com/share/1D1qkbB4fo/',
      hoverColor: '#4267B2',
    },
    {
      name: 'Pinterest',
      icon: PinterestIcon,
      href: 'https://www.pinterest.com/events_district/',
      hoverColor: '#E60023',
    },
  ]

  return (
    <div className="flex gap-4">
      {SOCIALS.map((social) => {
        const Icon = social.icon
        return (
          <a
            key={social.name}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group w-10 h-10 rounded-full border flex items-center justify-center transition-all hover:scale-110"
            style={{ borderColor: gold.border }}
            aria-label={social.name}
          >
            <Icon
              size={16}
              className="text-foreground/50 group-hover:text-foreground transition-colors"
            />
          </a>
        )
      })}
    </div>
  )
}

// ─── Main Contact Page ────────────────────────────────────────────────────
export default function ContactPage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden pt-20 pb-10 md:pt-24 md:pb-12">
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute top-0 right-0 w-[30rem] h-[30rem] rounded-full opacity-40"
            style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }}
          />
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center"
          >
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-light text-foreground mb-2">
              Let&apos;s{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
              >
                create
              </span>
            </h1>
            <p className="text-sm text-foreground/50 max-w-lg mx-auto">
              Ready to bring your vision to life? Reach out and let&apos;s start planning your
              unforgettable event.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contact Grid */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-8 md:py-12">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Left: Contact Info Cards */}
          <div className="space-y-6">
            {/* Contact Details */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="rounded-2xl border p-6"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center mb-4"
                style={{ background: gold.metallic }}
              >
                <Mail size={16} className="text-black" />
              </div>
              <h3 className="text-base font-light text-foreground mb-2">Reach Us Directly</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-0.5">
                    Email
                  </p>
                  <a
                    href="mailto:hello@eventsdistrict.co.ke"
                    className="text-sm text-foreground/70 hover:text-foreground transition-colors"
                  >
                    hello@eventsdistrict.co.ke
                  </a>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-0.5">
                    Phone / WhatsApp
                  </p>
                  <a
                    href="tel:+254768842000"
                    className="text-sm text-foreground/70 hover:text-foreground transition-colors"
                  >
                    +254 768 842 000
                  </a>
                  <br />
                  <a
                    href="tel:+254722967379"
                    className="text-sm text-foreground/70 hover:text-foreground transition-colors"
                  >
                    +254 722 967 379
                  </a>
                  <br />
                  <a
                    href="tel:+254707057070"
                    className="text-sm text-foreground/70 hover:text-foreground transition-colors"
                  >
                    +254 707 057 070
                  </a>
                </div>
              </div>
            </motion.div>

            {/* Social Links */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="rounded-2xl border p-6"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center mb-4"
                style={{ background: gold.metallic }}
              >
                <Heart size={16} className="text-black" />
              </div>
              <h3 className="text-base font-light text-foreground mb-2">Connect With Us</h3>
              <p className="text-xs text-foreground/50 mb-4">
                Follow us for daily inspiration, event showcases, and exclusive offers.
              </p>
              <SocialIcons />
            </motion.div>

            {/* Studio Location */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.35 }}
              className="rounded-2xl border p-6"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center mb-4"
                style={{ background: gold.metallic }}
              >
                <MapPin size={16} className="text-black" />
              </div>
              <h3 className="text-base font-light text-foreground mb-2">Our Studio</h3>
              <p className="text-sm text-foreground/70">Nairobi, Kenya</p>
              <p className="text-xs text-foreground/40 mt-2">
                Available for consultations by appointment
              </p>
            </motion.div>

            {/* Quick Action */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="rounded-2xl border p-6"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center mb-4"
                style={{ background: gold.metallic }}
              >
                <Calendar size={16} className="text-black" />
              </div>
              <h3 className="text-base font-light text-foreground mb-2">Book a Consultation</h3>
              <p className="text-xs text-foreground/50 mb-4">
                Schedule a private session with our lead designers. 30 minutes, no obligation.
              </p>
              <Link
                href="/quote"
                className="block w-full py-2.5 text-center text-[10px] uppercase tracking-widest font-bold rounded-full text-black transition-all hover:scale-[1.02]"
                style={{ background: gold.metallic }}
              >
                Get a Quote →
              </Link>
            </motion.div>
          </div>

          {/* Right: Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-1"
          >
            <div
              className="rounded-2xl border p-6 md:p-8"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="mb-6">
                <SectionLabel>Send us a message</SectionLabel>
                <h2 className="text-2xl md:text-3xl font-light text-foreground mt-2">
                  Tell us about your{' '}
                  <span className="italic" style={{ color: gold.light }}>
                    vision.
                  </span>
                </h2>
                <p className="text-sm text-foreground/50 mt-2">
                  Fill out the form and we&apos;ll respond within 24 hours.
                </p>
              </div>
              <ContactForm />
            </div>
          </motion.div>
        </div>
      </div>
    </main>
  )
}
