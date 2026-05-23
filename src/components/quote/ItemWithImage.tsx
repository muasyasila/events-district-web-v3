'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, X } from 'lucide-react'

interface ItemWithImageProps {
  name: string
  quantity: number
  price: number
  category?: string
  imageUrl?: string
}

// Default images by category for fallback
const defaultImages: Record<string, string> = {
  'Tents & Structures': 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  'Furniture': 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  'Decor & Lighting': 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  'Florals': 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  'tents': 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  'furniture': 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  'decor': 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  'florals': 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  'balloons': 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'backdrops': 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'dessert': 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'tableware': 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  'gear': 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  'comfort': 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  'dining': 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  'signage': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
  'entertainment': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
}

export function ItemWithImage({ name, quantity, price, category = 'decor', imageUrl }: ItemWithImageProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  
  const imgSrc = imageUrl || defaultImages[category] || defaultImages['decor']
  
  return (
    <>
      {/* Item row */}
      <div className="flex items-center justify-between py-2 cursor-pointer" onClick={() => setIsExpanded(true)}>
        <div className="flex items-center gap-3 flex-1">
          {/* Thumbnail with hover effect using JavaScript state */}
          <div 
            className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            <img 
              src={imgSrc} 
              alt={name} 
              className="w-full h-full object-cover transition-transform duration-300"
              style={{ transform: isHovered ? 'scale(1.1)' : 'scale(1)' }}
            />
            <div 
              className="absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300"
              style={{ opacity: isHovered ? 1 : 0 }}
            >
              <Eye size={12} className="text-white" />
            </div>
          </div>
          
          <div>
            <span className="text-sm text-foreground">{name}</span>
            <span className="text-xs text-foreground/40 ml-2">× {quantity}</span>
          </div>
        </div>
        
        <div className="text-right">
          <span className="text-sm font-medium" style={{ color: 'var(--gold-light)' }}>
            KES {price.toLocaleString()}
          </span>
        </div>
      </div>
      
      {/* Expandable modal on click */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsExpanded(false)}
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
                <img src={imgSrc} alt={name} className="w-full h-80 object-cover" />
                <button
                  onClick={() => setIsExpanded(false)}
                  className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/50 flex items-center justify-center hover:bg-black/70 transition-colors"
                >
                  <X size={16} className="text-white" />
                </button>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-light mb-2">{name}</h3>
                <p className="text-foreground/60 text-sm mb-2">
                  Quantity: {quantity}
                </p>
                <p className="text-lg font-medium" style={{ color: 'var(--gold-light)' }}>
                  Total: KES {price.toLocaleString()}
                </p>
                <button
                  onClick={() => setIsExpanded(false)}
                  className="mt-4 w-full py-2 rounded-full text-sm border border-foreground/20 text-foreground/60 hover:text-foreground transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}