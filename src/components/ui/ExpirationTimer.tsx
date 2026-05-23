'use client'

import { useState, useEffect } from 'react'

interface ExpirationTimerProps {
  expiresAt: string | Date
  onExpire?: () => void
  className?: string
}

export function ExpirationTimer({ expiresAt, onExpire, className = '' }: ExpirationTimerProps) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number } | null>(null)
  const [isExpired, setIsExpired] = useState(false)
  
  useEffect(() => {
    const calculateTimeLeft = () => {
      const expiry = new Date(expiresAt)
      const now = new Date()
      const diff = expiry.getTime() - now.getTime()
      
      if (diff <= 0) {
        setIsExpired(true)
        onExpire?.()
        return null
      }
      
      return {
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff % (86400000)) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000)
      }
    }
    
    setTimeLeft(calculateTimeLeft())
    
    const interval = setInterval(() => {
      const newTimeLeft = calculateTimeLeft()
      setTimeLeft(newTimeLeft)
    }, 60000) // Update every minute
    
    return () => clearInterval(interval)
  }, [expiresAt, onExpire])
  
  if (isExpired) {
    return (
      <div className={`text-xs text-red-500 ${className}`}>
        Quote expired — contact us for updated pricing
      </div>
    )
  }
  
  if (!timeLeft) return null
  
  // Different urgency levels based on days left
  const getUrgencyColor = () => {
    if (timeLeft.days <= 2) return 'text-red-500'
    if (timeLeft.days <= 7) return 'text-orange-500'
    return 'text-amber-500'
  }
  
  const getUrgencyMessage = () => {
    if (timeLeft.days <= 2) return '⚠️ Expiring soon!'
    if (timeLeft.days <= 7) return '🔥 Limited time remaining'
    return '✓ Valid for'
  }
  
  return (
    <div className={`flex items-center gap-2 text-xs ${getUrgencyColor()} ${className}`}>
      <span>{getUrgencyMessage()}</span>
      <span className="font-mono font-medium">
        {timeLeft.days > 0 && `${timeLeft.days}d `}
        {timeLeft.hours > 0 && `${timeLeft.hours}h `}
        {timeLeft.days === 0 && timeLeft.hours === 0 && `${timeLeft.minutes}m`}
        {timeLeft.days === 0 && timeLeft.hours === 0 && timeLeft.minutes === 0 && 'expiring today'}
      </span>
    </div>
  )
}