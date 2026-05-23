'use client'

import { useState, useEffect } from 'react'
import { getAvailableSpots, getCurrentMonth } from '@/lib/urgency'

interface ScarcityBadgeProps {
  tier?: 'essential' | 'signature' | 'luxury'
  className?: string
}

export function ScarcityBadge({ tier = 'signature', className = '' }: ScarcityBadgeProps) {
  const [spots, setSpots] = useState<{ spots: number; isLimited: boolean } | null>(null)
  
  useEffect(() => {
    setSpots(getAvailableSpots())
    
    const interval = setInterval(() => {
      setSpots(getAvailableSpots())
    }, 60000) // Update every minute
    
    return () => clearInterval(interval)
  }, [])
  
  if (!spots) return null
  
  // Only show for Signature and Luxury (most popular)
  if (tier === 'essential') return null
  
  // Don't show if not limited
  if (!spots.isLimited && tier === 'signature') return null
  
  const getBadgeStyle = () => {
    if (spots.spots <= 2) return 'bg-black/80 text-white animate-pulse'
    if (spots.spots <= 5) return 'bg-black/70 text-white'
    return 'bg-black/60 text-white'
  }
  
  return (
    <div className={`mt-2 mb-2 ${className}`}>
      <div className="relative inline-block">
        {spots.spots <= 2 && (
          <div className="absolute inset-0 animate-ping rounded-full bg-black/40 w-full h-full" />
        )}
        <span className={`relative text-[9px] px-2 py-1 rounded-full font-bold ${getBadgeStyle()}`}>
          {spots.spots <= 1 ? 'Last spot available!' : `Only ${spots.spots} spots left this month`}
        </span>
      </div>
    </div>
  )
}