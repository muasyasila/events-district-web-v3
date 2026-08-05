'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, X, Info } from 'lucide-react'

interface ItemWithImageProps {
  name: string
  quantity: number
  price: number
  category?: string
  imageUrl?: string
  description?: string
  basePrice?: number
  guestCount?: number
  isFixed?: boolean
}

// Default images by category for fallback
const defaultImages: Record<string, string> = {
  'Tents & Structures':
    'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  Furniture: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  'Decor & Lighting':
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  Florals: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  tents: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&h=300&fit=crop',
  furniture: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=400&h=300&fit=crop',
  decor: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=300&fit=crop',
  florals: 'https://images.unsplash.com/photo-1487700160041-babef9c3cb55?w=400&h=300&fit=crop',
  balloons: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  backdrops: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  dessert: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  tableware: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400&h=300&fit=crop',
  gear: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  comfort: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  dining: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400&h=300&fit=crop',
  signage: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
  entertainment:
    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
}

export function ItemWithImage({
  name,
  quantity,
  price,
  category = 'decor',
  imageUrl,
  description,
  basePrice,
  guestCount,
  isFixed = false,
}: ItemWithImageProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)
  const [tooltipPosition, setTooltipPosition] = useState<'top' | 'bottom'>('top')
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({})
  const [arrowStyle, setArrowStyle] = useState<React.CSSProperties>({})
  const iconRef = useRef<HTMLDivElement>(null)

  const imgSrc = imageUrl || defaultImages[category] || defaultImages['decor']
  const displayBasePrice = basePrice || (quantity > 0 ? price / quantity : 0)

  // ─── Determine tooltip text ────────────────────────────────────────────────
  let tooltipText = ''
  if (isFixed) {
    tooltipText = 'Only 1 needed per event'
  } else if (guestCount && guestCount > 0) {
    tooltipText = `Auto-calculated based on ${guestCount} guests`
  }

  const showTooltipInfo = tooltipText.length > 0

  // ─── Calculate tooltip position using fixed positioning ────────────────────
  const updateTooltipPosition = () => {
    if (iconRef.current) {
      const rect = iconRef.current.getBoundingClientRect()
      const spaceAbove = rect.top
      const spaceBelow = window.innerHeight - rect.bottom

      // Calculate if tooltip would fit above
      const tooltipHeight = 60 // Approximate tooltip height
      let position: 'top' | 'bottom' = 'top'
      let style: React.CSSProperties = {}
      let arrow: React.CSSProperties = {}

      if (spaceAbove < tooltipHeight && spaceBelow > tooltipHeight) {
        position = 'bottom'
        // Position tooltip centered above the icon
        style = {
          position: 'fixed',
          top: rect.bottom + 8,
          left: rect.left + rect.width / 2,
          transform: 'translateX(-50%)',
          zIndex: 9999,
          paddingLeft: '16px',
          paddingRight: '16px',
          paddingTop: '8px',
          paddingBottom: '8px',
        }
        // Arrow pointing up from bottom of tooltip
        arrow = {
          position: 'fixed',
          top: rect.bottom,
          left: rect.left + rect.width / 2,
          transform: 'translateX(-50%)',
          zIndex: 9999,
        }
      } else if (spaceAbove > tooltipHeight) {
        position = 'top'
        // Position tooltip centered below the icon
        style = {
          position: 'fixed',
          top: rect.top - 8,
          left: rect.left + rect.width / 2,
          transform: 'translateX(-50%) translateY(-100%)',
          zIndex: 9999,
          paddingLeft: '16px',
          paddingRight: '16px',
          paddingTop: '8px',
          paddingBottom: '8px',
        }
        // Arrow pointing down from top of tooltip
        arrow = {
          position: 'fixed',
          top: rect.top - 8,
          left: rect.left + rect.width / 2,
          transform: 'translateX(-50%)',
          zIndex: 9999,
        }
      } else {
        // Fallback: center on screen
        style = {
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          paddingLeft: '16px',
          paddingRight: '16px',
          paddingTop: '8px',
          paddingBottom: '8px',
        }
        arrow = {
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
        }
      }

      setTooltipPosition(position)
      setTooltipStyle(style)
      setArrowStyle(arrow)
    }
  }

  const handleMouseEnter = () => {
    updateTooltipPosition()
    setShowTooltip(true)
  }

  const handleMouseLeave = () => {
    setShowTooltip(false)
  }

  // ─── Update position on window resize ──────────────────────────────────────
  useEffect(() => {
    if (showTooltip) {
      updateTooltipPosition()
      window.addEventListener('resize', updateTooltipPosition)
      window.addEventListener('scroll', updateTooltipPosition)
      return () => {
        window.removeEventListener('resize', updateTooltipPosition)
        window.removeEventListener('scroll', updateTooltipPosition)
      }
    }
  }, [showTooltip])

  return (
    <>
      {/* Item row */}
      <div
        className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-foreground/5 transition-all duration-200 cursor-pointer border border-transparent hover:border-amber-500/20"
        onClick={() => setIsExpanded(true)}
      >
        {/* Left side: Thumbnail + Name + Price breakdown */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Thumbnail with hover effect */}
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

          <div className="flex-1 min-w-0">
            {/* Full item name - no truncation */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-foreground break-words">{name}</span>
            </div>

            {/* Price Breakdown - just the calculation without the total */}
            <div className="flex items-center gap-1 flex-wrap mt-0.5">
              <span className="text-[10px] text-foreground/50">
                {displayBasePrice.toLocaleString()} × {quantity}
              </span>
            </div>
          </div>
        </div>

        {/* Right side: Info Icon + Total Price */}
        <div className="text-right flex-shrink-0 ml-2 flex flex-col items-end">
          {/* ─── Info Icon with tooltip on hover ─── */}
          {showTooltipInfo && (
            <div
              ref={iconRef}
              className="relative inline-flex mb-0.5"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <Info
                size={12}
                className="text-foreground/40 cursor-help hover:text-foreground/70 transition-colors"
              />
              {showTooltip && (
                <>
                  {/* ─── Tooltip Bubble ─── */}
                  <div
                    className="px-4 py-2 rounded-lg text-xs bg-black/95 text-white shadow-xl max-w-[220px] text-center pointer-events-none"
                    style={tooltipStyle}
                  >
                    {tooltipText}
                  </div>
                  {/* ─── Arrow ─── */}
                  <div
                    className={`w-0 h-0 border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent pointer-events-none`}
                    style={{
                      ...arrowStyle,
                      borderBottomColor:
                        tooltipPosition === 'top' ? 'rgba(0,0,0,0.95)' : 'transparent',
                      borderTopColor:
                        tooltipPosition === 'bottom' ? 'rgba(0,0,0,0.95)' : 'transparent',
                      borderBottomWidth: tooltipPosition === 'top' ? '8px' : '0px',
                      borderTopWidth: tooltipPosition === 'bottom' ? '8px' : '0px',
                    }}
                  />
                </>
              )}
            </div>
          )}

          {/* Total Price - only one total on the right */}
          <span className="text-sm font-medium" style={{ color: 'var(--gold-light)' }}>
            {price.toLocaleString()}
          </span>
        </div>
      </div>

      {/* ─── ELEGANT COMPACT MODAL ─── */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] flex items-center justify-center p-3 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsExpanded(false)}
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.88, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.19, 1, 0.22, 1] }}
              className="w-full max-w-xs max-h-[85vh] flex flex-col bg-white dark:bg-gray-900 rounded-2xl overflow-hidden border shadow-2xl"
              style={{ borderColor: 'rgba(212,175,55,0.12)' }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* ─── Image - Square, matches admin-uploaded aspect ratio ─── */}
              <div className="relative w-full flex-shrink-0 overflow-hidden rounded-t-2xl">
                <div className="w-full aspect-square overflow-hidden">
                  <img src={imgSrc} alt={name} className="w-full h-full object-cover" />
                </div>

                {/* ─── Close Button ─── */}
                <button
                  onClick={() => setIsExpanded(false)}
                  className="absolute top-3 right-3 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center hover:bg-black/70 transition-colors border border-white/10"
                >
                  <X size={14} className="text-white" />
                </button>

                {/* ─── Badge ─── */}
                {showTooltipInfo && (
                  <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm rounded-full px-2.5 py-1 border border-white/5">
                    <span className="text-[8px] text-white/80 flex items-center gap-1.5 font-medium">
                      <Info size={9} className="text-amber-400" />
                      {isFixed ? 'Fixed' : 'Auto-calc'}
                    </span>
                  </div>
                )}
              </div>

              {/* ─── Content - Compact & Tidy (scrolls internally if it ever exceeds max-h) ─── */}
              <div className="px-3.5 pt-2.5 pb-3 space-y-2 overflow-y-auto min-h-0">
                {/* ─── Title ─── */}
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">
                  {name}
                </h3>

                {/* ─── Description ─── */}
                {description && (
                  <div className="space-y-1">
                    <span
                      className="text-[9px] font-semibold uppercase tracking-[0.15em]"
                      style={{ color: 'var(--gold-light)' }}
                    >
                      Description
                    </span>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                      {description}
                    </p>
                  </div>
                )}

                {/* ─── Pricing - Clean & Minimal ─── */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-2.5 space-y-1.5">
                  {/* Base Price */}
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                      Base
                    </span>
                    <span className="text-[11px] text-gray-700 dark:text-gray-300 font-medium">
                      KES {displayBasePrice.toLocaleString()}
                    </span>
                  </div>

                  {/* Quantity */}
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                      Qty
                    </span>
                    <span className="text-[11px] text-gray-700 dark:text-gray-300 font-medium">
                      × {quantity}
                    </span>
                  </div>

                  {/* Divider */}
                  <div className="border-t border-gray-200 dark:border-gray-700/50" />

                  {/* Total */}
                  <div className="flex justify-between items-center pt-0.5">
                    <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                      Total
                    </span>
                    <span
                      className="text-sm font-bold tracking-tight"
                      style={{ color: 'var(--gold-light)' }}
                    >
                      KES {price.toLocaleString()}
                    </span>
                  </div>

                  {/* Disclaimer - Compact */}
                  {showTooltipInfo && (
                    <div className="pt-1.5 border-t border-gray-200 dark:border-gray-700/50 flex items-start gap-1.5">
                      <Info
                        size={9}
                        className="text-gray-400 dark:text-gray-500 flex-shrink-0 mt-0.5"
                      />
                      <span className="text-[9px] text-gray-500 dark:text-gray-400 leading-snug">
                        {tooltipText}
                      </span>
                    </div>
                  )}
                </div>

                {/* ─── Close Action ─── */}
                <div className="pt-1 flex justify-center border-t border-gray-100 dark:border-gray-800/80">
                  <button
                    onClick={() => setIsExpanded(false)}
                    className="mt-1 px-6 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors duration-200"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
