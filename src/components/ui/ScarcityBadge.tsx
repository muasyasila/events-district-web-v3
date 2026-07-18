// src/components/ui/ScarcityBadge.tsx

'use client'

import { useState, useEffect } from 'react'
import { getAvailableSpots, getActiveQuoteBuilders } from '@/lib/urgency'

interface ScarcityBadgeProps {
  tier?: 'essential' | 'signature' | 'luxury'
  className?: string
}

export function ScarcityBadge({ tier = 'signature', className = '' }: ScarcityBadgeProps) {
  const [spots, setSpots] = useState<{ spots: number; isLimited: boolean } | null>(null)
  const [activeBuilders, setActiveBuilders] = useState(0)
  
  useEffect(() => {
    setSpots(getAvailableSpots())
    setActiveBuilders(getActiveQuoteBuilders())
    
    const interval = setInterval(() => {
      setSpots(getAvailableSpots())
      setActiveBuilders(getActiveQuoteBuilders())
    }, 60000)
    
    return () => clearInterval(interval)
  }, [])
  
  if (!spots) return null
  if (tier === 'essential') return null
  if (activeBuilders < 2) return null
  if (!spots.isLimited && spots.spots > 7) return null
  
  return (
    <div className={`mt-2 mb-2 ${className}`}>
      <span className="text-[9px] px-2.5 py-1 rounded-full font-medium bg-amber-500/20 text-amber-600 border border-amber-500/30">
        {spots.spots <= 1 ? 'Last spot available!' : `Only ${spots.spots} spots left`}
      </span>
    </div>
  )
}