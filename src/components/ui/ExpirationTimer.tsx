'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle, Flame } from 'lucide-react'

interface ExpirationTimerProps {
  expiresAt: string | Date
  onExpire?: () => void
  className?: string
}

function calculateTimeLeft(expiresAt: string | Date, now = new Date()) {
  const expiry = new Date(expiresAt)
  const diff = expiry.getTime() - now.getTime()

  if (diff <= 0) {
    return null
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
  }
}

export function ExpirationTimer({ expiresAt, onExpire, className = '' }: ExpirationTimerProps) {
  const [now, setNow] = useState(() => Date.now())
  const timeLeft = calculateTimeLeft(expiresAt, new Date(now))
  const isExpired = timeLeft === null

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now())
    }, 60000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (isExpired) {
      onExpire?.()
    }
  }, [isExpired, onExpire])

  if (isExpired) {
    return (
      <div className={`text-xs text-red-500 ${className}`}>
        Quote expired. Contact us for updated pricing.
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
    if (timeLeft.days <= 2) return { text: 'Expiring soon!', Icon: AlertTriangle }
    if (timeLeft.days <= 7) return { text: 'Limited time remaining', Icon: Flame }
    return { text: 'Valid for', Icon: CheckCircle }
  }
  const urgencyMessage = getUrgencyMessage()
  const UrgencyIcon = urgencyMessage.Icon

  return (
    <div className={`flex items-center gap-2 text-xs ${getUrgencyColor()} ${className}`}>
      <span className="inline-flex items-center gap-1">
        <UrgencyIcon size={13} aria-hidden="true" />
        {urgencyMessage.text}
      </span>
      <span className="font-mono font-medium">
        {timeLeft.days > 0 && `${timeLeft.days}d `}
        {timeLeft.hours > 0 && `${timeLeft.hours}h `}
        {timeLeft.days === 0 && timeLeft.hours === 0 && `${timeLeft.minutes}m`}
        {timeLeft.days === 0 && timeLeft.hours === 0 && timeLeft.minutes === 0 && 'expiring today'}
      </span>
    </div>
  )
}
