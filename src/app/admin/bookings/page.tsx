'use client'

import { useEffect, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Loader2,
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useGold } from '@/hooks/useGold'
import type { CartItem } from '@/types/quote'

type BookingStatus =
  'lead' | 'date_hold' | 'confirmed' | 'in_preparation' | 'completed' | 'cancelled'
type ViewMode = 'list' | 'calendar'

interface QuoteCandidate {
  id: number
  token?: string | null
  customer_name: string | null
  customer_email: string
  customer_phone: string | null
  service_id: number | null
  guest_count: number
  total_price: number
  items_snapshot: CartItem[] | null
  created_at: string
}

interface Booking {
  id: number
  booking_reference: string
  source_quote_id: number
  source_quote_token: string | null
  status: BookingStatus
  event_type: string
  customer_name: string
  customer_email: string
  customer_phone: string | null
  guest_count: number
  quoted_total: number
  currency: string
  quote_snapshot: { items?: CartItem[] }
  event_date: string | null
  start_time: string | null
  end_time: string | null
  timezone: string
  venue_name: string | null
  venue_address: string | null
  venue_map_url: string | null
  access_notes: string | null
  setup_notes: string | null
  internal_notes: string | null
  conflict_acknowledged: boolean
  created_at: string
  updated_at: string
}

interface StatusHistoryEntry {
  id: number
  from_status: BookingStatus | null
  to_status: BookingStatus
  note: string | null
  created_at: string
}

const statuses: Array<{ value: BookingStatus; label: string }> = [
  { value: 'lead', label: 'Lead' },
  { value: 'date_hold', label: 'Date Hold' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'in_preparation', label: 'In Preparation' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const serviceNames: Record<number, string> = {
  1: 'Wedding',
  2: 'Birthday',
  3: 'Graduation',
  4: 'Picnic',
}

function formatStatus(status: BookingStatus) {
  return statuses.find((item) => item.value === status)?.label ?? status
}

function formatDate(value: string | null) {
  if (!value) return 'Date not set'
  return new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium' }).format(
    new Date(`${value}T12:00:00`)
  )
}

function formatCurrency(value: number, currency = 'KES') {
  return `${currency} ${value.toLocaleString('en-KE')}`
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat('en-KE', { month: 'long', year: 'numeric' }).format(date)
}

function toDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getMonthDays(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const start = new Date(first)
  start.setDate(first.getDate() - first.getDay())
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return day
  })
}

export default function AdminBookingsPage() {
  const gold = useGold()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [quotes, setQuotes] = useState<QuoteCandidate[]>([])
  const [history, setHistory] = useState<StatusHistoryEntry[]>([])
  const [selected, setSelected] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [month, setMonth] = useState(() => new Date())
  const [showQuotePicker, setShowQuotePicker] = useState(false)
  const [conflictMessage, setConflictMessage] = useState<string | null>(null)

  async function loadData() {
    setLoading(true)
    const [bookingResult, quoteResult] = await Promise.all([
      supabase.from('bookings').select('*').order('event_date', { ascending: true }),
      supabase
        .from('quotes')
        .select(
          'id, token, customer_name, customer_email, customer_phone, service_id, guest_count, total_price, items_snapshot, created_at'
        )
        .order('created_at', { ascending: false }),
    ])
    if (bookingResult.error || quoteResult.error) {
      toast.error('Unable to load bookings. Apply the bookings database migration first.')
      setLoading(false)
      return
    }
    setBookings((bookingResult.data ?? []) as Booking[])
    setQuotes((quoteResult.data ?? []) as QuoteCandidate[])
    setLoading(false)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- authenticated admin data load
    loadData()
  }, [])

  useEffect(() => {
    const focus = Number(new URLSearchParams(window.location.search).get('focus'))
    if (!Number.isFinite(focus)) return
    const booking = bookings.find((item) => item.id === focus)
    if (booking) openBooking(booking)
  }, [bookings])

  async function openBooking(booking: Booking) {
    setSelected(booking)
    const { data, error } = await supabase
      .from('booking_status_history')
      .select('id, from_status, to_status, note, created_at')
      .eq('booking_id', booking.id)
      .order('created_at', { ascending: false })
    if (error) {
      toast.error('Unable to load booking history')
      return
    }
    setHistory((data ?? []) as StatusHistoryEntry[])
  }

  async function convertQuote(quote: QuoteCandidate) {
    setSaving(true)
    const { data, error } = await supabase
      .from('bookings')
      .insert({
        source_quote_id: quote.id,
        source_quote_token: quote.token ?? null,
        event_type: serviceNames[quote.service_id ?? 0] ?? 'Event',
        customer_name: quote.customer_name || 'Unnamed client',
        customer_email: quote.customer_email,
        customer_phone: quote.customer_phone,
        guest_count: quote.guest_count,
        quoted_total: quote.total_price,
        quote_snapshot: { items: quote.items_snapshot ?? [] },
      })
      .select('*')
      .single()
    setSaving(false)
    if (error || !data) {
      toast.error(
        error?.code === '23505'
          ? 'This quote has already been converted.'
          : 'Unable to create booking'
      )
      return
    }
    toast.success('Booking created from quote')
    setShowQuotePicker(false)
    await loadData()
    await openBooking(data as Booking)
  }

  function getConflicts(booking: Booking) {
    if (!booking.event_date) return []
    return bookings.filter((other) => {
      if (
        other.id === booking.id ||
        other.event_date !== booking.event_date ||
        other.status === 'cancelled'
      )
        return false
      if (!booking.start_time || !booking.end_time || !other.start_time || !other.end_time)
        return true
      return booking.start_time < other.end_time && booking.end_time > other.start_time
    })
  }

  async function saveBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    const form = new FormData(event.currentTarget)
    const nextStatus = form.get('status') as BookingStatus
    const nextDate = String(form.get('event_date') || '') || null
    const nextStart = String(form.get('start_time') || '') || null
    const nextEnd = String(form.get('end_time') || '') || null
    const conflicts = getConflicts({
      ...selected,
      event_date: nextDate,
      start_time: nextStart,
      end_time: nextEnd,
    })
    if (conflicts.length > 0 && form.get('conflict_acknowledged') !== 'on') {
      setConflictMessage(
        `${conflicts.length} booking${conflicts.length === 1 ? '' : 's'} overlap this date and time. Review the calendar conflict before saving.`
      )
      return
    }
    setSaving(true)
    const { data, error } = await supabase
      .from('bookings')
      .update({
        status: nextStatus,
        event_date: nextDate,
        start_time: nextStart,
        end_time: nextEnd,
        venue_name: String(form.get('venue_name') || '') || null,
        venue_address: String(form.get('venue_address') || '') || null,
        venue_map_url: String(form.get('venue_map_url') || '') || null,
        access_notes: String(form.get('access_notes') || '') || null,
        setup_notes: String(form.get('setup_notes') || '') || null,
        internal_notes: String(form.get('internal_notes') || '') || null,
        conflict_acknowledged: conflicts.length > 0,
      })
      .eq('id', selected.id)
      .select('*')
      .single()
    setSaving(false)
    if (error || !data) {
      toast.error('Unable to save booking')
      return
    }
    toast.success('Booking updated')
    setConflictMessage(null)
    setSelected(data as Booking)
    await loadData()
    await openBooking(data as Booking)
  }

  const filteredBookings = bookings.filter((booking) => {
    const needle = search.toLowerCase()
    const matchesSearch = [
      booking.booking_reference,
      booking.customer_name,
      booking.customer_email,
      booking.event_type,
      booking.source_quote_token || '',
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle)
    return matchesSearch && (statusFilter === 'all' || booking.status === statusFilter)
  })
  const unconvertedQuotes = quotes.filter(
    (quote) => !bookings.some((booking) => booking.source_quote_id === quote.id)
  )
  const calendarDays = getMonthDays(month)

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-light text-foreground">Bookings</h1>
          <p className="mt-1 text-sm text-foreground/40">
            Turn approved quotes into events the team can deliver.
          </p>
        </div>
        <button
          onClick={() => setShowQuotePicker(true)}
          className="flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-black"
          style={gold.getMetallicStyle()}
        >
          <Plus size={14} /> Convert quote
        </button>
      </div>

      <div
        className="mb-5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
        style={{ borderColor: gold.colors.border }}
      >
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-3 text-foreground/35" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search reference, client, email, or event"
            className="w-full rounded-full border border-foreground/15 bg-transparent py-2.5 pl-9 pr-4 text-sm text-foreground outline-none focus:border-foreground/40"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as 'all' | BookingStatus)}
          className="rounded-full border border-foreground/15 bg-background px-4 py-2.5 text-sm text-foreground outline-none"
        >
          <option value="all">All statuses</option>
          {statuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
        <div className="flex rounded-full border border-foreground/15 p-1">
          <button
            onClick={() => setViewMode('list')}
            className={`rounded-full px-4 py-1.5 text-[10px] uppercase tracking-widest ${viewMode === 'list' ? 'bg-foreground text-background' : 'text-foreground/50'}`}
          >
            List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`rounded-full px-4 py-1.5 text-[10px] uppercase tracking-widest ${viewMode === 'calendar' ? 'bg-foreground text-background' : 'text-foreground/50'}`}
          >
            Calendar
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-foreground/40" />
        </div>
      ) : viewMode === 'calendar' ? (
        <section
          className="rounded-2xl border p-4 sm:p-6"
          style={{ borderColor: gold.colors.border }}
        >
          <div className="mb-5 flex items-center justify-between">
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className="rounded-full p-2 text-foreground/50 hover:bg-foreground/5"
              aria-label="Previous month"
            >
              <ChevronLeft size={18} />
            </button>
            <h2 className="text-lg font-light text-foreground">{monthLabel(month)}</h2>
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className="rounded-full p-2 text-foreground/50 hover:bg-foreground/5"
              aria-label="Next month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="grid grid-cols-7 border-l border-t border-foreground/10">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div
                key={day}
                className="border-b border-r border-foreground/10 p-2 text-center text-[10px] uppercase tracking-widest text-foreground/35"
              >
                {day}
              </div>
            ))}
            {calendarDays.map((day) => {
              const key = toDateKey(day)
              const dayBookings = bookings.filter(
                (booking) => booking.event_date === key && booking.status !== 'cancelled'
              )
              return (
                <div
                  key={key}
                  className={`min-h-24 border-b border-r border-foreground/10 p-1.5 ${day.getMonth() !== month.getMonth() ? 'bg-foreground/[0.02] text-foreground/25' : ''}`}
                >
                  <p className="mb-1 text-xs text-foreground/50">{day.getDate()}</p>
                  {dayBookings.map((booking) => (
                    <button
                      key={booking.id}
                      onClick={() => openBooking(booking)}
                      className="mb-1 block w-full truncate rounded-md bg-foreground/5 px-1.5 py-1 text-left text-[10px] text-foreground hover:bg-foreground/10"
                      title={`${booking.booking_reference} · ${booking.customer_name}`}
                    >
                      <span className="block truncate font-medium">
                        {booking.booking_reference}
                      </span>
                      <span className="block truncate text-foreground/50">
                        {booking.event_type}
                      </span>
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        </section>
      ) : (
        <section
          className="overflow-hidden rounded-2xl border"
          style={{ borderColor: gold.colors.border }}
        >
          {filteredBookings.length === 0 ? (
            <div className="p-16 text-center">
              <CalendarDays className="mx-auto mb-4 text-foreground/25" size={28} />
              <p className="text-sm text-foreground/50">No bookings match these filters.</p>
              <button
                onClick={() => setShowQuotePicker(true)}
                className="mt-4 text-xs uppercase tracking-widest"
                style={{ color: gold.colors.light }}
              >
                Convert a saved quote
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="text-[10px] uppercase tracking-widest text-foreground/40">
                  <tr>
                    <th className="px-5 py-4">Booking</th>
                    <th className="px-5 py-4">Client</th>
                    <th className="px-5 py-4">Event date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      onClick={() => openBooking(booking)}
                      className="cursor-pointer border-t border-foreground/10 hover:bg-foreground/[0.025]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-foreground">{booking.booking_reference}</p>
                        <p className="mt-1 text-xs text-foreground/40">
                          {booking.event_type} · {booking.guest_count} guests
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-foreground">{booking.customer_name}</p>
                        <p className="mt-1 text-xs text-foreground/40">{booking.customer_email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-foreground">{formatDate(booking.event_date)}</p>
                        {booking.start_time && (
                          <p className="mt-1 text-xs text-foreground/40">
                            {booking.start_time} - {booking.end_time}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-full bg-foreground/5 px-3 py-1 text-xs text-foreground/70">
                          {formatStatus(booking.status)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-foreground/70">
                        {formatCurrency(booking.quoted_total, booking.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showQuotePicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border bg-background"
            style={{ borderColor: gold.colors.border }}
          >
            <div
              className="flex items-center justify-between border-b p-5"
              style={{ borderColor: gold.colors.border }}
            >
              <div>
                <h2 className="text-xl font-light text-foreground">Convert saved quote</h2>
                <p className="mt-1 text-sm text-foreground/40">
                  The quote snapshot will be preserved on the booking.
                </p>
              </div>
              <button
                onClick={() => setShowQuotePicker(false)}
                className="rounded-full p-2 text-foreground/50 hover:bg-foreground/5"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto p-5">
              {unconvertedQuotes.length === 0 ? (
                <p className="py-12 text-center text-sm text-foreground/45">
                  Every saved quote has already been converted.
                </p>
              ) : (
                <div className="space-y-2">
                  {unconvertedQuotes.map((quote) => (
                    <button
                      key={quote.id}
                      disabled={saving}
                      onClick={() => convertQuote(quote)}
                      className="flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left hover:bg-foreground/[0.03] disabled:opacity-50"
                      style={{ borderColor: gold.colors.border }}
                    >
                      <div>
                        <p className="text-sm text-foreground">
                          {quote.customer_name || 'Unnamed client'}
                        </p>
                        <p className="mt-1 text-xs text-foreground/40">
                          {serviceNames[quote.service_id ?? 0] ?? 'Event'} · {quote.guest_count}{' '}
                          guests · {quote.customer_email}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm text-foreground/70">
                        {formatCurrency(quote.total_price)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40">
          <aside
            className="h-full w-full max-w-2xl overflow-y-auto border-l bg-background p-5 sm:p-8"
            style={{ borderColor: gold.colors.border }}
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p
                  className="text-[10px] uppercase tracking-widest"
                  style={{ color: gold.colors.light }}
                >
                  {selected.booking_reference}
                </p>
                <h2 className="mt-2 text-2xl font-light text-foreground">
                  {selected.customer_name}
                </h2>
                <p className="mt-1 text-sm text-foreground/45">
                  {selected.event_type} · {selected.guest_count} guests · from quote #{' '}
                  {selected.source_quote_id}
                </p>
                {selected.source_quote_token && (
                  <a
                    href={`/quote/build/${selected.source_quote_token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center text-xs text-foreground/60 underline underline-offset-4"
                  >
                    Open source quote: {selected.source_quote_token}
                  </a>
                )}
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-full p-2 text-foreground/50 hover:bg-foreground/5"
                aria-label="Close booking"
              >
                <X size={20} />
              </button>
            </div>
            <div className="mb-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
                <p className="text-[10px] uppercase tracking-widest text-foreground/35">
                  Quoted value
                </p>
                <p className="mt-2 text-lg text-foreground">
                  {formatCurrency(selected.quoted_total, selected.currency)}
                </p>
              </div>
              <div className="rounded-xl border p-4" style={{ borderColor: gold.colors.border }}>
                <p className="text-[10px] uppercase tracking-widest text-foreground/35">
                  Event date
                </p>
                <p className="mt-2 text-sm text-foreground">{formatDate(selected.event_date)}</p>
              </div>
            </div>
            <form onSubmit={saveBooking} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="text-xs text-foreground/50">
                  Status
                  <select
                    name="status"
                    defaultValue={selected.status}
                    className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                  >
                    <option value="lead">Lead</option>
                    <option value="date_hold">Date Hold</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="in_preparation">In Preparation</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>
                <label className="text-xs text-foreground/50">
                  Event date
                  <input
                    name="event_date"
                    type="date"
                    defaultValue={selected.event_date ?? ''}
                    className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </label>
                <label className="text-xs text-foreground/50">
                  Timezone
                  <input
                    value={selected.timezone}
                    readOnly
                    className="mt-2 w-full rounded-lg border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5 text-sm text-foreground/50"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs text-foreground/50">
                  Start time
                  <input
                    name="start_time"
                    type="time"
                    defaultValue={selected.start_time ?? ''}
                    className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </label>
                <label className="text-xs text-foreground/50">
                  End time
                  <input
                    name="end_time"
                    type="time"
                    defaultValue={selected.end_time ?? ''}
                    className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs text-foreground/50">
                  Venue name
                  <input
                    name="venue_name"
                    defaultValue={selected.venue_name ?? ''}
                    className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </label>
                <label className="text-xs text-foreground/50">
                  Map link
                  <input
                    name="venue_map_url"
                    type="url"
                    defaultValue={selected.venue_map_url ?? ''}
                    className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                  />
                </label>
              </div>
              <label className="block text-xs text-foreground/50">
                Venue address
                <textarea
                  name="venue_address"
                  rows={2}
                  defaultValue={selected.venue_address ?? ''}
                  className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                />
              </label>
              <label className="block text-xs text-foreground/50">
                Access and setup notes
                <textarea
                  name="access_notes"
                  rows={3}
                  defaultValue={selected.access_notes ?? ''}
                  className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                />
              </label>
              <label className="block text-xs text-foreground/50">
                Internal notes
                <textarea
                  name="internal_notes"
                  rows={3}
                  defaultValue={selected.internal_notes ?? ''}
                  className="mt-2 w-full rounded-lg border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
                />
              </label>
              {conflictMessage && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700">
                  <p>{conflictMessage}</p>
                  <label className="mt-3 flex items-center gap-2 text-xs">
                    <input name="conflict_acknowledged" type="checkbox" /> I reviewed the overlap
                    and want to continue.
                  </label>
                </div>
              )}
              <button
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-black disabled:opacity-50"
                style={gold.getMetallicStyle()}
              >
                {saving && <Loader2 size={14} className="animate-spin" />} Save booking
              </button>
            </form>
            <div
              className="mt-8 rounded-2xl border p-4"
              style={{ borderColor: gold.colors.border }}
            >
              <h3 className="mb-3 flex items-center gap-2 text-sm text-foreground">
                <Clock3 size={15} /> Event lifecycle
              </h3>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'lead', label: 'Lead' },
                  { value: 'date_hold', label: 'Date hold' },
                  { value: 'confirmed', label: 'Confirmed' },
                  { value: 'in_preparation', label: 'In prep' },
                  { value: 'completed', label: 'Done / delivered' },
                  { value: 'cancelled', label: 'Cancelled' },
                ].map((status) => (
                  <button
                    key={status.value}
                    type="button"
                    onClick={async () => {
                      const { error } = await supabase
                        .from('bookings')
                        .update({ status: status.value })
                        .eq('id', selected.id)
                      if (error) {
                        toast.error('Unable to update booking status')
                        return
                      }
                      toast.success(`Booking marked as ${status.label}`)
                      await loadData()
                      await openBooking({ ...selected, status: status.value as BookingStatus })
                    }}
                    className={`rounded-full border px-3 py-1.5 text-[9px] uppercase tracking-wider transition-colors ${
                      selected.status === status.value
                        ? 'border-foreground/30 bg-foreground text-background'
                        : 'border-foreground/15 bg-transparent text-foreground/70 hover:bg-foreground/5'
                    }`}
                  >
                    {status.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[10px] uppercase tracking-wider text-foreground/40">
                Confirmed = we got the job. Completed = the event was delivered.
              </p>
            </div>
            <div className="mt-8 border-t pt-6" style={{ borderColor: gold.colors.border }}>
              <h3 className="mb-4 flex items-center gap-2 text-sm text-foreground">
                <Clock3 size={15} /> Status history
              </h3>
              <div className="space-y-3">
                {history.map((entry) => (
                  <div key={entry.id} className="flex gap-3 text-xs">
                    <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-foreground/30" />
                    <div>
                      <p className="text-foreground/70">
                        {entry.from_status ? `${formatStatus(entry.from_status)} → ` : ''}
                        {formatStatus(entry.to_status)}
                      </p>
                      <p className="mt-1 text-foreground/35">
                        {new Intl.DateTimeFormat('en-KE', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(entry.created_at))}
                      </p>
                      {entry.note && <p className="mt-1 text-foreground/50">{entry.note}</p>}
                    </div>
                  </div>
                ))}
                {history.length === 0 && (
                  <p className="text-xs text-foreground/40">No status history recorded.</p>
                )}
              </div>
            </div>
            <div className="mt-8 border-t pt-6" style={{ borderColor: gold.colors.border }}>
              <h3 className="mb-3 flex items-center gap-2 text-sm text-foreground">
                <FileText size={15} /> Quote snapshot
              </h3>
              <div className="space-y-2">
                {(selected.quote_snapshot.items ?? []).map((item, itemIndex) => (
                  <div
                    key={`${item.itemId ?? item.name ?? 'item'}-${itemIndex}`}
                    className="flex justify-between gap-4 text-xs"
                  >
                    <span className="text-foreground/60">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="text-foreground/70">{formatCurrency(item.total)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs text-foreground/40">
              <MapPin size={14} /> {selected.venue_name || 'Venue not set'}
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
