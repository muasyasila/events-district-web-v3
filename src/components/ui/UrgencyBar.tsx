'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Users, Flame, Clock, TrendingUp } from 'lucide-react'
import { getUrgencyData, getRecentBookings } from '@/lib/urgency'

export function UrgencyBar() {
  const [urgencyData, setUrgencyData] = useState<any>(null)
  const [currentBookingIndex, setCurrentBookingIndex] = useState(0)
  
  useEffect(() => {
    // Initial load
    setUrgencyData(getUrgencyData())
    
    // Update every 30 seconds (real-time feel)
    const interval = setInterval(() => {
      setUrgencyData(getUrgencyData())
    }, 30000)
    
    return () => clearInterval(interval)
  }, [])
  
  // Rotate recent bookings every 5 seconds
  useEffect(() => {
    const bookings = getRecentBookings(3)
    if (bookings.length <= 1) return
    
    const interval = setInterval(() => {
      setCurrentBookingIndex(prev => (prev + 1) % bookings.length)
    }, 5000)
    
    return () => clearInterval(interval)
  }, [])
  
  if (!urgencyData) return null
  
  const recentBookingsList = getRecentBookings(3)
  const currentBooking = recentBookingsList[currentBookingIndex]
  
  return (
    <div className="w-full bg-gradient-to-r from-amber-500/5 via-amber-500/10 to-amber-500/5 border-y border-amber-500/20 py-2">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 text-[10px] md:text-[11px]">
          
          {/* Live indicator */}
          <div className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground/50 uppercase tracking-wider">Live</span>
          </div>
          
          {/* Active users */}
          <div className="flex items-center gap-1.5">
            <Users size={10} className="text-amber-500" />
            <span className="text-foreground/70">{urgencyData.getViewingMessage()}</span>
          </div>
          
          {/* Available spots */}
          <div className="flex items-center gap-1.5">
            <Clock size={10} className="text-amber-500" />
            <span className={`${urgencyData.isLimited ? 'text-amber-500 font-medium' : 'text-foreground/70'}`}>
              {urgencyData.getSpotsMessage()}
            </span>
          </div>
          
          {/* Recent booking ticker */}
          <AnimatePresence mode="wait">
            {currentBooking && (
              <motion.div
                key={currentBookingIndex}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="flex items-center gap-1.5"
              >
                <Flame size={10} className="text-amber-500" />
                <span className="text-foreground/70">
                  {currentBooking.package} package booked • {currentBooking.location} • {currentBooking.minutesAgo} min ago
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Urgency message (rotates based on time) */}
          <div className="hidden md:flex items-center gap-1.5">
            <TrendingUp size={10} className="text-amber-500" />
            <span className="text-foreground/50">{urgencyData.urgencyMessage}</span>
          </div>
        </div>
      </div>
    </div>
  )
}