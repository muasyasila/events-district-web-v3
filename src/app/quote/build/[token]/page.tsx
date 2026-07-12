'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Calendar, ArrowLeft, AlertTriangle, Package, Eye, Download, Phone, MessageCircle, Mail, X, Clock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { ExpirationTimer } from '@/components/ui/ExpirationTimer'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

// Default images by category
const defaultImages: Record<string, string> = {
  'Tents & Structures': 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  'Furniture': 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  'Decor & Lighting': 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  'Florals': 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  'Balloons & Arches': 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'Backdrops & Photo Ops': 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'Picnic Gear': 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  'Graduation': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
}

// Image Modal Component
function ImageModal({ imageUrl, itemName, onClose }: { imageUrl: string; itemName: string; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="max-w-2xl w-full bg-background rounded-2xl overflow-hidden border"
        style={{ borderColor: 'rgba(212,175,55,0.3)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="relative">
          <img src={imageUrl} alt={itemName} className="w-full h-80 object-cover" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors"
          >
            <X size={16} className="text-white" />
          </button>
        </div>
        <div className="p-6">
          <h3 className="text-xl font-light mb-2">{itemName}</h3>
          <button
            onClick={onClose}
            className="mt-4 w-full py-2 rounded-full text-sm border border-foreground/20 text-foreground/60 hover:text-foreground transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Helper to get image for an item
function getImageForItem(itemName: string, category?: string): string {
  if (category && defaultImages[category]) return defaultImages[category]
  for (const [key, value] of Object.entries(defaultImages)) {
    if (itemName.toLowerCase().includes(key.toLowerCase())) {
      return value
    }
  }
  return defaultImages['Decor & Lighting']
}

export default function ViewBuildQuotePage() {
  const params = useParams()
  const token = params.token as string
  
  const [quote, setQuote] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedImage, setExpandedImage] = useState<{ url: string; name: string } | null>(null)

  useEffect(() => {
    async function fetchQuote() {
      try {
        setLoading(true)
        
        // First try to fetch from database
        const { data: dbQuote, error: dbError } = await supabase
          .from('quotes')
          .select('*')
          .eq('token', token)
          .single()
        
        if (dbQuote) {
          // Check expiration
          const expiresAt = new Date(dbQuote.expires_at)
          if (expiresAt < new Date()) {
            setExpired(true)
          } else {
            setQuote(dbQuote)
            // Increment view count
            await supabase
              .from('quotes')
              .update({ viewed_count: (dbQuote.viewed_count || 0) + 1 })
              .eq('token', token)
          }
          setLoading(false)
          return
        }
        
        // If not in database, try localStorage (fallback)
        const savedQuotes = JSON.parse(localStorage.getItem('savedBuildQuotes') || '[]')
        const localQuote = savedQuotes.find((q: any) => q.token === token)
        
        if (localQuote) {
          const expiresAt = new Date(localQuote.expiresAt)
          if (expiresAt < new Date()) {
            setExpired(true)
          } else {
            setQuote(localQuote)
          }
        } else {
          setError('Quote not found')
        }
      } catch (err) {
        console.error('Error fetching quote:', err)
        setError('Failed to load quote')
      } finally {
        setLoading(false)
      }
    }
    
    if (token) {
      fetchQuote()
    }
  }, [token])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (error || (!quote && !expired)) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-32 text-center">
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle size={32} className="text-red-500" />
          </div>
          <h1 className="text-3xl font-light text-foreground mb-3">Quote Not Found</h1>
          <p className="text-foreground/60 mb-8">
            The quote you're looking for doesn't exist or has been removed.
          </p>
          <Link href="/quote/wedding" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium" style={{ background: gold.metallic, color: 'black' }}>
            <ArrowLeft size={14} /> Start a New Quote
          </Link>
        </div>
      </div>
    )
  }

  if (expired) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl p-8 text-center border" style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}>
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <Clock size={32} className="text-red-500" />
          </div>
          <h1 className="text-2xl font-light text-foreground mb-3">Quote Expired</h1>
          <p className="text-foreground/60 mb-6">
            This quote expired on <strong>{quote?.expires_at ? new Date(quote.expires_at).toLocaleDateString() : 'a previous date'}</strong>.
            Please contact us for updated pricing.
          </p>
          <div className="flex flex-col gap-3">
            <a
              href="https://wa.me/254768842000?text=Hi%2C%20I%20have%20an%20expired%20quote%20and%20would%20like%20updated%20pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105"
              style={{ background: gold.metallic }}
            >
              <MessageCircle size={14} className="inline mr-1" /> Contact Us on WhatsApp
            </a>
            <Link
              href="/quote/wedding"
              className="py-3 rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              Start a New Quote
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Parse items from snapshot
  const items = quote.items_snapshot || quote.items || []
  const total = quote.total_price || quote.total
  const guestCount = quote.guest_count || quote.guestCount
  const customerName = quote.customer_name || quote.customerName
  const customerEmail = quote.customer_email || quote.customerEmail
  const customerPhone = quote.customer_phone || null
  const createdAt = quote.created_at || quote.createdAt
  const expiresAt = quote.expires_at || quote.expiresAt

  return (
    <div className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <Link href="/quote/wedding" className="text-xs text-foreground/40 hover:text-foreground flex items-center gap-1">
            <ArrowLeft size={12} /> Back to Quote Builder
          </Link>
          <div className="flex items-center gap-4">
            {expiresAt && (
              <div className="flex items-center gap-2 text-[10px] text-foreground/40">
                <Calendar size={10} />
                Expires: {new Date(expiresAt).toLocaleDateString()}
              </div>
            )}
            {expiresAt && <ExpirationTimer expiresAt={expiresAt} className="text-[10px]" />}
            <div className="flex items-center gap-2 text-[10px] text-foreground/40">
              <Eye size={10} />
              Quote ID: {quote.token?.slice(-8) || 'N/A'}
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-6 md:p-8"
          style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-6 pb-6 border-b" style={{ borderColor: gold.border }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
              <Package size={20} className="text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-light text-foreground">Your Custom Quote</h1>
              <p className="text-xs text-foreground/40">
                Created for {customerName || customerEmail} • {new Date(createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Items List with Images */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-foreground mb-3">Items in your quote</h3>
            <div className="space-y-3">
              {items.map((item: any, idx: number) => {
                const itemImage = getImageForItem(item.name)
                const itemTotal = item.total || item.unitPrice * item.quantity
                return (
                  <div 
                    key={idx} 
                    className="flex items-center justify-between py-2 border-b border-foreground/10 cursor-pointer group"
                    onClick={() => setExpandedImage({ url: itemImage, name: item.name })}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {/* Thumbnail */}
                      <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                        <img 
                          src={itemImage} 
                          alt={item.name} 
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Eye size={12} className="text-white" />
                        </div>
                      </div>
                      <div>
                        <span className="text-sm text-foreground">{item.name}</span>
                        <span className="text-xs text-foreground/40 ml-2">× {item.quantity}</span>
                      </div>
                    </div>
                    <span className="text-sm font-medium" style={{ color: gold.light }}>
                      KES {itemTotal.toLocaleString()}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Total */}
          <div className="flex justify-between items-center pt-4 border-t" style={{ borderColor: gold.border }}>
            <span className="text-lg font-medium text-foreground">Total</span>
            <span className="text-2xl font-light" style={{ color: gold.light }}>KES {total?.toLocaleString()}</span>
          </div>

          {/* Guest Count */}
          {guestCount && (
            <div className="mt-3 text-center text-xs text-foreground/40">
              Based on {guestCount} guests
            </div>
          )}

          {/* Quick Actions - No "Book Consultation" button */}
          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <Link
              href="/quote/wedding"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              Build Another Quote
            </Link>
            <a
              href={`https://wa.me/+254768842000?text=Hi%2C%20I%27m%20interested%20in%20my%20quote%20(${quote.token?.slice(-8)})%20for%20KES%20${total?.toLocaleString()}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105"
              style={{ background: gold.metallic }}
            >
              <MessageCircle size={12} className="inline mr-1" /> Inquire on WhatsApp
            </a>
          </div>

          {/* Contact Options */}
          <div className="flex items-center justify-center gap-4 mt-6 pt-4 border-t" style={{ borderColor: gold.border }}>
            <a
              href={`mailto:?subject=My%20Event%20Quote%20${quote.token?.slice(-8)}&body=I%27ve%20received%20a%20quote%20for%20KES%20${total?.toLocaleString()}%20from%20Events%20District.%0A%0AView%20my%20quote%20here%3A%20${window.location.href}`}
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Mail size={12} /> Share via Email
            </a>
            <span className="text-foreground/20">•</span>
            <a
              href="tel:++254768842000"
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Phone size={12} /> Call Us
            </a>
          </div>

          {/* Reassurance Message */}
          <div className="mt-6 text-center">
            <p className="text-[9px] text-foreground/30">
              ✦ We'll follow up within 24 hours ✦ No hidden fees ✦ Customization available
            </p>
          </div>
        </motion.div>
      </div>

      {/* Image Expand Modal */}
      <AnimatePresence>
        {expandedImage && (
          <ImageModal
            imageUrl={expandedImage.url}
            itemName={expandedImage.name}
            onClose={() => setExpandedImage(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}