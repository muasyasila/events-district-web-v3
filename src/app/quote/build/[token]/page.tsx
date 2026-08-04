'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calendar,
  ArrowLeft,
  AlertTriangle,
  Package,
  Eye,
  Download,
  Phone,
  MessageCircle,
  Mail,
  X,
  Clock,
  RefreshCw,
  Copy,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { ExpirationTimer } from '@/components/ui/ExpirationTimer'
import type { CartItem, SavedQuote } from '@/types/quote'

// This page reads a quote from two different sources with two different casings:
// the `get_quote_by_token` RPC (snake_case DB row) or a localStorage fallback
// (camelCase SavedQuote). Every field the render logic touches is optional here
// because only one "side" is ever actually populated, depending on the source.
interface ViewableQuote {
  status?: string
  token?: string
  expires_at?: string
  expiresAt?: string
  total_price?: number
  total?: number
  customer_name?: string
  customerName?: string
  customer_email?: string
  customerEmail?: string
  customer_phone?: string
  guest_count?: number
  guestCount?: number
  created_at?: string
  createdAt?: string
  items_snapshot?: CartItem[]
  items?: CartItem[]
}

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  border: 'var(--gold-border)',
}

// Default images by category
const defaultImages: Record<string, string> = {
  'Tents & Structures':
    'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  Furniture: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  'Decor & Lighting':
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  Florals: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  'Balloons & Arches':
    'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'Backdrops & Photo Ops':
    'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'Picnic Gear':
    'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  Graduation: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
}

// Image Modal Component
function ImageModal({
  imageUrl,
  itemName,
  onClose,
}: {
  imageUrl: string
  itemName: string
  onClose: () => void
}) {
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
        onClick={(e) => e.stopPropagation()}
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

  const [quote, setQuote] = useState<ViewableQuote | null>(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedImage, setExpandedImage] = useState<{ url: string; name: string } | null>(null)

  useEffect(() => {
    async function fetchQuote() {
      try {
        setLoading(true)

        // First try to fetch from database — via a SECURITY DEFINER RPC so an
        // anonymous visitor can only ever look up the exact quote whose token
        // they already have, not browse/dump the quotes table directly.
        const { data, error: dbError } = await supabase
          .rpc('get_quote_by_token', { p_token: token })
          .single()
        const dbQuote = data as ViewableQuote

        if (dbQuote) {
          // ─── Check BOTH the status AND the expiry date ───
          const isExpired =
            dbQuote.status === 'expired' || new Date(dbQuote.expires_at ?? 0) < new Date()

          if (isExpired) {
            setExpired(true)
            setQuote(dbQuote) // Keep quote data for displaying expiry date
          } else {
            setQuote(dbQuote)
            // Increment view count via the same narrow, token-scoped RPC
            await supabase.rpc('increment_quote_view', { p_token: token })
          }
          setLoading(false)
          return
        }

        // If not in database, try localStorage (fallback)
        const savedQuotes: SavedQuote[] = JSON.parse(
          localStorage.getItem('savedBuildQuotes') || '[]'
        )
        const localQuote = savedQuotes.find((q) => q.token === token)

        if (localQuote) {
          const expiresAt = new Date(localQuote.expiresAt)
          if (expiresAt < new Date()) {
            setExpired(true)
            setQuote(localQuote) // Keep quote data for displaying expiry date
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
          <Link
            href="/quote/wedding"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium"
            style={{ background: gold.metallic, color: 'black' }}
          >
            <ArrowLeft size={14} /> Start a New Quote
          </Link>
        </div>
      </div>
    )
  }

  // ─── Enhanced Expired Quote UI ───
  if (expired) {
    const expiryDate = quote?.expires_at
      ? new Date(quote.expires_at).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : 'a previous date'

    const totalAmount = quote?.total_price || quote?.total || 0
    const customerName = quote?.customer_name || quote?.customerName || 'a customer'
    const customerEmail = quote?.customer_email || quote?.customerEmail || ''
    const fullToken = quote?.token || token || ''
    const shortToken = fullToken.slice(-8)

    // Build the WhatsApp message - clean and natural
    const whatsappMessage = `Hi Events District Team,

I would like to reactivate my expired quote.

Quote Token: ${fullToken}.
Customer Name: ${customerName}.
Customer Email: ${customerEmail}.
Original Total: KES ${totalAmount.toLocaleString()}.
Expired On: ${expiryDate}.

Thank you!`

    // Build the email subject and body - clean and natural
    const emailSubject = `Reactivate My Expired Quote - ${shortToken}`
    const emailBody = `Hi Events District Team,

I would like to reactivate my expired quote.

Quote Token: ${fullToken}.
Customer Name: ${customerName}.
Customer Email: ${customerEmail}.
Original Total: KES ${totalAmount.toLocaleString()}.
Expired On: ${expiryDate}.

Thank you!`

    // Build the share via email (for sharing quote with others)
    const shareSubject = `My Event Quote - ${shortToken}`
    const shareBody = `I've received a quote for KES ${totalAmount.toLocaleString()} from Events District.

View my quote here: ${window.location.origin}/quote/build/${fullToken}

Quote Token: ${fullToken}`

    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full rounded-2xl p-8 text-center border"
          style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}
        >
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
            <Clock size={36} className="text-red-500" />
          </div>
          <h1 className="text-2xl font-light text-foreground mb-2">Your Quote Has Expired</h1>
          <p className="text-foreground/60 text-sm mb-1">
            This quote was valid until <strong className="text-foreground">{expiryDate}</strong>
          </p>
          {totalAmount > 0 && (
            <p className="text-foreground/50 text-sm mb-6">
              Original total:{' '}
              <span className="text-foreground font-medium">
                KES {totalAmount.toLocaleString()}
              </span>
            </p>
          )}

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6">
            <p className="text-sm text-foreground/80">
              Good news! We've saved your selections. Contact us to reactivate your quote with
              updated pricing.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {/* WhatsApp - Primary Action */}
            <a
              href={`https://wa.me/254768842000?text=${encodeURIComponent(whatsappMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105 flex items-center justify-center gap-2"
              style={{ background: gold.metallic }}
            >
              <MessageCircle size={14} className="inline" /> Reactivate via WhatsApp
            </a>

            {/* Email - Secondary Action */}
            <a
              href={`mailto:hello@eventsdistrict.co.ke?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
              className="py-3 rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5 flex items-center justify-center gap-2"
              style={{ borderColor: gold.border }}
            >
              <Mail size={14} className="inline" /> Reactivate via Email
            </a>

            {/* Divider with "OR" */}
            <div className="flex items-center gap-3 my-1">
              <div className="flex-1 h-px" style={{ background: gold.border }} />
              <span className="text-[8px] uppercase tracking-widest text-foreground/30">or</span>
              <div className="flex-1 h-px" style={{ background: gold.border }} />
            </div>

            {/* Start New Quote - Alternative */}
            <Link
              href="/quote/wedding"
              className="py-3 rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5 flex items-center justify-center gap-2"
              style={{ borderColor: gold.border }}
            >
              Start a New Quote
            </Link>
          </div>

          {/* Quote Reference Info */}
          <div className="mt-6 pt-4 border-t" style={{ borderColor: gold.border }}>
            <p className="text-[8px] text-foreground/30 font-mono">Quote Token: {fullToken}</p>
            <p className="text-[9px] text-foreground/30 mt-2">
              We'll respond within 24 hours. No pressure. We're here to help.
            </p>
          </div>
        </motion.div>
      </div>
    )
  }

  // Guaranteed non-null past this point: the earlier guard already returns
  // for (!quote && !expired), and the expired branch above always returns —
  // so reaching here with quote still null would already have been a runtime
  // crash on quote.items_snapshot below under the old (implicitly-any) code.
  if (!quote) return null

  // Parse items from snapshot
  const items = quote.items_snapshot || quote.items || []
  const total = quote.total_price || quote.total
  const guestCount = quote.guest_count || quote.guestCount
  const customerName = quote.customer_name || quote.customerName
  const customerEmail = quote.customer_email || quote.customerEmail
  const customerPhone = quote.customer_phone || null
  const createdAt = quote.created_at || quote.createdAt
  const expiresAt = quote.expires_at || quote.expiresAt
  const fullToken = quote.token || token || ''

  return (
    <div className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <Link
            href="/quote/wedding"
            className="text-xs text-foreground/40 hover:text-foreground flex items-center gap-1"
          >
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
              Quote ID: {fullToken.slice(-8) || 'N/A'}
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
          <div
            className="flex items-center gap-3 mb-6 pb-6 border-b"
            style={{ borderColor: gold.border }}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <Package size={20} className="text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-light text-foreground">Your Custom Quote</h1>
              <p className="text-xs text-foreground/40">
                Created for {customerName || customerEmail} •{' '}
                {new Date(createdAt || Date.now()).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Items List with Images */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-foreground mb-3">Items in your quote</h3>
            <div className="space-y-3">
              {items.map((item, idx: number) => {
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
          <div
            className="flex justify-between items-center pt-4 border-t"
            style={{ borderColor: gold.border }}
          >
            <span className="text-lg font-medium text-foreground">Total</span>
            <span className="text-2xl font-light" style={{ color: gold.light }}>
              KES {total?.toLocaleString()}
            </span>
          </div>

          {/* Guest Count */}
          {guestCount && (
            <div className="mt-3 text-center text-xs text-foreground/40">
              Based on {guestCount} guests
            </div>
          )}

          {/* Quick Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            <Link
              href="/quote/wedding"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              Build Another Quote
            </Link>

            {/* WhatsApp Inquiry with full context */}
            <a
              href={`https://wa.me/+254768842000?text=${encodeURIComponent(
                `Hi Events District Team,

I'm interested in my quote.

Quote Token: ${fullToken}.
Name: ${customerName || 'N/A'}.
Total: KES ${total?.toLocaleString() || '0'}.
Guests: ${guestCount || 'N/A'}.

Please get back to me.

Thank you!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-bold text-black transition-all hover:scale-105"
              style={{ background: gold.metallic }}
            >
              <MessageCircle size={12} className="inline mr-1" /> Inquire on WhatsApp
            </a>
          </div>

          {/* Contact Options */}
          <div
            className="flex items-center justify-center gap-4 mt-6 pt-4 border-t"
            style={{ borderColor: gold.border }}
          >
            {/* Share via Email - with quote link */}
            <a
              href={`mailto:?subject=My%20Event%20Quote%20${fullToken.slice(-8)}&body=I've%20received%20a%20quote%20for%20KES%20${total?.toLocaleString()}%20from%20Events%20District.%0A%0AView%20my%20quote%20here%3A%20${window.location.origin}/quote/build/${fullToken}%0A%0AQuote%20Token%3A%20${fullToken}`}
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Mail size={12} /> Share via Email
            </a>
            <span className="text-foreground/20">•</span>

            {/* Copy Quote Link */}
            <button
              onClick={() => {
                const link = `${window.location.origin}/quote/build/${fullToken}`
                navigator.clipboard.writeText(link)
                alert('✅ Quote link copied to clipboard!')
              }}
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Copy size={12} /> Copy Link
            </button>
            <span className="text-foreground/20">•</span>

            {/* Call Us */}
            <a
              href="tel:+254768842000"
              className="flex items-center gap-2 text-[10px] uppercase tracking-wider transition-all hover:opacity-70"
              style={{ color: gold.light }}
            >
              <Phone size={12} /> Call Us
            </a>
          </div>

          {/* Quote Token Reference */}
          <div className="mt-4 text-center">
            <p className="text-[8px] text-foreground/30 font-mono">Token: {fullToken}</p>
          </div>

          {/* Reassurance Message */}
          <div className="mt-4 text-center">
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
