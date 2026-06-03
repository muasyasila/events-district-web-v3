'use client'

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { 
  MapPin, Mail, Phone, Clock, Send, Check, 
  MessageCircle, ArrowRight, Sparkles, Calendar, Users, Heart
} from 'lucide-react'
import Link from 'next/link'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

// SVG Icons for social media (works without lucide-react exports)
const InstagramIcon = ({ size = 14, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
)

const TwitterIcon = ({ size = 14, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path>
  </svg>
)

const FacebookIcon = ({ size = 14, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
)

const LinkedinIcon = ({ size = 14, className = "" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
    <rect x="2" y="9" width="4" height="12"></rect>
    <circle cx="4" cy="4" r="2"></circle>
  </svg>
)

function GoldRule({ className = '' }: { className?: string }) {
  return <div className={`h-px flex-shrink-0 ${className}`} style={{ background: gold.metallic }} />
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <GoldRule className="w-8" />
      <span className="text-[9px] uppercase tracking-[0.35em]" style={{ color: gold.light }}>
        {children}
      </span>
    </div>
  )
}

// Contact form component
function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  })
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 1000))
    setSubmitted(true)
    setSubmitting(false)
    setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
    setTimeout(() => setSubmitted(false), 5000)
  }

  const update = (k: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFormData(prev => ({ ...prev, [k]: e.target.value }))

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Your Name *
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={update('name')}
            className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            placeholder="Curtis Sila"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Email Address *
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
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={update('phone')}
            className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            placeholder="+254 768 842 000"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
            Subject
          </label>
          <div className="relative">
            <select
              value={formData.subject}
              onChange={update('subject')}
              className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors appearance-none cursor-pointer pr-6"
            >
              <option value="" className="bg-background text-foreground/60">-- Select a subject --</option>
              <option value="wedding" className="bg-background text-foreground">Wedding Inquiry</option>
              <option value="birthday" className="bg-background text-foreground">Birthday Celebration</option>
              <option value="corporate" className="bg-background text-foreground">Corporate Event</option>
              <option value="general" className="bg-background text-foreground">General Inquiry</option>
            </select>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg className="w-3 h-3 text-foreground/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-[10px] uppercase tracking-[0.3em] text-foreground/40 mb-2">
          Message *
        </label>
        <textarea
          rows={5}
          required
          value={formData.message}
          onChange={update('message')}
          className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors resize-none"
          placeholder="Tell us about your event vision..."
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 disabled:opacity-50"
        style={{ background: gold.metallic, boxShadow: `0 4px 20px ${gold.shadow}` }}
      >
        {submitting ? (
          <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8 }} className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full" />
        ) : submitted ? (
          <><Check size={12} /> Message Sent!</>
        ) : (
          <><Send size={12} /> Send Message</>
        )}
      </button>

      {submitted && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-xs text-green-500"
        >
          Thank you! We'll respond within 24 hours.
        </motion.p>
      )}
    </form>
  )
}

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section - Compact */}
      <section className="relative w-full overflow-hidden pt-20 pb-10 md:pt-24 md:pb-12">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[30rem] h-[30rem] rounded-full opacity-40"
            style={{ background: `radial-gradient(circle, ${gold.glow} 0%, transparent 70%)` }} />
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-center"
          >
            <div className="flex justify-center mb-4">
              <GoldRule className="w-12" />
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-light text-foreground mb-2">
              Let's{' '}
              <span className="italic bg-clip-text text-transparent" style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}>
                create
              </span>
            </h1>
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
              <div className="w-10 h-10 rounded-full flex items-center justify-center mb-4" style={{ background: gold.metallic }}>
                <Mail size={16} className="text-black" />
              </div>
              <h3 className="text-base font-light text-foreground mb-2">Reach Us Directly</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-0.5">Email</p>
                  <a href="mailto:hello@eventsdistrict.com" className="text-sm text-foreground/70 hover:text-foreground transition-colors">
                    hello@eventsdistrict.com
                  </a>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-0.5">Phone / WhatsApp</p>
                  <a href="tel:+254768842000" className="text-sm text-foreground/70 hover:text-foreground transition-colors">
                    +254 768 842 000
                  </a>
                  <br />
                  <a href="tel:+254722967379" className="text-sm text-foreground/70 hover:text-foreground transition-colors">
                    +254 722 967 379
                  </a>
                  <br />
                  <a href="tel:+254707057070" className="text-sm text-foreground/70 hover:text-foreground transition-colors">
                    +254 707 057 070
                  </a>
                </div>
              </div>
            </motion.div>

            {/* Social Links - Enhanced Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="rounded-2xl border p-6"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center mb-4" style={{ background: gold.metallic }}>
                <Heart size={16} className="text-black" />
              </div>
              <h3 className="text-base font-light text-foreground mb-2">Connect With Us</h3>
              <p className="text-xs text-foreground/50 mb-4">Follow us for daily inspiration, event showcases, and exclusive offers.</p>
              <div className="flex gap-4">
                {[
                  { icon: InstagramIcon, href: 'https://instagram.com', label: 'Instagram' },
                  { icon: TwitterIcon, href: 'https://twitter.com', label: 'Twitter' },
                  { icon: FacebookIcon, href: 'https://facebook.com', label: 'Facebook' },
                  { icon: LinkedinIcon, href: 'https://linkedin.com', label: 'LinkedIn' },
                ].map((social, i) => {
                  const Icon = social.icon
                  return (
                    <a
                      key={i}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group w-10 h-10 rounded-full border flex items-center justify-center transition-all hover:scale-110 hover:border-amber-500/40"
                      style={{ borderColor: gold.border }}
                      aria-label={social.label}
                    >
                      <Icon size={16} className="text-foreground/50 group-hover:text-foreground transition-colors" />
                    </a>
                  )
                })}
              </div>
            </motion.div>
          </div>

          {/* Right: Contact Form */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-1"
          >
            <div className="rounded-2xl border p-6 md:p-8" style={{ borderColor: gold.border, background: gold.glow }}>
              <div className="mb-6">
                <SectionLabel>Send us a message</SectionLabel>
                <h2 className="text-2xl md:text-3xl font-light text-foreground mt-2">
                  Tell us about your{' '}
                  <span className="italic" style={{ color: gold.light }}>vision.</span>
                </h2>
                <p className="text-sm text-foreground/50 mt-2">
                  Fill out the form and we'll respond within 24 hours.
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