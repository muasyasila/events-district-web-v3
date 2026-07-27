'use client'

import { CalendarClock } from 'lucide-react'
import { ComingSoon } from '@/components/admin/ComingSoon'

export default function AdminBookingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-light text-foreground">Bookings</h1>
        <p className="text-foreground/40 text-sm mt-1">Manage event bookings and scheduling</p>
      </div>
      <ComingSoon
        icon={CalendarClock}
        title="Bookings management is on the way"
        description="Track event dates, assign staff, and manage scheduling — right from here."
      />
    </div>
  )
}
