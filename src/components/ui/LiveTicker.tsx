// src/components/ui/LiveTicker.tsx

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Clock, Flame, Users } from 'lucide-react'
import {
  getActiveQuoteBuilders,
  getAvailableSpots,
  getCurrentMonth,
  getMonthPlusOne,
  getRecentBookings,
} from '@/lib/urgency'

type TickerMessage = {
  id: string
  type: 'viewing' | 'booking' | 'spots' | 'urgency'
  content: string
  icon: React.ReactNode
}

function generateMessages(): TickerMessage[] {
  const newMessages: TickerMessage[] = []
  const builders = getActiveQuoteBuilders()
  const spotsData = getAvailableSpots()
  const bookings = getRecentBookings()
  const currentMonth = getCurrentMonth()
  const nextMonth = getMonthPlusOne()

  if (builders > 0) {
    const viewingText =
      builders === 1
        ? '1 person building a quote right now'
        : `${builders} people building quotes right now`

    newMessages.push({
      id: 'viewing',
      type: 'viewing',
      content: viewingText,
      icon: <Users size={14} className="text-emerald-500" />,
    })
  }

  if (builders > 0) {
    let spotsText = `${spotsData.spots} spots available for ${currentMonth}`
    if (spotsData.spots <= 3) {
      spotsText = `⚠️ Only ${spotsData.spots} spots left for ${currentMonth}!`
    } else if (spotsData.spots <= 5) {
      spotsText = `🔥 Only ${spotsData.spots} spots remaining for ${currentMonth}`
    }

    newMessages.push({
      id: 'spots',
      type: 'spots',
      content: spotsText,
      icon: <Clock size={14} className="text-amber-500" />,
    })
  }

  bookings.forEach((booking, index) => {
    const monthDisplay = booking.month || nextMonth
    const minsText = booking.minutesAgo === 1 ? '1 min' : `${booking.minutesAgo} mins`

    newMessages.push({
      id: `booking-${index}`,
      type: 'booking',
      content: `${booking.package} booked for ${monthDisplay} • ${booking.location} • ${minsText} ago`,
      icon: <Flame size={14} className="text-amber-500" />,
    })
  })

  if (newMessages.length === 0) {
    const hour = new Date().getHours()
    let fallbackText = 'Start planning your dream event today'

    if (hour >= 22 || hour <= 6) {
      fallbackText = "We'll be back tomorrow. Check availability then."
    } else {
      fallbackText = 'Plan your event with confidence. Availability is good.'
    }

    newMessages.push({
      id: 'fallback',
      type: 'urgency',
      content: fallbackText,
      icon: <Clock size={14} className="text-amber-500/60" />,
    })
  }

  return newMessages
}

export function LiveTicker() {
  const [messages, setMessages] = useState<TickerMessage[]>(() => generateMessages())
  const [currentIndex, setCurrentIndex] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const refreshMessages = useCallback(() => {
    const nextMessages = generateMessages()
    setMessages(nextMessages)
    if (currentIndex >= nextMessages.length) {
      setCurrentIndex(0)
    }
  }, [currentIndex])

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      refreshMessages()
    }, 30000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [refreshMessages])

  useEffect(() => {
    if (messages.length <= 1) return

    const timer = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % messages.length
        if (next === 0) {
          refreshMessages()
        }
        return next
      })
    }, 5000)

    return () => clearInterval(timer)
  }, [messages.length, refreshMessages])

  if (messages.length === 0) {
    return null
  }

  const currentMessage = messages[currentIndex % messages.length]

  return (
    <div className="w-full bg-foreground/3 border-y border-foreground/8 py-2 md:py-2.5">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="flex items-center justify-center gap-3 md:gap-5">
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75 animate-ping" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[8px] font-bold uppercase tracking-[0.15em] text-emerald-500">
              Live
            </span>
          </div>

          <span className="w-px h-4 bg-foreground/10 flex-shrink-0" />

          <div className="flex-1 min-w-0 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentMessage.id + currentIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
                className="flex items-center justify-center gap-2.5 text-[10px] md:text-[11px]"
              >
                <span className="flex-shrink-0">{currentMessage.icon}</span>
                <span className="text-foreground/80 font-medium truncate">
                  {currentMessage.content}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          {messages.length > 1 && (
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {messages.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    idx === currentIndex % messages.length
                      ? 'w-4 bg-amber-500'
                      : 'w-1.5 bg-foreground/15'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
