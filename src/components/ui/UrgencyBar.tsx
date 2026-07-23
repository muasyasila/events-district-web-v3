// src/components/ui/UrgencyBar.tsx

 {/* ───/'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Flame, Clock, TrendingUp, Calendar } from 'lucide-react'
import { getUrgencyData } from '@/lib/urgency'

export function UrgencyBar() {
  const [data, setData] = useState<any>(null)
  const [bookingIndex, setBookingIndex] = useState(0)
  
  useEffect(() => {
    const updateData = () => {
      const newData = getUrgencyData()
      console.log('📊 Urgency Data:', newData)
      setData(newData)
    }
    
    updateData()
    
    const interval = setInterval(updateData, 15000)
    
    return () => clearInterval(interval)
  }, [])
  
  useEffect(() => {
    if (!data?.bookings || data.bookings.length <= 1) return
    
    const interval = setInterval(() => {
      setBookingIndex(prev => (prev + 1) % data.bookings.length)
    }, 8000)
    
    return () => clearInterval(interval)
  }, [data])
  
  if (!data) {
    return (
      <div className="w-full py-2">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="flex items-center justify-center gap-2 text-[10px] text-foreground/30">
            <span className="animate-pulse">●</span>
            Loading activity...
          </div>
        </div>
      </div>
    )
  }
  
  const now = new Date()
  const hour = now.getHours()
  const isBusinessHours = (hour >= 8 && hour <= 20) || (hour >= 9 && hour <= 18)
  
  if (!data.hasActivity && !isBusinessHours) {
    return null
  }
  
  const currentBooking = data.bookings?.length > 0 
    ? data.bookings[bookingIndex % data.bookings.length] 
    : null
  
  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes} min ago`
    const hours = Math.floor(minutes / 60)
    if (hours === 1) return '1 hour ago'
    return `${hours} hours ago`
  }
  
  const getTimeGreeting = () => {
    const h = new Date().getHours()
    if (h >= 6 && h < 12) return '🌅 Morning'
    if (h >= 12 && h < 17) return '☀️ Afternoon'
    if (h >= 17 && h < 20) return '🌆 Evening'
    if (h >= 20 && h < 23) return '🌙 Night'
    return '🌙 Late night'
  }
  
  return (
    <div className="w-full bg-gradient-to-r from-amber-500/5 via-amber-500/10 to-amber-500/5 border-y border-amber-500/20 py-2">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 text-[10px] md:text-[11px]">
          

 ─── */}




          {/* ─── Live indicator 
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground/50 uppercase tracking-wider">Live</span>
          </div>

          ─── */}
          
          {/* ─── Active users
          {data.activeBuilders > 0 ? (
            <div className="flex items-center gap-1.5">
              <Users size={10} className="text-amber-500" />
              <span className="text-foreground/70">
                {data.getViewingMessage()}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Users size={10} className="text-foreground/30" />
              <span className="text-foreground/40">
                {getTimeGreeting()} - quiet time
              </span>
            </div>
          )}


           ─── */}
          
          {/* ─── Available spots with bookings count 
          <div className="flex items-center gap-1.5">
            <Calendar size={10} className={data.isLimited ? 'text-amber-500' : 'text-foreground/40'} />
            <span className={data.isLimited ? 'text-amber-500 font-medium' : 'text-foreground/60'}>
              {data.getSpotsMessage()}
            </span>
          </div>

          ─── */}
          
          {/* ─── Recent booking
          {currentBooking ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={bookingIndex}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="flex items-center gap-1.5"
              >
                <Flame size={10} className="text-amber-500" />
                <span className="text-foreground/70">
                  {currentBooking.package} booked • {currentBooking.location} • {formatTime(currentBooking.minutesAgo)}
                </span>
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="flex items-center gap-1.5">
              <Flame size={10} className="text-foreground/30" />
              <span className="text-foreground/40">
                No recent bookings
              </span>
            </div>
          )}
             ─── */}
          
          {/* ─── Time-based message
          <div className="hidden md:flex items-center gap-1.5">
            <TrendingUp size={10} className="text-foreground/30" />
            <span className="text-foreground/40">
              {new Date().getHours() >= 9 && new Date().getHours() < 12 && 'Morning planning'}
              {new Date().getHours() >= 12 && new Date().getHours() < 17 && 'Afternoon browsing'}
              {new Date().getHours() >= 17 && new Date().getHours() < 20 && 'Evening planning'}
              {new Date().getHours() >= 20 && new Date().getHours() < 23 && 'Late night browsing'}
              {new Date().getHours() >= 23 || new Date().getHours() < 6 && 'Offline - back soon!'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}  ─── */}

// src/components/ui/UrgencyBar.tsx

'use client'

// ─── Temporarily disabled - will be re-enabled with real data ──────────────
export function UrgencyBar() {
  // Return null to hide the urgency bar completely
  return null
}