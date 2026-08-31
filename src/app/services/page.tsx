'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useInView } from 'framer-motion'
import {
  Heart,
  PartyPopper,
  Briefcase,
  Building,
  Utensils,
  Calendar,
  Users,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Crown,
  Star,
  Gift,
  Coffee,
  Cake,
  Music,
  Globe,
  Church,
  Wine,
  Camera,
  X,
  Send,
  MessageCircle,
  Calculator,
  ChevronRight,
  Search,
  Download,
  FileText,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { toast, Toaster } from 'sonner'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

function GoldRule({ className = '' }: { className?: string }) {
  return <div className={`h-px flex-shrink-0 ${className}`} style={{ background: gold.metallic }} />
}

// One entry in a CATEGORY_DATA category's `services` array.
interface ServiceEntry {
  name: string
  shortDesc: string
  fullDesc: string
  image: string
  trending?: boolean
  hasQuote: boolean
  quoteHref?: string
  quoteCta?: string
  related?: string[]
}

// Category Data
const CATEGORY_DATA = {
  'Romance & Weddings': {
    icon: Heart,
    gradient: 'from-rose-500/20 to-amber-500/10',
    services: [
      {
        name: 'Wedding Decor',
        shortDesc: 'Ceremony arches, aisle styling, reception centrepieces',
        fullDesc:
          'From intimate ceremonies to grand receptions, we create immersive wedding environments.',
        image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=700&h=500&fit=crop',
        trending: true,
        hasQuote: true,
        quoteHref: '/quote/wedding',
        quoteCta: 'Get Wedding Quote',
        related: ['Rehearsal Dinners', 'Bridal Showers'],
      },
      {
        name: 'Engagement Parties',
        shortDesc: 'Romantic setups, proposal backdrops',
        fullDesc: 'Create the perfect moment with our bespoke engagement setups.',
        image: 'https://images.unsplash.com/photo-1515934751635-c81c6bc9a2d8?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Picnic Dates', 'Wedding Decor'],
      },
      {
        name: 'Bridal Showers',
        shortDesc: 'Feminine, elegant decor with custom backdrops',
        fullDesc: 'Celebrate the bride-to-be with our elegant shower designs.',
        image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Baby Showers', 'Cakes & Confectionery'],
      },
      {
        name: 'Rehearsal Dinners',
        shortDesc: 'Sophisticated table settings, ambient lighting',
        fullDesc:
          'Set the tone for your wedding weekend with sophisticated rehearsal dinner styling.',
        image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Wedding Decor', 'Catering Presentation'],
      },
      {
        name: 'Anniversary Celebrations',
        shortDesc: 'Milestone anniversaries, vow renewals',
        fullDesc: 'Celebrate lasting love with nostalgic décor that honours your journey.',
        image: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Wedding Decor', 'Picnic Dates'],
      },
      {
        name: 'Traditional Ceremonies',
        shortDesc: 'Cultural celebrations, recommitment ceremonies',
        fullDesc: 'Reaffirm your love with intimate ceremonies designed for recommitment.',
        image: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Wedding Decor', 'Anniversary Celebrations'],
      },
    ],
  },
  'Social & Celebrations': {
    icon: PartyPopper,
    gradient: 'from-purple-500/20 to-pink-500/10',
    services: [
      {
        name: 'Birthday Decor',
        shortDesc: 'Milestone birthdays, themed parties',
        fullDesc:
          'From first birthdays to centenarian celebrations, we design age-appropriate themes.',
        image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=700&h=500&fit=crop',
        trending: true,
        hasQuote: true,
        quoteHref: '/quote/birthday',
        quoteCta: 'Get Birthday Quote',
        related: ['Surprise Parties', 'Cakes & Confectionery'],
      },
      {
        name: 'Graduation Parties',
        shortDesc: 'Achievement backdrops, celebration setups',
        fullDesc: 'Celebrate academic achievements with style. Custom backdrops and themed décor.',
        image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=700&h=500&fit=crop',
        hasQuote: true,
        quoteHref: '/quote/graduation',
        quoteCta: 'Get Graduation Quote',
        related: ['Birthday Decor', 'Catering Presentation'],
      },
      {
        name: 'Baby Showers',
        shortDesc: 'Gender reveals, whimsical themes',
        fullDesc: 'Welcome new life with our whimsical baby shower designs.',
        image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Bridal Showers', 'Cakes & Confectionery'],
      },
      {
        name: 'Picnic Dates',
        shortDesc: 'Luxury picnic setups, florals, grazing platters',
        fullDesc: 'Romantic outdoor experiences complete with luxury cushions and fresh florals.',
        image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=700&h=500&fit=crop',
        hasQuote: true,
        quoteHref: '/quote/picnic',
        quoteCta: 'Get Picnic Quote',
        related: ['Engagement Parties', 'Anniversary Celebrations'],
      },
      {
        name: 'Surprise Parties',
        shortDesc: 'Reveal setups, dramatic entrances',
        fullDesc: 'The art of the surprise. We coordinate reveal moments and dramatic entrances.',
        image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Birthday Decor', 'Corporate Events'],
      },
      {
        name: 'Memorial Services',
        shortDesc: 'Celebrations of life, tribute events',
        fullDesc:
          'Honour loved ones with dignity and grace. Thoughtful touches that reflect their legacy.',
        image: 'https://images.unsplash.com/photo-1495147466023-ac5c588e2e94?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Wedding Decor', 'Anniversary Celebrations'],
      },
    ],
  },
  'Corporate & Professional': {
    icon: Briefcase,
    gradient: 'from-blue-500/20 to-cyan-500/10',
    services: [
      {
        name: 'Corporate Events',
        shortDesc: 'Branded environments, stage design',
        fullDesc: 'Professional events that reflect your brand identity.',
        image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Conferences', 'Product Launches'],
      },
      {
        name: 'Product Launches',
        shortDesc: 'Immersive brand activations',
        fullDesc: 'Make your product unforgettable with immersive activations.',
        image: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=700&h=500&fit=crop',
        trending: true,
        hasQuote: false,
        related: ['Trade Shows', 'Corporate Events'],
      },
      {
        name: 'Gala Dinners',
        shortDesc: 'Luxurious table settings, red carpet',
        fullDesc: 'Black-tie affairs executed with precision and dramatic lighting.',
        image: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Award Ceremonies', 'Charity Galas'],
      },
      {
        name: 'Award Ceremonies',
        shortDesc: 'Stage grandeur, trophy displays',
        fullDesc: 'Celebrate excellence with grandeur. Trophy displays and VIP lounges.',
        image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Gala Dinners', 'Conferences'],
      },
      {
        name: 'Conferences',
        shortDesc: 'Speaker stages, registration branding',
        fullDesc: 'Professional conferences that inspire and engage.',
        image: 'https://images.unsplash.com/photo-1544531586-fde5298cdd40?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Corporate Events', 'Trade Shows'],
      },
      {
        name: 'Trade Shows',
        shortDesc: 'Booth design, branded activations',
        fullDesc: 'Stand out on the exhibition floor with custom booth designs.',
        image: 'https://images.unsplash.com/photo-1551818255-e6e10975bc17?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Product Launches', 'Conferences'],
      },
    ],
  },
  'Institutional & Scale': {
    icon: Building,
    gradient: 'from-emerald-500/20 to-teal-500/10',
    services: [
      {
        name: 'Graduation Ceremonies',
        shortDesc: 'Full school/university décor',
        fullDesc: 'Large-scale commencement ceremonies for entire institutions.',
        image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['University Events', 'Community Festivals'],
      },
      {
        name: 'University Events',
        shortDesc: "Freshers' balls, alumni galas",
        fullDesc: 'Campus celebrations that become traditions.',
        image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Graduation Ceremonies', 'Gala Dinners'],
      },
      {
        name: 'Charity Galas',
        shortDesc: 'Elegant décor, mission-driven',
        fullDesc: 'Fundraising events that inspire generosity.',
        image: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Gala Dinners', 'Community Festivals'],
      },
      {
        name: 'Community Festivals',
        shortDesc: 'Large-scale installations, multiple stages',
        fullDesc: 'Bring communities together with large-scale installations.',
        image: 'https://images.unsplash.com/photo-1533174072545-7a4ce6eadca9?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Graduation Ceremonies', 'Charity Galas'],
      },
      {
        name: 'Political Events',
        shortDesc: 'Rallies, inaugurations',
        fullDesc: 'Professional staging for political and diplomatic occasions.',
        image: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Corporate Events', 'Conferences'],
      },
      {
        name: 'Religious Ceremonies',
        shortDesc: 'Weddings, baptisms',
        fullDesc: 'Respectful and beautiful décor for religious ceremonies.',
        image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Wedding Decor', 'Community Festivals'],
      },
    ],
  },
  'Culinary & Dining': {
    icon: Utensils,
    gradient: 'from-orange-500/20 to-yellow-500/10',
    services: [
      {
        name: 'Catering Presentation',
        shortDesc: 'Food stations, buffet styling',
        fullDesc: 'Elevate your culinary offerings with artful presentation.',
        image: 'https://images.unsplash.com/photo-1555244162-803794f237d3?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Dining Experiences', 'Bar & Lounge'],
      },
      {
        name: 'Bar & Lounge',
        shortDesc: 'Champagne walls, signature cocktail stations',
        fullDesc: 'Sophisticated drinking experiences that look stunning on camera.',
        image: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=700&h=500&fit=crop',
        trending: true,
        hasQuote: false,
        related: ['Catering Presentation', 'Dining Experiences'],
      },
      {
        name: 'Cakes & Confectionery',
        shortDesc: 'Custom cake displays, dessert tables',
        fullDesc: 'Showcase sweet creations with custom displays.',
        image: 'https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Baby Showers', 'Bridal Showers'],
      },
      {
        name: 'Dining Experiences',
        shortDesc: 'Tablescaping, thematic dining rooms',
        fullDesc: 'Immersive dining environments that turn meals into memories.',
        image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Catering Presentation', 'Gala Dinners'],
      },
      {
        name: 'Food Festivals',
        shortDesc: 'Outdoor culinary events, tasting stations',
        fullDesc: 'Large-scale culinary celebrations with multiple vendor styling.',
        image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Community Festivals', 'Catering Presentation'],
      },
      {
        name: 'Private Chef Experiences',
        shortDesc: 'Intimate dining, chef table styling',
        fullDesc: 'Exclusive dining experiences in private settings.',
        image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700&h=500&fit=crop',
        hasQuote: false,
        related: ['Dining Experiences', 'Catering Presentation'],
      },
    ],
  },
}

// Flatten all services for universal search
const ALL_SERVICES = Object.entries(CATEGORY_DATA).flatMap(([category, data]) =>
  data.services.map((service) => ({
    ...service,
    category,
  }))
)

// Service Modal Component
function ServiceModal({
  service,
  category,
  onClose,
}: {
  service: ServiceEntry
  category: string
  onClose: () => void
}) {
  const [formMode, setFormMode] = useState<'idle' | 'consult' | 'chat'>('idle')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    message: '',
    question: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [onClose])

  const submitInquiry = async (payload: { tier: 'custom_quote' | 'question'; message: string }) => {
    setSubmitting(true)
    try {
      const response = await fetch('/api/consultation/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          tier: payload.tier,
          // Quick questions deliberately carry no tierLabel — the visitor
          // hasn't selected this service, they just have this modal open.
          // Tagging it with the service name made it look like a selection.
          tierLabel: payload.tier === 'custom_quote' ? service.name : undefined,
          message: payload.message,
          source: 'services_page',
        }),
      })
      const result = await response.json()
      if (result.success) {
        toast.success(
          payload.tier === 'question'
            ? `Question sent about ${service.name}! We'll get back to you soon.`
            : `Request sent for ${service.name}! We'll confirm within 24 hours.`
        )
        onClose()
      } else {
        toast.error(result.error || 'Something went wrong. Please try again.')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleConsultSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    submitInquiry({ tier: 'custom_quote', message: formData.message })
  }

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    submitInquiry({ tier: 'question', message: formData.question })
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="relative w-full max-w-4xl max-h-[85vh] overflow-y-auto bg-background rounded-2xl border"
        style={{ borderColor: gold.border }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="sticky top-4 right-4 z-10 float-right w-8 h-8 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors backdrop-blur-sm"
        >
          <X size={16} className="text-white" />
        </button>

        <div className="clear-both" />

        <div className="p-6 md:p-8 pt-0">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="relative rounded-xl overflow-hidden aspect-[4/3]">
              <Image
                src={service.image}
                alt={service.name}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
              {service.trending && (
                <div
                  className="absolute top-4 right-4 text-[8px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider"
                  style={{ background: gold.metallic, color: 'black' }}
                >
                  Trending
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full"
                  style={{ background: gold.glow, color: gold.light }}
                >
                  {category}
                </span>
                {service.hasQuote && (
                  <span
                    className="text-[8px] px-2 py-0.5 rounded-full"
                    style={{ background: gold.metallic, color: 'black' }}
                  >
                    Instant Quote
                  </span>
                )}
              </div>
              <h2 className="text-2xl md:text-3xl font-light text-foreground mb-3">
                {service.name}
              </h2>
              <p className="text-foreground/60 text-sm leading-relaxed mb-6">
                {service.fullDesc || service.shortDesc}
              </p>

              <div className="space-y-3">
                {service.hasQuote && service.quoteHref ? (
                  <Link
                    href={service.quoteHref}
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                    style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                  >
                    <Calculator size={12} />
                    {service.quoteCta || 'Get Instant Quote'}
                  </Link>
                ) : (
                  <>
                    <button
                      onClick={() => setFormMode('consult')}
                      className="flex items-center justify-center gap-2 w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                      style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                    >
                      <Calendar size={12} />
                      Request Custom Quote
                    </button>
                    <button
                      onClick={() => setFormMode('chat')}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                      style={{ borderColor: gold.border }}
                    >
                      <MessageCircle size={12} />
                      Quick Question
                    </button>
                  </>
                )}
              </div>

              {service.related && service.related.length > 0 && (
                <div className="mt-6 pt-4 border-t" style={{ borderColor: gold.border }}>
                  <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-2">
                    You may also like
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {service.related.map((r: string) => (
                      <span
                        key={r}
                        className="text-[9px] px-2 py-1 rounded-full border"
                        style={{ borderColor: gold.border }}
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <AnimatePresence mode="wait">
            {formMode === 'consult' && (
              <motion.form
                key="consult"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleConsultSubmit}
                className="mt-6 pt-6 border-t space-y-4"
                style={{ borderColor: gold.border }}
              >
                <p className="text-sm font-light text-foreground">
                  Request a custom quote for {service.name}
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Your name"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData((d) => ({ ...d, name: e.target.value }))}
                    className="bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData((d) => ({ ...d, email: e.target.value }))}
                    className="bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>
                <input
                  type="tel"
                  placeholder="Phone"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData((d) => ({ ...d, phone: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                />
                <input
                  type="date"
                  min={minDate}
                  value={formData.date}
                  onChange={(e) => setFormData((d) => ({ ...d, date: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                />
                <textarea
                  rows={2}
                  placeholder="Tell us about your event..."
                  value={formData.message}
                  onChange={(e) => setFormData((d) => ({ ...d, message: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors resize-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-60"
                  style={{ background: gold.metallic }}
                >
                  {submitting ? 'Sending…' : 'Submit Request'}
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode('idle')}
                  className="w-full text-[10px] text-foreground/40"
                >
                  Cancel
                </button>
              </motion.form>
            )}

            {formMode === 'chat' && (
              <motion.form
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleChatSubmit}
                className="mt-6 pt-6 border-t space-y-4"
                style={{ borderColor: gold.border }}
              >
                <p className="text-sm font-light text-foreground">
                  Quick question about {service.name}
                </p>
                <input
                  type="text"
                  placeholder="Your name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((d) => ({ ...d, name: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                />
                <input
                  type="email"
                  placeholder="Your email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData((d) => ({ ...d, email: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData((d) => ({ ...d, phone: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors"
                />
                <textarea
                  rows={3}
                  placeholder="What would you like to know?"
                  required
                  value={formData.question}
                  onChange={(e) => setFormData((d) => ({ ...d, question: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm focus:outline-none focus:border-foreground transition-colors resize-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-60"
                  style={{ background: gold.metallic }}
                >
                  <Send size={11} /> {submitting ? 'Sending…' : 'Send Question'}
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode('idle')}
                  className="w-full text-[10px] text-foreground/40"
                >
                  Cancel
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Service Card Component
function ServiceCard({
  service,
  category,
  onClick,
}: {
  service: ServiceEntry
  category: string
  onClick: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.4 }}
      className="group cursor-pointer"
      onClick={onClick}
    >
      <div
        className="relative rounded-xl overflow-hidden border transition-all duration-300 hover:border-amber-500/40 hover:-translate-y-1"
        style={{ borderColor: gold.border, background: gold.glow }}
      >
        <div className="relative h-44 overflow-hidden">
          <Image
            src={service.image}
            alt={service.name}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

          <div className="absolute top-3 left-3 flex gap-1.5">
            {service.trending && (
              <span
                className="text-[7px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                style={{ background: gold.metallic, color: 'black' }}
              >
                Trending
              </span>
            )}
            {service.hasQuote && (
              <span
                className="text-[7px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                style={{ background: 'rgba(0,0,0,0.7)', color: 'white' }}
              >
                Instant Quote
              </span>
            )}
          </div>
        </div>

        <div className="p-4">
          <h3 className="text-base font-medium text-foreground mb-1">{service.name}</h3>
          <p className="text-[11px] text-foreground/50 leading-relaxed line-clamp-2">
            {service.shortDesc}
          </p>

          <div
            className="flex items-center justify-between mt-3 pt-2 border-t"
            style={{ borderColor: gold.border }}
          >
            <span className="text-[9px] uppercase tracking-wider text-foreground/40">
              {category}
            </span>
            <span
              className="text-[9px] uppercase tracking-wider flex items-center gap-1 group-hover:gap-2 transition-all"
              style={{ color: gold.light }}
            >
              View <ArrowRight size={9} />
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default function ServicesPage() {
  const [activeCategory, setActiveCategory] = useState('Romance & Weddings')
  const [selectedService, setSelectedService] = useState<ServiceEntry | null>(null)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [inquirySubmitted, setInquirySubmitted] = useState(false)
  const [noResultsForm, setNoResultsForm] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  })
  const [noResultsSubmitting, setNoResultsSubmitting] = useState(false)

  const handleServiceClick = (service: ServiceEntry, category: string) => {
    setSelectedService(service)
    setSelectedCategory(category)
  }

  // Universal search - search across ALL services
  const searchResults =
    searchTerm.trim() === ''
      ? null
      : ALL_SERVICES.filter(
          (service) =>
            service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            service.shortDesc.toLowerCase().includes(searchTerm.toLowerCase()) ||
            service.category.toLowerCase().includes(searchTerm.toLowerCase())
        )

  // Determine what to show
  const showSearchResults = searchTerm.trim() !== '' && searchResults && searchResults.length > 0
  const showNoResults = searchTerm.trim() !== '' && searchResults && searchResults.length === 0
  const showCategoryContent = searchTerm.trim() === ''

  const currentCategory = CATEGORY_DATA[activeCategory as keyof typeof CATEGORY_DATA]

  const handleNoResultInquiry = async (e: React.FormEvent) => {
    e.preventDefault()
    setNoResultsSubmitting(true)
    try {
      const response = await fetch('/api/consultation/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: noResultsForm.name,
          email: noResultsForm.email,
          phone: noResultsForm.phone,
          tier: 'custom_quote',
          tierLabel: `Custom search: "${searchTerm}"`,
          message: noResultsForm.message,
          source: 'services_no_results',
        }),
      })
      const result = await response.json()
      if (result.success) {
        setInquirySubmitted(true)
        setTimeout(() => setInquirySubmitted(false), 3000)
        setSearchTerm('')
        setNoResultsForm({ name: '', email: '', phone: '', message: '' })
      } else {
        toast.error(result.error || 'Something went wrong. Please try again.')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setNoResultsSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Search Bar - Prominent Placement */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-8 pb-6">
        <div className="relative max-w-2xl mx-auto">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/30"
          />
          <input
            type="text"
            placeholder="Search any service... (e.g., wedding, birthday, corporate)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-transparent border rounded-xl text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground/50 transition-colors"
            style={{ borderColor: gold.border }}
          />
        </div>
      </div>

      {/* Search Results or Category Content */}
      {showSearchResults && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6">
          <div className="mb-6">
            <p className="text-sm text-foreground/60">
              Found <span style={{ color: gold.light }}>{searchResults.length}</span>{' '}
              {searchResults.length === 1 ? 'service' : 'services'} matching &quot;{searchTerm}
              &quot;
            </p>
            <div className="w-12 h-px mt-2" style={{ background: gold.metallic }} />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {searchResults.map((service, idx) => (
              <ServiceCard
                key={`${service.category}-${service.name}`}
                service={service}
                category={service.category}
                onClick={() => handleServiceClick(service, service.category)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Enhanced No Results Section - Lead Capture */}
      {showNoResults && (
        <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-12">
          <div className="max-w-2xl mx-auto text-center">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5"
              style={{ background: gold.glow, border: `1px solid ${gold.border}` }}
            >
              <Search size={28} className="text-foreground/40" />
            </div>
            <h2 className="text-xl md:text-2xl font-light text-foreground mb-2">
              We didn&apos;t find &quot;{searchTerm}&quot;
            </h2>
            <p className="text-foreground/50 text-sm mb-6 max-w-md mx-auto">
              But don&apos;t worry. We design ALL types of events, even if they&apos;re not listed.
              here.
            </p>

            <div
              className="rounded-2xl border p-6 md:p-8 text-left"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-px" style={{ background: gold.metallic }} />
                <span
                  className="text-[9px] uppercase tracking-[0.35em]"
                  style={{ color: gold.light }}
                >
                  Tell us about your event
                </span>
              </div>
              <p className="text-sm text-foreground/60 mb-5">
                Share what you&apos;re looking for, and we&apos;ll get back to you with a custom
                solution within 24 hours.
              </p>
              <form onSubmit={handleNoResultInquiry} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Your name"
                    required
                    value={noResultsForm.name}
                    onChange={(e) => setNoResultsForm((f) => ({ ...f, name: e.target.value }))}
                    className="bg-transparent border-b border-foreground/20 py-2.5 text-sm focus:outline-none focus:border-foreground transition-colors"
                    style={{ borderColor: gold.border }}
                  />
                  <input
                    type="email"
                    placeholder="Your email"
                    required
                    value={noResultsForm.email}
                    onChange={(e) => setNoResultsForm((f) => ({ ...f, email: e.target.value }))}
                    className="bg-transparent border-b border-foreground/20 py-2.5 text-sm focus:outline-none focus:border-foreground transition-colors"
                    style={{ borderColor: gold.border }}
                  />
                </div>
                <input
                  type="tel"
                  placeholder="Phone"
                  required
                  value={noResultsForm.phone}
                  onChange={(e) => setNoResultsForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm focus:outline-none focus:border-foreground transition-colors"
                  style={{ borderColor: gold.border }}
                />
                <textarea
                  rows={3}
                  placeholder={`Describe the event you're planning... (e.g., "${searchTerm} themed party for 50 people")`}
                  required
                  value={noResultsForm.message}
                  onChange={(e) => setNoResultsForm((f) => ({ ...f, message: e.target.value }))}
                  className="w-full bg-transparent border-b border-foreground/20 py-2.5 text-sm focus:outline-none focus:border-foreground transition-colors resize-none"
                  style={{ borderColor: gold.border }}
                />
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={noResultsSubmitting}
                    className="flex-1 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-60"
                    style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                  >
                    {inquirySubmitted
                      ? '✓ Request Sent!'
                      : noResultsSubmitting
                        ? 'Sending…'
                        : 'Send Custom Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="px-5 py-3 rounded-full text-[10px] uppercase tracking-widest border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    Clear Search
                  </button>
                </div>
              </form>
              <p className="text-[9px] text-foreground/30 text-center mt-4">
                We respond within 24 hours. No spam, ever.
              </p>
            </div>

            {/* Alternative Contact Options */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <a
                href={`https://wa.me/254768842000?text=Hi%2C%20I%27m%20looking%20for%20%22${encodeURIComponent(searchTerm)}%22%20event%20decor.%20Can%20you%20help%3F`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                style={{ borderColor: gold.border }}
              >
                <MessageCircle size={12} style={{ color: '#25D366' }} />
                Chat on WhatsApp
              </a>
              <Link
                href="/contact"
                className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                style={{ borderColor: gold.border }}
              >
                <Phone size={12} />
                Call or Email Us
              </Link>
            </div>
          </div>
        </div>
      )}

      {showCategoryContent && (
        <>
          {/* Category Tabs */}
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-6">
            <div className="flex flex-wrap justify-center gap-2">
              {Object.entries(CATEGORY_DATA).map(([name, data]) => {
                const Icon = data.icon
                const isActive = activeCategory === name
                return (
                  <button
                    key={name}
                    onClick={() => setActiveCategory(name)}
                    className={`group flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all duration-300 ${
                      isActive ? 'text-black' : 'text-foreground/50 hover:text-foreground'
                    }`}
                    style={
                      isActive
                        ? { background: gold.metallic }
                        : { border: `1px solid ${gold.border}` }
                    }
                  >
                    <Icon size={13} />
                    <span className="hidden sm:inline">{name}</span>
                    <span className="sm:hidden">{name.split(' ')[0]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Services Grid */}
          <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 pb-16">
            <div className="mb-6">
              <p className="text-xs text-foreground/40">
                {currentCategory.services.length} services available
              </p>
              <div className="w-12 h-px mt-2" style={{ background: gold.metallic }} />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {currentCategory.services.map((service, idx) => (
                <ServiceCard
                  key={service.name}
                  service={service}
                  category={activeCategory}
                  onClick={() => handleServiceClick(service, activeCategory)}
                />
              ))}
            </div>
          </div>
        </>
      )}

      {/* Lead Magnets Section - Budget Calculator & Free Consultation only */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <div className="grid md:grid-cols-2 gap-5">
          {/* Budget Calculator */}
          <Link
            href="/quote"
            className="rounded-xl p-5 border text-center transition-all hover:-translate-y-1 duration-300 block"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
              style={{ background: gold.metallic }}
            >
              <Calculator size={18} className="text-black" />
            </div>
            <h3 className="text-sm font-medium text-foreground mb-1">Budget Calculator</h3>
            <p className="text-[10px] text-foreground/50 mb-3">
              Get instant pricing for your wedding
            </p>
            <span
              className="inline-block text-[9px] uppercase tracking-wider"
              style={{ color: gold.light }}
            >
              Calculate Now →
            </span>
          </Link>

          {/* Free Consultation */}
          <Link
            href="/contact"
            className="rounded-xl p-5 border text-center transition-all hover:-translate-y-1 duration-300 block"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
              style={{ background: gold.metallic }}
            >
              <Calendar size={18} className="text-black" />
            </div>
            <h3 className="text-sm font-medium text-foreground mb-1">Free Consultation</h3>
            <p className="text-[10px] text-foreground/50 mb-3">30-min call with our design team</p>
            <span
              className="inline-block text-[9px] uppercase tracking-wider"
              style={{ color: gold.light }}
            >
              Book Now →
            </span>
          </Link>
        </div>
      </div>

      {/* WhatsApp Lead Magnet Button */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pb-16">
        <a
          href="https://wa.me/254768842000?text=Hi%2C%20I%27m%20interested%20in%20your%20services%20and%20would%20like%20a%20quote"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-3 w-full p-4 rounded-xl border transition-all hover:scale-[1.02] duration-300"
          style={{
            borderColor: gold.border,
            background: `linear-gradient(135deg, ${gold.glow}, transparent)`,
          }}
        >
          <MessageCircle size={24} style={{ color: '#25D366' }} />
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">Chat with us on WhatsApp</p>
            <p className="text-[10px] text-foreground/40">Get quick answers from our team</p>
          </div>
          <ArrowRight size={16} className="ml-auto text-foreground/40" />
        </a>
      </div>

      {/* CTA Section */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-8 mb-16">
        <div
          className="rounded-2xl border p-8 md:p-10 text-center"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="max-w-2xl mx-auto">
            <h2 className="text-xl md:text-2xl font-light text-foreground mb-2">
              Need something custom?
            </h2>
            <p className="text-foreground/50 text-sm mb-6">
              Tell us your vision and we&apos;ll create something extraordinary just for you.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
              style={{ background: gold.metallic }}
            >
              Request Custom Quote <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      {/* Service Modal */}
      <AnimatePresence>
        {selectedService && (
          <ServiceModal
            service={selectedService}
            category={selectedCategory}
            onClose={() => setSelectedService(null)}
          />
        )}
      </AnimatePresence>
      <Toaster position="top-center" richColors />
    </main>
  )
}
