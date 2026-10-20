'use client'

import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  X,
  Send,
  MessageCircle,
  Phone,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { toast, Toaster } from 'sonner'
import { BuildYourOwn } from '@/components/quote/BuildYourOwn'
import { BuildableItem, ServiceCategory, CategoryRow, ItemRow } from '@/types/quote'
import { supabase } from '@/lib/supabase'
import { validateAndFormatEmail } from '@/lib/emailValidation'
import { Coffee, type LucideIcon } from 'lucide-react'

// ─── Gold palette - NOW USES CSS VARIABLES ────────────────────────────────────
const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

const PICNIC_BUILD_YOUR_OWN_ENABLED = false

const iconMap: Record<string, LucideIcon> = {
  '🧺': Coffee,
  '🛋️': Coffee,
  '🪑': Coffee,
  '🍽️': Coffee,
  '🌸': Coffee,
  '🎵': Coffee,
}

export function PicnicQuoteClient() {
  const [pax, setPax] = useState(10)
  const [showCustomQuoteForm, setShowCustomQuoteForm] = useState(false)
  const [customQuoteSending, setCustomQuoteSending] = useState(false)
  const [customQuoteData, setCustomQuoteData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })

  // Data states
  const [items, setItems] = useState<BuildableItem[]>([])
  const [categories, setCategories] = useState<ServiceCategory[]>([])
  const [loading, setLoading] = useState(PICNIC_BUILD_YOUR_OWN_ENABLED)
  const [serviceId, setServiceId] = useState<number | null>(null)

  const heroRef = useRef<HTMLDivElement>(null)
  const [showSticky, setShowSticky] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      if (!heroRef.current) return
      setShowSticky(heroRef.current.getBoundingClientRect().bottom < 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Fetch picnic service data
  useEffect(() => {
    if (!PICNIC_BUILD_YOUR_OWN_ENABLED) return

    async function fetchPicnicData() {
      try {
        // Get Picnic service (slug = 'picnic')
        const { data: serviceData, error: serviceError } = await supabase
          .from('services')
          .select('id')
          .eq('slug', 'picnic')
          .single()

        if (serviceError) throw serviceError

        setServiceId(serviceData.id)

        const [
          { data: categoriesData, error: categoriesError },
          { data: itemsData, error: itemsError },
        ] = await Promise.all([
          supabase
            .from('categories')
            .select('*')
            .eq('service_id', serviceData.id)
            .eq('is_active', true)
            .order('display_order', { ascending: true }),
          supabase.from('items').select('*').eq('service_id', serviceData.id).eq('is_active', true),
        ])

        if (categoriesError) throw categoriesError
        if (itemsError) throw itemsError

        const mappedCategories: ServiceCategory[] = (categoriesData as CategoryRow[]).map(
          (cat, index) => ({
            id: cat.name.toLowerCase().replace(/\s+/g, '_'),
            name: cat.name,
            icon: iconMap[cat.icon ?? ''] || Coffee,
            displayOrder: cat.display_order ?? index,
          })
        )

        setCategories(mappedCategories)

        // Map category names to items
        const categoryMap: Record<number, string> = {}
        ;(categoriesData as CategoryRow[]).forEach((cat) => {
          const categoryKey = cat.name.toLowerCase().replace(/\s+/g, '_')
          categoryMap[cat.id] = categoryKey
        })

        const mappedItems: BuildableItem[] = (itemsData as ItemRow[]).map((item) => ({
          id: item.id,
          name: item.name,
          category: categoryMap[item.category_id] || 'uncategorized',
          sourceTier: item.source_tier as 'essential' | 'signature' | 'luxury' | 'standalone',
          basePrice: item.base_price,
          unitType: item.unit_type as 'each' | 'per_guest' | 'set',
          image: item.image_url,
          popular: item.popular,
          quantityRule: item.quantity_rule,
          maxCapacity: item.max_capacity,
          default_auto_calculate: item.default_auto_calculate !== false,
        }))

        setItems(mappedItems)
        setLoading(false)
      } catch (error) {
        console.error('Error fetching picnic data:', error)
        toast.error('Failed to load picnic items')
        setLoading(false)
      }
    }

    fetchPicnicData()
  }, [])

  const handleCustomQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (
      !customQuoteData.name.trim() ||
      !customQuoteData.email.trim() ||
      !customQuoteData.phone.trim()
    ) {
      toast.error('Please fill in your name, email, and phone number')
      return
    }

    const emailValidation = validateAndFormatEmail(customQuoteData.email)
    if (!emailValidation.valid || !emailValidation.formattedEmail) {
      toast.error(emailValidation.error || 'Please enter a valid email address')
      return
    }

    setCustomQuoteSending(true)
    try {
      const response = await fetch('/api/save-custom-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customQuoteData.name.trim(),
          customer_email: emailValidation.formattedEmail,
          customer_phone: customQuoteData.phone.trim(),
          event_type: 'picnic',
          guest_count: null,
          message: customQuoteData.message.trim(),
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to save request')
      }

      toast.success(`Custom quote request sent! We'll respond within 24 hours.`)
      setShowCustomQuoteForm(false)
      setCustomQuoteData({ name: '', email: '', phone: '', message: '' })
    } catch (error) {
      console.error('Error saving custom quote:', error)
      toast.error('Failed to send request. Please try again.')
    } finally {
      setCustomQuoteSending(false)
    }
  }

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Toaster position="top-center" richColors />
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      {/* HERO */}
      <div ref={heroRef} className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-16 md:pt-24 pb-12">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:gap-10 items-center">
          <motion.div
            className="min-w-0"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-3 mb-5">
              <span
                className="text-[9px] uppercase tracking-[0.35em]"
                style={{ color: gold.light }}
              >
                Custom Picnic Quote
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-light leading-[1.05] text-foreground mb-5">
              Your picnic.{' '}
              <span
                className="italic bg-clip-text text-transparent"
                style={{ backgroundImage: gold.metallic, WebkitBackgroundClip: 'text' }}
              >
                Styled perfectly.
              </span>
            </h1>
            <p className="text-base text-foreground/55 leading-relaxed mb-7 max-w-md">
              Luxury picnic setups with cushions, low tables, grazing platters, and fresh florals.
              Perfect for proposals or anniversaries.
            </p>
          </motion.div>

          <button
            type="button"
            onClick={() => setShowCustomQuoteForm(true)}
            className="min-w-0 w-full rounded-2xl p-7 border text-center transition-transform hover:scale-[1.02]"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <p className="text-[9px] uppercase tracking-[0.3em] mb-4" style={{ color: gold.light }}>
              Request a Custom Quote
            </p>
            <Calendar size={28} className="mx-auto mb-3" style={{ color: gold.light }} />
            <p className="text-sm text-foreground/60">
              Tell us about your occasion and our team will plan a picnic setup around it.
            </p>
          </button>
        </div>
      </div>

      {/* BUILD YOUR OWN MODE */}
      {PICNIC_BUILD_YOUR_OWN_ENABLED && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-16">
          <BuildYourOwn
            guestCount={pax}
            onGuestCountChange={setPax}
            serviceItems={items}
            serviceCategories={categories}
            serviceName="Picnic"
            serviceId={serviceId || undefined}
          />
        </div>
      )}

      {/* CUSTOM QUOTE SECTION */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-16">
        <div className="flex justify-center">
          <button
            onClick={() => setShowCustomQuoteForm(true)}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 border rounded-2xl text-foreground transition-all duration-300 hover:scale-105"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <Calendar size={18} className="text-black" />
            </div>
            <div className="text-left">
              <p className="text-xs uppercase tracking-wider text-foreground/50">
                Need something unique?
              </p>
              <p className="text-base font-semibold group-hover:text-amber-400 transition-colors">
                Request a Custom Quote
              </p>
            </div>
            <ArrowRight
              size={16}
              className="text-foreground/40 group-hover:translate-x-1 transition-transform"
            />
          </button>
        </div>
      </div>

      {/* CUSTOM QUOTE MODAL */}
      <AnimatePresence>
        {showCustomQuoteForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowCustomQuoteForm(false)}
          >
            <motion.div
              initial={{ y: 20, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 20, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl overflow-hidden bg-background border"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full" style={{ background: gold.metallic }} />
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p
                      className="text-[9px] uppercase tracking-[0.3em] mb-1"
                      style={{ color: gold.light }}
                    >
                      Custom Quote
                    </p>
                    <h3 className="text-lg font-light text-foreground">Tell us your vision</h3>
                  </div>
                  <button
                    onClick={() => {
                      setShowCustomQuoteForm(false)
                      setCustomQuoteData({ name: '', email: '', phone: '', message: '' })
                    }}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X size={16} className="text-foreground/50" />
                  </button>
                </div>
                <form onSubmit={handleCustomQuoteSubmit} className="space-y-4">
                  <input
                    type="text"
                    placeholder="Your name"
                    required
                    value={customQuoteData.name}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, name: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                  />
                  <input
                    type="email"
                    placeholder="Your email"
                    required
                    value={customQuoteData.email}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, email: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    required
                    value={customQuoteData.phone}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, phone: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                  />
                  <textarea
                    placeholder="Tell us about your occasion, including the date and guest count..."
                    rows={3}
                    value={customQuoteData.message}
                    onChange={(e) => setCustomQuoteData((d) => ({ ...d, message: e.target.value }))}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors resize-none"
                  />
                  <button
                    type="submit"
                    disabled={customQuoteSending}
                    className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-50"
                    style={{ background: gold.metallic }}
                  >
                    {customQuoteSending ? 'Sending...' : 'Send Request'}
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STICKY BAR */}
      <AnimatePresence>
        {showSticky && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 border-t backdrop-blur-xl"
            style={{ borderColor: gold.border, background: 'rgba(10,10,10,0.92)' }}
          >
            <div className="h-px w-full" style={{ background: gold.metallic }} />
            <div className="max-w-6xl mx-auto px-4 py-3.5 flex justify-between items-center">
              <span className="text-xs text-white/40">Custom picnic setup</span>
              <button
                onClick={() => setShowCustomQuoteForm(true)}
                className="px-5 py-2 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                style={{ background: gold.metallic }}
              >
                Request a Quote
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {showSticky && <div className="h-20" />}
    </div>
  )
}
