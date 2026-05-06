'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { Calendar, Mail, ArrowLeft, AlertTriangle, Package } from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  border: 'rgba(212, 175, 55, 0.25)',
}

export default function ViewBuildQuotePage() {
  const params = useParams()
  const token = params.token as string
  
  const [quote, setQuote] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    // Load from localStorage (temporary - will be database later)
    const savedQuotes = JSON.parse(localStorage.getItem('savedBuildQuotes') || '[]')
    const found = savedQuotes.find((q: any) => q.token === token)
    
    if (found) {
      // Check expiration
      const expiresAt = new Date(found.expiresAt)
      if (expiresAt < new Date()) {
        setExpired(true)
      } else {
        setQuote(found)
        // Increment view count
        found.viewedCount += 1
        localStorage.setItem('savedBuildQuotes', JSON.stringify(savedQuotes))
      }
    }
    setLoading(false)
  }, [token])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (!quote || expired) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-32 text-center">
          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-6">
            <AlertTriangle size={32} className="text-red-500" />
          </div>
          <h1 className="text-3xl font-light text-foreground mb-3">Quote {expired ? 'Expired' : 'Not Found'}</h1>
          <p className="text-foreground/60 mb-8">
            {expired 
              ? 'This quote expired after 15 days. Contact us for updated pricing.'
              : 'The quote you\'re looking for doesn\'t exist or has been removed.'}
          </p>
          <Link href="/quote" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium" style={{ background: gold.metallic, color: 'black' }}>
            <ArrowLeft size={14} /> Start a New Quote
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/quote" className="text-xs text-foreground/40 hover:text-foreground flex items-center gap-1">
            <ArrowLeft size={12} /> Back
          </Link>
          <div className="flex items-center gap-2 text-[10px] text-foreground/40">
            <Calendar size={10} />
            Expires: {new Date(quote.expiresAt).toLocaleDateString()}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-8"
          style={{ borderColor: gold.border, background: 'rgba(212,175,55,0.03)' }}
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
              <Package size={18} className="text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-light text-foreground">Your Custom Quote</h1>
              <p className="text-xs text-foreground/40">Created for {quote.customerName || quote.customerEmail}</p>
            </div>
          </div>

          {/* Items List */}
          <div className="space-y-3 mb-6">
            {quote.items.map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between py-2 border-b border-foreground/10">
                <div>
                  <span className="text-sm text-foreground">{item.name}</span>
                  <span className="text-[10px] text-foreground/40 ml-2">× {item.quantity}</span>
                </div>
                <span className="text-sm" style={{ color: gold.light }}>KES {item.total.toLocaleString()}</span>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="flex justify-between pt-4 border-t" style={{ borderColor: gold.border }}>
            <span className="text-lg font-medium text-foreground">Total</span>
            <span className="text-xl font-light" style={{ color: gold.light }}>KES {quote.total.toLocaleString()}</span>
          </div>

          {/* Guest Count */}
          <div className="mt-4 text-center text-xs text-foreground/40">
            Based on {quote.guestCount} guests
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-8">
            <Link
              href="/quote"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-medium border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              Build Another Quote
            </Link>
            <Link
              href="/contact"
              className="flex-1 py-3 text-center rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
              style={{ background: gold.metallic }}
            >
              Book Consultation
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}