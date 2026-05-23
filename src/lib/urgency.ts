// src/lib/urgency.ts

/**
 * Dynamic Urgency & Scarcity Generator
 * Creates realistic, mathematically-sound urgency indicators
 * Never hardcoded - always calculated in real-time
 */

// Base seed for randomness (changes daily)
const getDailySeed = () => {
  const today = new Date().toDateString()
  let hash = 0
  for (let i = 0; i < today.length; i++) {
    hash = ((hash << 5) - hash) + today.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

// Pseudo-random but deterministic based on time
const getDeterministicRandom = (min: number, max: number, seed: number): number => {
  const random = ((seed * 9301 + 49297) % 233280) / 233280
  return Math.floor(min + random * (max - min + 1))
}

/**
 * Get current active users on the site (simulated)
 * Based on:
 * - Time of day (peak hours vs off-hours)
 * - Day of week (weekends busier)
 * - Month/season (wedding season vs off-season)
 */
export const getActiveUsers = (): number => {
  const now = new Date()
  const hour = now.getHours()
  const day = now.getDay() // 0 = Sunday, 6 = Saturday
  const month = now.getMonth() // 0 = January
  
  // Base users (minimum 2-5 users)
  let baseUsers = 3
  
  // Time of day multiplier
  // Peak hours: 10am-2pm and 6pm-9pm
  const isPeakHour = (hour >= 10 && hour <= 14) || (hour >= 18 && hour <= 21)
  const isMidDay = hour >= 15 && hour <= 17
  const isLateNight = hour >= 22 || hour <= 7
  
  if (isPeakHour) baseUsers += 4
  else if (isMidDay) baseUsers += 2
  else if (isLateNight) baseUsers -= 1
  
  // Weekend multiplier
  if (day === 0 || day === 6) baseUsers += 3
  
  // Wedding season (August-December in Kenya is peak)
  const isWeddingSeason = month >= 7 && month <= 11 // August to December
  if (isWeddingSeason) baseUsers += 4
  
  // Ensure minimum 2, maximum 25
  return Math.min(25, Math.max(2, baseUsers))
}

/**
 * Get current quote count (simulated)
 * Users currently building quotes
 */
export const getActiveQuoteBuilders = (): number => {
  const activeUsers = getActiveUsers()
  // 60-80% of active users are building quotes
  const seed = getDailySeed()
  const percentage = 60 + (seed % 20)
  return Math.floor(activeUsers * (percentage / 100))
}

/**
 * Get available spots for a given month
 * Based on:
 * - Month (peak months have fewer spots)
 * - Day proximity (closer dates have fewer spots)
 * - Random variation
 */
export const getAvailableSpots = (targetMonth?: number): { spots: number; isLimited: boolean } => {
  const now = new Date()
  const currentMonth = now.getMonth()
  const target = targetMonth !== undefined ? targetMonth : currentMonth
  const seed = getDailySeed()
  
  // Base spots (peak season has fewer)
  const isPeakMonth = target >= 7 && target <= 11 // August-December
  let baseSpots = isPeakMonth ? 8 : 15
  
  // If target is current month, fewer spots available
  if (target === currentMonth) {
    // Day of month affects availability
    const dayOfMonth = now.getDate()
    if (dayOfMonth > 20) baseSpots = Math.max(1, baseSpots - 5)
    else if (dayOfMonth > 10) baseSpots = Math.max(2, baseSpots - 2)
  }
  
  // Random daily variation (±2 spots)
  const variation = (seed % 5) - 2
  let spots = baseSpots + variation
  
  // Ensure reasonable range
  spots = Math.min(20, Math.max(1, spots))
  
  return {
    spots,
    isLimited: spots <= 5
  }
}

/**
 * Get current month name
 */
export const getCurrentMonth = (): string => {
  return new Date().toLocaleDateString('en-US', { month: 'long' })
}

/**
 * Get next month name
 */
export const getNextMonth = (): string => {
  const date = new Date()
  date.setMonth(date.getMonth() + 1)
  return date.toLocaleDateString('en-US', { month: 'long' })
}

/**
 * Get month name by index
 */
export const getMonthName = (monthIndex: number): string => {
  const date = new Date()
  date.setMonth(monthIndex)
  return date.toLocaleDateString('en-US', { month: 'long' })
}

/**
 * Get live booking activity (simulated)
 * Creates realistic recent booking notifications
 */
export const getRecentBookings = (count: number = 3): Array<{ package: string, minutesAgo: number, location: string }> => {
  const packages = ['Essential', 'Signature', 'Luxury', 'Birthday', 'Graduation', 'Picnic']
  const locations = ['Nairobi', 'Mombasa', 'Kisumu', 'Naivasha', 'Nakuru', 'Karen', 'Westlands']
  const seed = getDailySeed()
  
  const bookings = []
  for (let i = 0; i < count; i++) {
    const packageSeed = (seed + i * 127) % packages.length
    const locationSeed = (seed + i * 313) % locations.length
    const minutesSeed = (seed + i * 791) % 60
    
    bookings.push({
      package: packages[packageSeed],
      minutesAgo: Math.max(1, minutesSeed % 45),
      location: locations[locationSeed]
    })
  }
  return bookings.sort((a, b) => a.minutesAgo - b.minutesAgo)
}

/**
 * Get urgency message based on time of day
 */
export const getUrgencyMessage = (): string => {
  const hour = new Date().getHours()
  
  if (hour >= 22 || hour <= 6) return "Limited slots available for morning consultations"
  if (hour >= 18 && hour < 22) return "Evening slots filling fast — book now"
  if (hour >= 12 && hour < 14) return "Lunch break browsing? Secure your spot before they're gone"
  if (hour >= 9 && hour < 12) return "Morning rush — 5 couples viewing packages right now"
  return "Peak hours — prices locked at consultation"
}

/**
 * Get combined urgency data for UI
 */
export const getUrgencyData = () => {
  const activeBuilders = getActiveQuoteBuilders()
  const monthSpots = getAvailableSpots()
  const recentBookings = getRecentBookings(3)
  const currentMonth = getCurrentMonth()
  const nextMonth = getNextMonth()
  
  return {
    activeBuilders,
    monthSpots: monthSpots.spots,
    isLimited: monthSpots.isLimited,
    currentMonth,
    nextMonth,
    recentBookings,
    urgencyMessage: getUrgencyMessage(),
    shouldShowScarcity: activeBuilders >= 3 || monthSpots.spots <= 5,
    // For "only X left" message
    getSpotsMessage: () => {
      if (monthSpots.spots <= 3) return `⚠️ Only ${monthSpots.spots} spots left for ${currentMonth}!`
      if (monthSpots.spots <= 5) return `🔥 Only ${monthSpots.spots} spots remaining for ${currentMonth}`
      return `📅 ${monthSpots.spots} spots available for ${currentMonth}`
    },
    // For "X people viewing" message
    getViewingMessage: () => {
      if (activeBuilders === 1) return `1 person building a quote right now`
      return `${activeBuilders} people building quotes right now`
    }
  }
}