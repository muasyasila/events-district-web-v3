'use client'

import React, { useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Minus, Trash2, ShoppingCart, Package, Sparkles,
  Tent, Sofa, Lamp, Flower2, X, Send, Mail, Calendar,
  CheckCircle2, ChevronRight, Crown, Star, Eye, Users
} from 'lucide-react'
import Link from 'next/link'
import { toast, Toaster } from 'sonner'
import { BuildableItem, CartItem, SavedQuote } from '@/types/quote'

// ─── Gold palette ─────────────────────────────────────────────────────────────
const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  shadow: 'rgba(212, 175, 55, 0.20)',
  glow: 'rgba(212, 175, 55, 0.07)',
  border: 'rgba(212, 175, 55, 0.25)',
}

// ─── All Buildable Items (merged from all tiers with images) ─────────────────
const ALL_ITEMS: BuildableItem[] = [
  // Tents & Structures
  { id: 1, name: 'Basic Tent 10x10', category: 'tents', sourceTier: 'essential', basePrice: 15000, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop' },
  { id: 2, name: 'BLine Tent 20x20', category: 'tents', sourceTier: 'signature', basePrice: 45000, unitType: 'each', popular: true, image: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop' },
  { id: 3, name: 'Premium Tent 30x30', category: 'tents', sourceTier: 'luxury', basePrice: 85000, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop' },
  { id: 4, name: 'Sidewalls (set of 4)', category: 'tents', sourceTier: 'luxury', basePrice: 12000, unitType: 'set', popular: false, image: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop' },
  
  // Furniture
  { id: 5, name: 'Basic Chair', category: 'furniture', sourceTier: 'essential', basePrice: 150, unitType: 'per_guest', popular: false, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop' },
  { id: 6, name: 'Chiavari Chair', category: 'furniture', sourceTier: 'signature', basePrice: 350, unitType: 'per_guest', popular: true, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop' },
  { id: 7, name: 'Tiffany Chair', category: 'furniture', sourceTier: 'luxury', basePrice: 500, unitType: 'per_guest', popular: false, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop' },
  { id: 8, name: 'Round Table (seats 8)', category: 'furniture', sourceTier: 'essential', basePrice: 4000, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop' },
  { id: 9, name: 'Rectangle Table (seats 6)', category: 'furniture', sourceTier: 'signature', basePrice: 3500, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop' },
  
  // Decor & Lighting
  { id: 10, name: 'Fairy Lights (100ft)', category: 'decor', sourceTier: 'essential', basePrice: 8000, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop' },
  { id: 11, name: 'Fairy Lights (200ft)', category: 'decor', sourceTier: 'signature', basePrice: 15000, unitType: 'each', popular: true, image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop' },
  { id: 12, name: 'Uplighting (set of 4)', category: 'decor', sourceTier: 'luxury', basePrice: 12000, unitType: 'set', popular: false, image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop' },
  { id: 13, name: 'Champagne Wall', category: 'decor', sourceTier: 'luxury', basePrice: 25000, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop' },
  
  // Florals
  { id: 14, name: 'Centrepiece (per table)', category: 'florals', sourceTier: 'essential', basePrice: 2500, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop' },
  { id: 15, name: 'Bouquet', category: 'florals', sourceTier: 'signature', basePrice: 5000, unitType: 'each', popular: true, image: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop' },
  { id: 16, name: 'Floral Arch', category: 'florals', sourceTier: 'luxury', basePrice: 20000, unitType: 'each', popular: false, image: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop' },
  { id: 17, name: 'Ceiling Florals', category: 'florals', sourceTier: 'luxury', basePrice: 35000, unitType: 'set', popular: false, image: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop' },
]

// ─── Categories for sidebar ──────────────────────────────────────────────────
const CATEGORIES = [
  { id: 'tents', name: 'Tents & Structures', icon: Tent, color: '#D4AF37' },
  { id: 'furniture', name: 'Furniture', icon: Sofa, color: '#D4AF37' },
  { id: 'decor', name: 'Decor & Lighting', icon: Lamp, color: '#D4AF37' },
  { id: 'florals', name: 'Florals', icon: Flower2, color: '#D4AF37' },
]

// ─── Tier source badges ──────────────────────────────────────────────────────
const TIER_CONFIG_BY_SOURCE = {
  essential: { label: 'Essential', color: '#9CA3AF', bg: 'rgba(156,163,175,0.15)', icon: null },
  signature: { label: 'Signature', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)', icon: Star },
  luxury: { label: 'Luxury', color: '#D4AF37', bg: 'rgba(212,175,55,0.15)', icon: Crown },
  standalone: { label: 'Add-on', color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)', icon: Sparkles },
}

// ─── Default images by category for fallback ─────────────────────────────────
const defaultImages: Record<string, string> = {
  'tents': 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  'furniture': 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  'decor': 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  'florals': 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
}

// ─── Helper functions ────────────────────────────────────────────────────────
function getItemQuantity(item: BuildableItem, guestCount: number): number {
  if (item.unitType === 'per_guest') {
    return guestCount
  }
  if (item.name.includes('Table')) {
    return Math.ceil(guestCount / 8)
  }
  if (item.name.includes('Centrepiece')) {
    return Math.ceil(guestCount / 8)
  }
  return 1
}

function getCategoryDisplayName(categoryId: string): string {
  const mapping: Record<string, string> = {
    'tents': 'Tents & Structures',
    'furniture': 'Furniture',
    'decor': 'Decor & Lighting',
    'florals': 'Florals',
  }
  return mapping[categoryId] || categoryId
}

// Function to get image URL for an item by name (used in cart)
function getImageForItem(itemName: string, category?: string): string {
  const foundItem = ALL_ITEMS.find(i => i.name === itemName)
  if (foundItem?.image) return foundItem.image
  if (category && defaultImages[category]) return defaultImages[category]
  return defaultImages['decor']
}

// ─── Image Modal Component (same as packages mode) ───────────────────────────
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

// ─── Component Props ─────────────────────────────────────────────────────────
interface BuildYourOwnProps {
  guestCount: number
  onGuestCountChange: (count: number) => void
  onClose?: () => void
}

// ─── Main Component ──────────────────────────────────────────────────────────
export function BuildYourOwn({ guestCount, onGuestCountChange, onClose }: BuildYourOwnProps) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState('tents')
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [sending, setSending] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [savedQuoteLink, setSavedQuoteLink] = useState('')
  const [expandedImage, setExpandedImage] = useState<{ url: string; name: string } | null>(null)

  // Add item to cart
  const addToCart = useCallback((item: BuildableItem) => {
    const quantity = getItemQuantity(item, guestCount)
    const existingIndex = cart.findIndex(c => c.itemId === item.id)
    
    if (existingIndex >= 0) {
      const updated = [...cart]
      updated[existingIndex].quantity += quantity
      updated[existingIndex].total = updated[existingIndex].unitPrice * updated[existingIndex].quantity
      setCart(updated)
    } else {
      setCart([...cart, {
        itemId: item.id,
        name: item.name,
        quantity: quantity,
        unitPrice: item.basePrice,
        total: item.basePrice * quantity,
        sourceTier: item.sourceTier,
        unitType: item.unitType
      }])
    }
    toast.success(`Added ${item.name} to your build`)
  }, [cart, guestCount])

  // Remove item from cart
  const removeFromCart = useCallback((itemId: number) => {
    setCart(cart.filter(c => c.itemId !== itemId))
    toast.info('Item removed')
  }, [cart])

  // Update quantity
  const updateQuantity = useCallback((itemId: number, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId)
      return
    }
    setCart(cart.map(c => {
      if (c.itemId === itemId) {
        return { ...c, quantity: newQuantity, total: c.unitPrice * newQuantity }
      }
      return c
    }))
  }, [cart, removeFromCart])

  // Calculate total
  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.total, 0)
  }, [cart])

  // Generate unique token for saved quote
  const generateToken = () => {
    return 'quote_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
  }

  // Save quote to localStorage and generate private link
  const saveQuote = useCallback(async (customerEmail: string, customerName: string) => {
    const token = generateToken()
    const quoteData: SavedQuote = {
      id: token,
      token: token,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      customerEmail: customerEmail,
      customerName: customerName,
      items: cart,
      guestCount: guestCount,
      total: cartTotal,
      viewedCount: 0,
      pdfDownloaded: false
    }
    
    const savedQuotes = JSON.parse(localStorage.getItem('savedBuildQuotes') || '[]')
    savedQuotes.push(quoteData)
    localStorage.setItem('savedBuildQuotes', JSON.stringify(savedQuotes))
    
    const privateLink = `${window.location.origin}/quote/build/${token}`
    
    return { token, privateLink, quoteData }
  }, [cart, cartTotal, guestCount])

  // Handle email send
  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      toast.error('Please enter your email')
      return
    }
    
    setSending(true)
    try {
      const { privateLink } = await saveQuote(email, name)
      setSavedQuoteLink(privateLink)
      
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setShowSuccess(true)
      toast.success(`Quote sent to ${email}! Check your inbox.`)
    } catch (error) {
      toast.error('Failed to save quote. Please try again.')
    } finally {
      setSending(false)
    }
  }

  // Reset and close
  const resetAndClose = () => {
    setCart([])
    setShowEmailModal(false)
    setShowSuccess(false)
    setEmail('')
    setName('')
    if (onClose) onClose()
  }

  const filteredItems = ALL_ITEMS.filter(item => item.category === selectedCategory)

  // Guest count adjustment handlers
  const increaseGuests = () => {
    onGuestCountChange(Math.min(500, guestCount + 50))
  }

  const decreaseGuests = () => {
    onGuestCountChange(Math.max(50, guestCount - 50))
  }

  return (
    <div className="w-full">
      <Toaster position="top-center" richColors />
      
      {/* Header with guest count */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b" style={{ borderColor: gold.border }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
            <Package size={14} className="text-black" />
          </div>
          <div>
            <h3 className="text-lg font-light text-foreground">Build Your Own Package</h3>
            <p className="text-[10px] text-foreground/40">Select items from our entire collection</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 rounded-full hover:bg-foreground/10 transition-colors">
            <X size={16} className="text-foreground/50" />
          </button>
        )}
      </div>

      {/* Guest count control - with increase/decrease buttons */}
      <div className="mb-6 p-4 rounded-xl border" style={{ borderColor: gold.border, background: gold.glow }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-foreground/40" />
            <span className="text-sm text-foreground/60">Guest Count:</span>
            <span className="text-lg font-light" style={{ color: gold.light }}>{guestCount}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={decreaseGuests}
              className="w-8 h-8 rounded-full flex items-center justify-center border transition-all hover:border-amber-500/40"
              style={{ borderColor: gold.border }}
            >
              <Minus size={14} className="text-foreground/60" />
            </button>
            <button
              onClick={increaseGuests}
              className="w-8 h-8 rounded-full flex items-center justify-center border transition-all hover:border-amber-500/40"
              style={{ borderColor: gold.border }}
            >
              <Plus size={14} className="text-foreground/60" />
            </button>
          </div>
        </div>
        <p className="text-[9px] text-foreground/30 mt-2">Adjust guest count to update per-guest item quantities</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Left: Categories */}
        <div className="space-y-1">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon
            const isActive = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-200 ${
                  isActive ? 'bg-foreground/10 border' : 'hover:bg-foreground/5'
                }`}
                style={isActive ? { borderColor: gold.border, background: gold.glow } : {}}
              >
                <Icon size={16} style={{ color: isActive ? gold.light : '#666' }} />
                <span className={`text-xs font-medium ${isActive ? 'text-foreground' : 'text-foreground/60'}`}>
                  {cat.name}
                </span>
              </button>
            )
          })}
        </div>

        {/* Center: Items Grid with Images */}
        <div className="lg:col-span-2">
          <div className="grid gap-3 max-h-[500px] overflow-y-auto pr-2">
            {filteredItems.map(item => {
              const tierConfig = TIER_CONFIG_BY_SOURCE[item.sourceTier]
              const IconComponent = tierConfig.icon
              const isInCart = cart.some(c => c.itemId === item.id)
              const quantity = getItemQuantity(item, guestCount)
              const totalPrice = item.basePrice * quantity
              const imageUrl = item.image || defaultImages[item.category]
              
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center justify-between p-3 rounded-xl border transition-all hover:border-amber-500/30"
                  style={{ borderColor: isInCart ? gold.light : gold.border, background: gold.glow }}
                >
                  <div className="flex items-center gap-3 flex-1">
                    {/* Thumbnail with click to expand */}
                    <div 
                      className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 cursor-pointer group"
                      onClick={() => setExpandedImage({ url: imageUrl, name: item.name })}
                    >
                      <img 
                        src={imageUrl} 
                        alt={item.name} 
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Eye size={14} className="text-white" />
                      </div>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-sm font-medium text-foreground">{item.name}</span>
                        <span
                          className="text-[8px] px-2 py-0.5 rounded-full font-medium flex items-center gap-1"
                          style={{ background: tierConfig.bg, color: tierConfig.color }}
                        >
                          {IconComponent && <IconComponent size={8} />}
                          {tierConfig.label}
                        </span>
                        {item.popular && (
                          <span className="text-[8px] px-2 py-0.5 rounded-full font-medium" style={{ background: gold.light + '20', color: gold.light }}>
                            🔥 Popular
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-foreground/40">
                        {item.unitType === 'per_guest' ? `KES ${item.basePrice.toLocaleString()} per guest` : `KES ${item.basePrice.toLocaleString()} each`}
                      </p>
                      <p className="text-[9px] text-foreground/30 mt-1">
                        Quantity needed: {quantity} {item.unitType === 'per_guest' ? 'for ' + guestCount + ' guests' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <p className="text-sm font-medium" style={{ color: gold.light }}>
                      KES {totalPrice.toLocaleString()}
                    </p>
                    <button
                      onClick={() => addToCart(item)}
                      disabled={isInCart}
                      className={`px-3 py-1 rounded-full text-[9px] uppercase tracking-wider font-bold transition-all ${
                        isInCart 
                          ? 'bg-foreground/10 text-foreground/30 cursor-not-allowed'
                          : 'text-black hover:scale-105'
                      }`}
                      style={!isInCart ? { background: gold.metallic } : {}}
                    >
                      {isInCart ? 'Added' : 'Add to Build'}
                    </button>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>

        {/* Right: Cart with Images */}
        <div className="lg:col-span-1">
          <div
            className="rounded-xl border p-4 sticky top-24"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <div className="flex items-center gap-2 mb-4 pb-3 border-b" style={{ borderColor: gold.border }}>
              <ShoppingCart size={14} className="text-foreground/50" />
              <span className="text-xs font-medium text-foreground">Your Build</span>
              <span className="text-[10px] text-foreground/40 ml-auto">{cart.length} items</span>
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-8">
                <Package size={32} className="mx-auto text-foreground/20 mb-2" />
                <p className="text-xs text-foreground/40">No items added yet</p>
                <p className="text-[10px] text-foreground/30">Click "Add to Build" on items you want</p>
              </div>
            ) : (
              <>
                <div className="space-y-3 max-h-[300px] overflow-y-auto mb-4">
                  {cart.map(item => {
                    const tierConfig = TIER_CONFIG_BY_SOURCE[item.sourceTier as keyof typeof TIER_CONFIG_BY_SOURCE]
                    const itemImage = getImageForItem(item.name)
                    return (
                      <div key={item.itemId} className="flex flex-col gap-1 pb-2 border-b border-foreground/10">
                        <div className="flex items-center gap-2">
                          {/* Cart item thumbnail with click to expand */}
                          <div 
                            className="relative w-8 h-8 rounded-md overflow-hidden flex-shrink-0 cursor-pointer group"
                            onClick={() => setExpandedImage({ url: itemImage, name: item.name })}
                          >
                            <img 
                              src={itemImage} 
                              alt={item.name} 
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye size={10} className="text-white" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-xs text-foreground">{item.name}</span>
                                <span
                                  className="text-[8px] px-1.5 py-0.5 rounded-full ml-2"
                                  style={{ background: tierConfig.bg, color: tierConfig.color }}
                                >
                                  {tierConfig.label}
                                </span>
                              </div>
                              <button
                                onClick={() => removeFromCart(item.itemId)}
                                className="text-foreground/30 hover:text-red-500 transition-colors"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="flex justify-between items-center pl-10">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateQuantity(item.itemId, item.quantity - (item.unitType === 'per_guest' ? 10 : 1))}
                              className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-foreground/10 transition-colors"
                            >
                              <Minus size={10} className="text-foreground/50" />
                            </button>
                            <span className="text-xs text-foreground/60">{item.quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.itemId, item.quantity + (item.unitType === 'per_guest' ? 10 : 1))}
                              className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-foreground/10 transition-colors"
                            >
                              <Plus size={10} className="text-foreground/50" />
                            </button>
                          </div>
                          <p className="text-xs font-medium" style={{ color: gold.light }}>
                            KES {item.total.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="pt-3 border-t" style={{ borderColor: gold.border }}>
                  <div className="flex justify-between mb-4">
                    <span className="text-sm text-foreground/60">Total</span>
                    <span className="text-lg font-light" style={{ color: gold.light }}>
                      KES {cartTotal.toLocaleString()}
                    </span>
                  </div>
                  <button
                    onClick={() => setShowEmailModal(true)}
                    className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                    style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                  >
                    Email This Quote
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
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

      {/* Email Modal */}
      <AnimatePresence>
        {showEmailModal && !showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowEmailModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl overflow-hidden bg-background border"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full" style={{ background: gold.metallic }} />
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.3em] mb-1" style={{ color: gold.light }}>
                      Save Your Build
                    </p>
                    <h3 className="text-lg font-light text-foreground">Get your private quote link</h3>
                  </div>
                  <button onClick={() => setShowEmailModal(false)} className="p-1 rounded-full hover:bg-foreground/10">
                    <X size={16} className="text-foreground/50" />
                  </button>
                </div>

                <form onSubmit={handleSendQuote} className="space-y-4">
                  <input
                    type="text"
                    placeholder="Your name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                  <input
                    type="email"
                    placeholder="Your email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />

                  <div className="bg-foreground/5 rounded-xl p-3">
                    <p className="text-[10px] text-foreground/40 mb-1">Quote Summary</p>
                    <div className="flex justify-between text-sm">
                      <span>{cart.length} items</span>
                      <span style={{ color: gold.light }}>KES {cartTotal.toLocaleString()}</span>
                    </div>
                    <p className="text-[9px] text-foreground/30 mt-2">✓ Private link sent to your email</p>
                    <p className="text-[9px] text-foreground/30">✓ Valid for 15 days</p>
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black disabled:opacity-50"
                    style={{ background: gold.metallic, boxShadow: `0 4px 16px ${gold.shadow}` }}
                  >
                    {sending ? (
                      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8 }} className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full" />
                    ) : (
                      <><Send size={12} /> Send Quote & Get Private Link</>
                    )}
                  </button>
                </form>

                <p className="text-[9px] text-foreground/30 text-center mt-4">
                  We'll email you a private link to view, edit, or share your quote.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Modal */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl overflow-hidden bg-background border text-center"
              style={{ borderColor: gold.border }}
            >
              <div className="h-px w-full" style={{ background: gold.metallic }} />
              <div className="p-6">
                <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: gold.glow }}>
                  <CheckCircle2 size={32} style={{ color: gold.light }} />
                </div>
                <h3 className="text-xl font-light text-foreground mb-2">Quote Saved!</h3>
                <p className="text-sm text-foreground/60 mb-4">
                  We've sent your private quote link to <span className="text-foreground">{email}</span>
                </p>
                <div className="bg-foreground/5 rounded-xl p-3 mb-4">
                  <p className="text-[10px] text-foreground/40 mb-1">Your Private Link</p>
                  <p className="text-xs text-foreground/60 break-all">{savedQuoteLink}</p>
                </div>
                <button
                  onClick={resetAndClose}
                  className="w-full py-3 rounded-full text-[10px] uppercase tracking-widest font-bold text-black"
                  style={{ background: gold.metallic }}
                >
                  Continue Exploring
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}