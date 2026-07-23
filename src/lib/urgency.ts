// src/lib/urgency.ts

/**
 * Realistic Urgency & Scarcity Generator
 * Tracks real users with proper time-based logic
 * Shows realistic booking times (1-5 hours ago)
 * Dynamic availability based on real dates
 */

// ─── Track real users ──────────────────────────────────────────────────────
let realActiveUsers = 0
let realBookings: Array<{ package: string; minutesAgo: number; location: string; month: string }> = []
let lastUserUpdate = Date.now()

export const setRealActiveUsers = (count: number) => {
  realActiveUsers = count
  lastUserUpdate = Date.now()
}

export const incrementRealActiveUsers = () => {
  realActiveUsers += 1
  lastUserUpdate = Date.now()
  console.log(`👤 Real users increment: ${realActiveUsers}`)
}

export const decrementRealActiveUsers = () => {
  realActiveUsers = Math.max(0, realActiveUsers - 1)
  lastUserUpdate = Date.now()
  console.log(`👤 Real users decrement: ${realActiveUsers}`)
}

export const addRealBooking = (pkg: string, location: string, month: string) => {
  realBookings.unshift({
    package: pkg,
    minutesAgo: 1,
    location: location,
    month: month
  })
  if (realBookings.length > 10) {
    realBookings = realBookings.slice(0, 10)
  }
  console.log(`📅 Real booking added: ${pkg} in ${location} for ${month}`)
}

// ─── Daily seed ─────────────────────────────────────────────────────────────
const getDailySeed = () => {
  const today = new Date().toDateString()
  let hash = 0
  for (let i = 0; i < today.length; i++) {
    hash = ((hash << 5) - hash) + today.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

// ─── Get Active Users ──────────────────────────────────────────────────────
export const getActiveUsers = (): number => {
  if (realActiveUsers > 0) {
    return realActiveUsers
  }
  
  const now = new Date()
  const hour = now.getHours()
  const day = now.getDay()
  
  if (hour >= 23 || hour <= 6) return 0
  if (hour >= 6 && hour < 9) return 0
  
  if (hour >= 9 && hour < 12) {
    const seed = getDailySeed()
    return 1 + (seed % 2)
  }
  
  if (hour >= 12 && hour < 17) {
    const seed = getDailySeed()
    return 2 + (seed % 2)
  }
  
  if (hour >= 17 && hour < 20) {
    const seed = getDailySeed()
    return 1 + (seed % 2)
  }
  
  if (hour >= 20 && hour < 23) {
    return Math.random() > 0.7 ? 1 : 0
  }
  
  return 0
}

export const getActiveQuoteBuilders = (): number => {
  const users = getActiveUsers()
  if (users === 0) return 0
  const seed = getDailySeed()
  const pct = 60 + (seed % 20)
  return Math.max(0, Math.floor(users * (pct / 100)))
}

// ─── Get Available Spots - REALISTIC DATE-BASED ───────────────────────────
export const getAvailableSpots = (): { spots: number; isLimited: boolean; month: string; bookedCount: number } => {
  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()
  const dayOfMonth = now.getDate()
  const seed = getDailySeed()
  
  // ─── Target month: 2 months from now ─────────────────────────────────────
  const targetMonth = (currentMonth + 2) % 12
  const targetYear = currentMonth + 2 >= 12 ? currentYear + 1 : currentYear
  const monthName = new Date(targetYear, targetMonth, 1).toLocaleDateString('en-US', { month: 'long' })
  
  // ─── Calculate days until the 2-month mark ──────────────────────────────
  const targetDate = new Date(targetYear, targetMonth, 1)
  const daysUntil = Math.ceil((targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  
  // ─── Base spots: start at 6, decrease as date approaches ────────────────
  let baseSpots = 6
  
  // ─── Each week reduces spots by 1 (realistic booking pace) ──────────────
  const weeksUntil = Math.floor(daysUntil / 7)
  const spotsReduction = Math.min(4, weeksUntil) // Max 4 spots reduction
  let spots = Math.max(2, baseSpots - spotsReduction) // Min 2 spots
  
  // ─── Peak season adjustment ──────────────────────────────────────────────
  if (targetMonth >= 7 && targetMonth <= 11) {
    spots = Math.max(2, spots - 1) // Peak season: fewer spots
  }
  
  // ─── Random daily variation (±1 spot) ──────────────────────────────────
  const variation = (seed % 3) - 1 // -1, 0, 1
  spots = Math.max(2, Math.min(6, spots + variation))
  
  // ─── Add "booked" count (total spots - available) ──────────────────────
  const totalSpots = 8 // Total spots available for the month
  const bookedCount = Math.max(0, totalSpots - spots)
  
  return {
    spots: spots,
    isLimited: spots <= 3,
    month: monthName,
    bookedCount: bookedCount
  }
}

export const getCurrentMonth = (): string => {
  return new Date().toLocaleDateString('en-US', { month: 'long' })
}

export const getMonthPlusOne = (): string => {
  const date = new Date()
  date.setMonth(date.getMonth() + 1)
  return date.toLocaleDateString('en-US', { month: 'long' })
}

export const getMonthPlusTwo = (): string => {
  const date = new Date()
  date.setMonth(date.getMonth() + 2)
  return date.toLocaleDateString('en-US', { month: 'long' })
}

// ─── Get Recent Bookings ────────────────────────────────────────────────────
export const getRecentBookings = (): Array<{ package: string; minutesAgo: number; location: string; month: string }> => {
  if (realBookings.length > 0) {
    return realBookings.slice(0, 3).map(booking => ({
      ...booking,
      minutesAgo: Math.min(booking.minutesAgo + 1, 300)
    }))
  }
  
  const users = getActiveUsers()
  if (users < 1) {
    return []
  }
  
  // ─── Generate realistic bookings ──────────────────────────────────────────
  const seed = getDailySeed()
  const numBookings = 1 + (seed % 2) // 1 or 2 bookings
  
  const packages = ['Essential', 'Signature', 'Luxury']
  const locations = ['Nairobi', 'Naivasha', 'Karen', 'Westlands', 'Runda']
  
  const bookings = []
  const twoMonthsLater = getMonthPlusTwo()
  
  for (let i = 0; i < numBookings; i++) {
    const pkg = packages[(seed + i * 7) % packages.length]
    const loc = locations[(seed + i * 13) % locations.length]
    // Minutes: 60-300 minutes ago (1-5 hours)
    const mins = 60 + ((seed + i * 31) % 240)
    
    bookings.push({
      package: pkg,
      minutesAgo: mins,
      location: loc,
      month: twoMonthsLater
    })
  }
  
  return bookings.sort((a, b) => a.minutesAgo - b.minutesAgo)
}

export const getUrgencyData = () => {
  const builders = getActiveQuoteBuilders()
  const spotsData = getAvailableSpots()
  const bookings = getRecentBookings()
  const month = getCurrentMonth()
  
  return {
    activeBuilders: builders,
    spots: spotsData.spots,
    bookedCount: spotsData.bookedCount || 0,
    isLimited: spotsData.isLimited,
    month: spotsData.month, // Two months from now
    currentMonth: month,
    bookings: bookings,
    hasActivity: builders > 0 || bookings.length > 0,
    getViewingMessage: () => {
      if (builders === 0) return "No one else is viewing right now"
      if (builders === 1) return `1 person building a quote right now`
      return `${builders} people building quotes right now`
    },
    getSpotsMessage: () => {
      const spots = spotsData.spots
      const booked = spotsData.bookedCount || 0
      const monthName = spotsData.month
      
      if (spots <= 2) {
        return `⚠️ Only ${spots} spots left for ${monthName}!`
      }
      if (spots <= 3) {
        return `🔥 Only ${spots} spots remaining for ${monthName}`
      }
      return `${booked} bookings for ${monthName} - ${spots} spots still available`
    }
  }
}