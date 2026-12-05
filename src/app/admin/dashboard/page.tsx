'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAdminNotifications } from '@/hooks/useAdminNotifications'
import { useConfirm } from '@/hooks/useConfirm'
import { getEffectiveQuoteStatus } from '@/lib/quoteExpiry'
import { setQuoteAutomationStatus } from '@/lib/emailQueue'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  MessageSquare,
  Package,
  Calendar,
  Eye,
  Mail,
  Phone,
  Clock,
  LogOut,
  TrendingUp,
  CheckCircle,
  X,
  User,
  Calendar as CalendarIcon,
  DollarSign,
  FileText,
  ExternalLink,
  BarChart,
  Zap,
  Target,
  Layers,
  Search,
  Edit2,
  RefreshCw,
  Copy,
  FileDown,
  ShieldCheck,
  RefreshCw as RefreshIcon,
  MessageCircle,
  MessageSquareText,
  Church,
  Cake,
  GraduationCap,
  Trees,
  HelpCircle,
  Gift,
  Pause,
  Play,
  Ban,
  Loader2,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import type { CartItem } from '@/types/quote'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import type { AdminDocumentData, AdminExportValue } from '@/lib/adminDocumentExport'

const gold = {
  light: 'var(--gold-light)',
  metallic: 'var(--gold-metallic)',
  shadow: 'var(--gold-shadow)',
  glow: 'var(--gold-glow)',
  border: 'var(--gold-border)',
}

type Quote = {
  id: number
  token: string
  customer_name: string
  customer_email: string
  customer_phone: string
  guest_count: number
  total_price: number
  status: string
  automation_status?: 'active' | 'paused' | 'cancelled' | 'completed'
  viewed_count: number
  pdf_downloaded: boolean
  created_at: string
  expires_at: string
  service_id: number | null
  event_type?: string | null
  setup_type: string
  items_snapshot: CartItem[]
}

type CustomRequest = {
  id: number
  customer_name: string
  customer_email: string
  customer_phone: string
  event_type: string
  guest_count: number
  message: string
  status: string
  created_at: string
  service_id?: number
  budget_range?: string
  event_date?: string
  contacted_at?: string
  request_kind?: 'custom_quote' | 'assisted_quote'
  source?: string
  quote_token?: string | null
  linked_quote_id?: number | null
}

type ConsultationRequest = {
  id: number
  name: string
  email: string
  phone: string
  tier: string
  tier_label: string
  total: number
  guests: number
  setup: string
  message: string
  source: string
  status: string
  created_at: string
  updated_at?: string
}

type QuoteRequest = {
  id: number
  email: string
  name: string
  tier: string
  tier_label: string
  total: number
  guests: number
  setup: string
  source: string
  status: string
  created_at: string
}

type BookingRow = {
  id: number
  event_name?: string
  customer_name?: string
  status?: string
  event_date?: string
  total_value?: number
  quoted_total?: number
  created_at?: string
}

type CampaignRow = {
  id?: number
  name?: string
  subject?: string
  status?: string
  created_at?: string
  scheduled_for?: string
  sent_at?: string
}

type SubscriberRow = {
  id?: number
  email?: string
  status?: string
  created_at?: string
}

// Any one of the four record kinds the edit/bulk-action/export UI operates on.
type EditableRecord = Quote | CustomRequest | ConsultationRequest | QuoteRequest

// ─── Helper: Service Info ────────────────────────────────────────────────────
const getServiceInfo = (serviceId: number) => {
  const services: Record<number, { name: string; icon: LucideIcon; color: string; bg: string }> = {
    1: { name: 'Wedding', icon: Church, color: 'var(--gold-light)', bg: 'rgba(212,175,55,0.15)' },
    2: { name: 'Birthday', icon: Cake, color: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
    3: { name: 'Graduation', icon: GraduationCap, color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)' },
    4: { name: 'Picnic', icon: Trees, color: '#10B981', bg: 'rgba(16,185,129,0.15)' },
  }
  return (
    services[serviceId] || {
      name: 'Unknown',
      icon: HelpCircle,
      color: '#666',
      bg: 'rgba(102,102,102,0.15)',
    }
  )
}

const getQuoteServiceInfo = (quote: Pick<Quote, 'service_id' | 'event_type'>) => {
  const eventType = quote.event_type?.trim()
  if (!eventType && quote.service_id) return getServiceInfo(quote.service_id)
  if (!eventType) return { ...getServiceInfo(0), name: 'Event' }
  return { ...getServiceInfo(1), name: eventType }
}

// ─── Helper: Status Color ────────────────────────────────────────────────────
const getStatusColor = (status: string) => {
  switch (status) {
    case 'active':
    case 'sent':
    case 'new':
      return 'bg-green-500/20 text-green-500'
    case 'pending':
      return 'bg-yellow-500/20 text-yellow-500'
    case 'contacted':
      return 'bg-blue-500/20 text-blue-500'
    case 'expired':
    case 'failed':
      return 'bg-red-500/20 text-red-500'
    default:
      return 'bg-gray-500/20 text-gray-500'
  }
}

const isClosedBooking = (status?: string | null) => status === 'completed'
const isBookedBooking = (status?: string | null) =>
  ['confirmed', 'in_preparation', 'completed'].includes(String(status ?? ''))

// ─── Helper: Format Date ────────────────────────────────────────────────────
const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

// ─── Helper: Format Currency ────────────────────────────────────────────────
const formatCurrency = (amount: number) => {
  return `KES ${amount.toLocaleString()}`
}

// ─── Helper: Consultation Source Label ──────────────────────────────────────
// Which page/feature a consultation_requests row came from - lets an admin see
// which lead-capture surface is actually driving inquiries.
const SOURCE_LABELS: Record<string, string> = {
  wedding_quote_engine: 'Wedding Quote Tool',
  services_codex: 'Home / Quote Page',
  services_page: 'Services Page',
  services_no_results: 'Services Search (No Results)',
  contact_form: 'Homepage Contact Form',
  portfolio_project: 'Portfolio Project',
}
const getSourceLabel = (source: string) => SOURCE_LABELS[source] || source

const getPortfolioProjectPath = (message: string) =>
  message.match(/^Portfolio project page: (\/portfolio\/\d+)(?:\r?\n|$)/)?.[1] || null

const getConsultationMessage = (request: ConsultationRequest) =>
  request.source === 'portfolio_project'
    ? request.message.replace(
        /^Portfolio project page: \/portfolio\/\d+\r?\n\r?\nCustomer message:\r?\n/,
        ''
      )
    : request.message

// ─── Helper: Request Kind (what the visitor was actually asking for) ───────
// Distinct from Source (which page they were on) - this is what kind of
// request it is, so it doesn't get confused with a real wedding-tier package.
const REQUEST_KIND_LABELS: Record<string, { icon: LucideIcon; label: string; className: string }> =
  {
    question: {
      icon: MessageCircle,
      label: 'Quick Question',
      className: 'bg-blue-500/15 text-blue-400',
    },
    custom_quote: {
      icon: Gift,
      label: 'Custom Quote Request',
      className: 'bg-amber-500/15 text-amber-400',
    },
    general: {
      icon: MessageSquareText,
      label: 'General Message',
      className: 'bg-purple-500/15 text-purple-400',
    },
  }

export default function AdminDashboard() {
  const router = useRouter()
  const { confirm: confirmWithDialog, dialog: confirmDialog } = useConfirm()

  // ─── State ──────────────────────────────────────────────────────────────────
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([])
  const [consultationRequests, setConsultationRequests] = useState<ConsultationRequest[]>([])
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>([])
  const [expiredQuotes, setExpiredQuotes] = useState<Quote[]>([])
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([])
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([])
  const [loading, setLoading] = useState(true)
  const [automationBusyQuoteId, setAutomationBusyQuoteId] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<
    'quotes' | 'custom' | 'consultations' | 'quote_requests' | 'expired'
  >('quotes')

  // ─── Notifications: deep-link from the bell + per-tab unread dots ─────────
  const [adminId, setAdminId] = useState<string | null>(null)
  const { unreadByType } = useAdminNotifications(adminId)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setAdminId(data.user?.id ?? null)
    })
  }, [])

  useEffect(() => {
    const tabParam = new URLSearchParams(window.location.search).get('tab')
    if (
      tabParam === 'quotes' ||
      tabParam === 'custom' ||
      tabParam === 'consultations' ||
      tabParam === 'quote_requests' ||
      tabParam === 'expired'
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the deep-link query param on mount
      setActiveTab(tabParam)
    }
  }, [])

  useEffect(() => {
    const focus = new URLSearchParams(window.location.search).get('focus')
    if (!focus) return
    const focusedId = Number(focus)
    if (!Number.isFinite(focusedId)) return
    if (activeTab === 'quotes')
      setSelectedQuote(quotes.find((item) => item.id === focusedId) || null)
    if (activeTab === 'custom')
      setSelectedRequest(customRequests.find((item) => item.id === focusedId) || null)
    if (activeTab === 'consultations')
      setSelectedConsultation(consultationRequests.find((item) => item.id === focusedId) || null)
    if (activeTab === 'quote_requests')
      setSelectedQuoteRequest(quoteRequests.find((item) => item.id === focusedId) || null)
  }, [activeTab, quotes, customRequests, consultationRequests, quoteRequests])

  // ─── Selected Items for Modals ─────────────────────────────────────────────
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null)
  const [selectedConsultation, setSelectedConsultation] = useState<ConsultationRequest | null>(null)
  const [selectedQuoteRequest, setSelectedQuoteRequest] = useState<QuoteRequest | null>(null)
  const [selectedExpiredQuote, setSelectedExpiredQuote] = useState<Quote | null>(null)

  // ─── Modal States ──────────────────────────────────────────────────────────
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingItem, setEditingItem] = useState<EditableRecord | null>(null)
  const [editingType, setEditingType] = useState<string>('')
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  // ─── Filter States ─────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [tierFilter, setTierFilter] = useState<string>('all')
  const [sourceFilter, setSourceFilter] = useState<string>('all')

  // ─── Stats ──────────────────────────────────────────────────────────────────
  const [stats, setStats] = useState({
    totalQuotes: 0,
    totalRevenue: 0,
    pendingRequests: 0,
    averageQuoteValue: 0,
    totalConsultations: 0,
    totalQuoteRequests: 0,
    consultationConversionRate: 0,
    activeQuotes: 0,
    contactedQuotes: 0,
    expiredQuotes: 0,
    totalCustomRequests: 0,
    responseRate: 0,
    mostPopularTier: 'N/A',
  })

  // ─── Auth is enforced by the admin layout; just load data ──────────────────
  useEffect(() => {
    fetchData()
  }, [])

  // ─── Fetch All Data ────────────────────────────────────────────────────────
  async function fetchData() {
    setLoading(true)
    try {
      // ─── 1. Fetch quotes ────────────────────────────────────────────────────
      const { data: quotesData, error: quotesError } = await supabase
        .from('quotes')
        .select('*')
        .order('created_at', { ascending: false })

      if (quotesError) throw quotesError

      const normalizedQuotes = quotesData?.map((quote) => ({
        ...quote,
        status: getEffectiveQuoteStatus(quote),
      }))

      const activeQuotes = normalizedQuotes?.filter((q) => q.status === 'active') || []
      setQuotes(activeQuotes)

      const expired = normalizedQuotes?.filter((q) => q.status === 'expired') || []
      setExpiredQuotes(expired)

      // ─── 4. Fetch custom quote requests ────────────────────────────────────
      const { data: customData, error: customError } = await supabase
        .from('custom_quote_requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (customError) throw customError

      // ─── 5. Fetch consultation requests ────────────────────────────────────
      const { data: consultationData, error: consultationError } = await supabase
        .from('consultation_requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (consultationError) {
        console.log('[Admin] Consultation table not found yet, continuing...')
      }

      // ─── 6. Fetch quote requests ────────────────────────────────────────────
      const { data: quoteRequestData, error: quoteRequestError } = await supabase
        .from('quote_requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (quoteRequestError) {
        console.log('[Admin] Quote requests table not found yet, continuing...')
      }

      // ─── 7. Fetch operational and marketing overview data ──────────────────
      const [bookingsResult, campaignsResult, subscribersResult] = await Promise.all([
        supabase.from('bookings').select('*').order('event_date', { ascending: true }).limit(8),
        supabase
          .from('newsletter_campaigns')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5),
        supabase.from('newsletter_subscribers').select('*').limit(200),
      ])

      if (bookingsResult.error) {
        console.log('[Admin] Bookings table not available yet, continuing...')
      }

      if (campaignsResult.error) {
        console.log('[Admin] Campaigns table not available yet, continuing...')
      }

      if (subscribersResult.error) {
        console.log('[Admin] Subscribers table not available yet, continuing...')
      }

      setCustomRequests(customData || [])
      setConsultationRequests(consultationData || [])
      setQuoteRequests(quoteRequestData || [])
      setBookings((bookingsResult.data as BookingRow[] | null) || [])
      setCampaigns((campaignsResult.data as CampaignRow[] | null) || [])
      setSubscribers((subscribersResult.data as SubscriberRow[] | null) || [])

      // ─── Calculate Stats from confirmed and completed jobs only ───────────
      const confirmedBookings = (bookingsResult.data || []).filter((booking) =>
        ['confirmed', 'in_preparation', 'completed'].includes(String(booking.status || ''))
      )
      const completedBookings = (bookingsResult.data || []).filter((booking) =>
        isClosedBooking(String(booking.status || ''))
      )
      const securedRevenue = confirmedBookings.reduce(
        (sum, booking) => sum + Number(booking.total_value || booking.quoted_total || 0),
        0
      )
      const totalQuotes = confirmedBookings.length + completedBookings.length
      const pendingRequests = customData?.filter((r) => r.status === 'pending').length || 0
      const averageQuoteValue = totalQuotes > 0 ? securedRevenue / totalQuotes : 0
      const activeQuoteCount = confirmedBookings.length
      const contactedQuotes = completedBookings.length
      const expiredCount = normalizedQuotes?.filter((q) => q.status === 'expired').length || 0
      const totalConsultations = consultationData?.length || 0
      const totalQuoteRequests = quoteRequestData?.length || 0

      // Calculate response rate
      const responded = (consultationData?.length || 0) + contactedQuotes
      const responseRate = totalQuotes > 0 ? Math.round((responded / totalQuotes) * 100) : 0

      // Find most popular tier from consultations
      const tierCounts: Record<string, number> = {}
      consultationData?.forEach((c: { tier_label: string }) => {
        tierCounts[c.tier_label] = (tierCounts[c.tier_label] || 0) + 1
      })
      let mostPopularTier = 'N/A'
      let maxCount = 0
      Object.entries(tierCounts).forEach(([tier, count]) => {
        if (count > maxCount) {
          maxCount = count
          mostPopularTier = tier
        }
      })

      const conversionRate =
        totalQuotes > 0 ? Math.round((totalConsultations / totalQuotes) * 100) : 0

      setStats({
        totalQuotes,
        totalRevenue: securedRevenue,
        pendingRequests,
        averageQuoteValue,
        activeQuotes: activeQuoteCount,
        contactedQuotes,
        expiredQuotes: expiredCount,
        totalConsultations,
        totalQuoteRequests,
        consultationConversionRate: conversionRate,
        totalCustomRequests: customData?.length || 0,
        responseRate,
        mostPopularTier,
      })
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  // ─── Logout ──────────────────────────────────────────────────────────────────
  async function handleLogout() {
    await supabase.auth.signOut()
    localStorage.removeItem('admin_logged_in')
    router.push('/admin/login')
  }

  // ─── Quote Actions ──────────────────────────────────────────────────────────
  async function updateQuoteStatus(quoteId: number, newStatus: string) {
    const nextExpiry = new Date()
    const shouldSetExpiration = newStatus === 'expired' || newStatus === 'active'

    const updateValues: Record<string, string | Date> = { status: newStatus }
    if (shouldSetExpiration) {
      nextExpiry.setDate(nextExpiry.getDate() + (newStatus === 'active' ? 15 : 0))
      updateValues.expires_at = nextExpiry.toISOString()
    }

    const { error } = await supabase.from('quotes').update(updateValues).eq('id', quoteId)

    if (!error) {
      fetchData()
    }
  }

  async function updateQuoteAutomation(quote: Quote, status: 'active' | 'paused' | 'cancelled') {
    if (status === 'cancelled') {
      const confirmed = await confirmWithDialog({
        title: 'Permanently stop quote emails?',
        description:
          'This cancels every unsent email in this sequence. It cannot be resumed. If you are unsure, check with a teammate first. An email already past its final delivery check or already sent cannot be recalled.',
        confirmLabel: 'Cancel permanently',
        variant: 'danger',
      })
      if (!confirmed) return
    }

    setAutomationBusyQuoteId(quote.id)
    const result = await setQuoteAutomationStatus(quote.id, status)
    setAutomationBusyQuoteId(null)
    if (!result.success) {
      toast.error('Unable to update quote email automation')
      return
    }

    setQuotes((previous) =>
      previous.map((item) => (item.id === quote.id ? { ...item, automation_status: status } : item))
    )
    setSelectedQuote((previous) =>
      previous?.id === quote.id ? { ...previous, automation_status: status } : previous
    )

    if (status === 'active') {
      toast.success(
        result.skippedQueueRows > 0
          ? `Follow-up resumed. ${result.skippedQueueRows} overdue email(s) skipped.`
          : 'Quote follow-up resumed.'
      )
    } else if (status === 'paused') {
      toast.success(`${result.changedQueueRows} pending email(s) paused.`)
    } else {
      toast.success(`${result.changedQueueRows} unsent email(s) cancelled permanently.`)
    }
  }

  // ─── Reactivate Quote ──────────────────────────────────────────────────────
  async function reactivateQuote(quoteId: number) {
    try {
      const newExpiry = new Date()
      newExpiry.setDate(newExpiry.getDate() + 15)

      const { error } = await supabase
        .from('quotes')
        .update({
          status: 'active',
          expires_at: newExpiry.toISOString(),
        })
        .eq('id', quoteId)

      if (error) throw error

      fetchData()
      setSelectedExpiredQuote(null)
      alert('Quote reactivated. New expiry date set to 15 days from now.')
    } catch (error) {
      console.error('Reactivation error:', error)
      alert('Failed to reactivate quote')
    }
  }

  // ─── Custom Request Actions ────────────────────────────────────────────────
  async function updateCustomRequestStatus(requestId: number, newStatus: string) {
    const { error } = await supabase
      .from('custom_quote_requests')
      .update({ status: newStatus, contacted_at: new Date().toISOString() })
      .eq('id', requestId)

    if (!error) {
      fetchData()
    }
  }

  // ─── Consultation Actions ──────────────────────────────────────────────────
  async function updateConsultationStatus(requestId: number, newStatus: string) {
    const { error } = await supabase
      .from('consultation_requests')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', requestId)

    if (!error) {
      fetchData()
    }
  }

  // ─── Bulk Actions ───────────────────────────────────────────────────────────
  async function handleBulkAction(action: string) {
    if (selectedIds.length === 0) {
      alert('Please select at least one item')
      return
    }

    const confirmAction = confirm(`Are you sure you want to ${action} ${selectedIds.length} items?`)
    if (!confirmAction) return

    try {
      for (const id of selectedIds) {
        await updateQuoteStatus(id, action)
      }
      setSelectedIds([])
      alert(`${selectedIds.length} items updated to "${action}"`)
      fetchData()
    } catch (error) {
      console.error('Bulk action error:', error)
      alert('Error performing bulk action')
    }
  }

  // ─── Toggle Selection ──────────────────────────────────────────────────────
  const toggleSelection = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]))
  }

  const toggleAllSelection = (items: Array<{ id: number }>) => {
    if (selectedIds.length === items.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(items.map((item) => item.id))
    }
  }

  // ─── Executive Overview / Power Hub Metrics ───────────────────────────────
  const servicePerformance = (() => {
    const counts: Record<string, number> = {}

    quotes.forEach((quote) => {
      const eventLabel = getQuoteServiceInfo(quote).name
      counts[eventLabel] = (counts[eventLabel] || 0) + 1
    })

    return Object.entries(counts)
      .map(([label, total]) => ({ label, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 4)
  })()

  const upcomingBookings = [...bookings]
    .filter((booking) => {
      if (!booking.event_date) return false
      const bookingDate = new Date(booking.event_date)
      return !Number.isNaN(bookingDate.getTime()) && bookingDate >= new Date()
    })
    .sort((a, b) => {
      const aDate = a.event_date ? new Date(a.event_date).getTime() : 0
      const bDate = b.event_date ? new Date(b.event_date).getTime() : 0
      return aDate - bDate
    })
    .slice(0, 4)

  const actionQueue = [
    {
      label: 'Expired quotes',
      value: expiredQuotes.length,
      detail: 'Need reactivation',
      tone: 'amber',
      href: '/admin/dashboard?tab=expired',
    },
    {
      label: 'Pending follow-ups',
      value: customRequests.filter((request) => request.status === 'pending').length,
      detail: 'Custom quote requests',
      tone: 'blue',
      href: '/admin/dashboard?tab=custom',
    },
    {
      label: 'Newsletter audience',
      value: subscribers.length,
      detail: 'Subscribers active',
      tone: 'green',
      href: '/admin/newsletter?tab=subscribers',
    },
    {
      label: 'Campaigns live',
      value: campaigns.filter(
        (campaign) => campaign.status === 'draft' || campaign.status === 'scheduled'
      ).length,
      detail: 'Ready to send',
      tone: 'gold',
      href: '/admin/newsletter?tab=campaigns',
    },
  ]

  const quoteFunnel = [
    {
      label: 'Leads',
      value: Math.max(
        customRequests.length + consultationRequests.length + quoteRequests.length,
        0
      ),
      color: 'bg-blue-500/15 text-blue-500',
    },
    {
      label: 'Quotes',
      value: quotes.length,
      color: 'bg-amber-500/15 text-amber-500',
    },
    {
      label: 'Booked',
      value: bookings.length,
      color: 'bg-green-500/15 text-green-500',
    },
  ]

  // ─── Filter Logic ──────────────────────────────────────────────────────────
  const getFilteredQuotes = () => {
    let filtered = [...quotes]

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (q) =>
          q.customer_name?.toLowerCase().includes(term) ||
          q.customer_email?.toLowerCase().includes(term) ||
          q.token?.toLowerCase().includes(term)
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((q) => q.status === statusFilter)
    }

    if (dateFilter !== 'all') {
      const now = new Date()
      filtered = filtered.filter((q) => {
        const date = new Date(q.created_at)
        if (dateFilter === 'today') {
          return date.toDateString() === now.toDateString()
        } else if (dateFilter === 'week') {
          const weekAgo = new Date(now)
          weekAgo.setDate(weekAgo.getDate() - 7)
          return date >= weekAgo
        } else if (dateFilter === 'month') {
          const monthAgo = new Date(now)
          monthAgo.setDate(monthAgo.getDate() - 30)
          return date >= monthAgo
        }
        return true
      })
    }

    return filtered
  }

  const getFilteredCustomRequests = () => {
    let filtered = [...customRequests]

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (r) =>
          r.customer_name?.toLowerCase().includes(term) ||
          r.customer_email?.toLowerCase().includes(term)
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((r) => r.status === statusFilter)
    }

    return filtered
  }

  const getFilteredConsultations = () => {
    let filtered = [...consultationRequests]

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (r) => r.name?.toLowerCase().includes(term) || r.email?.toLowerCase().includes(term)
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((r) => r.status === statusFilter)
    }

    if (tierFilter !== 'all') {
      filtered = filtered.filter((r) => r.tier === tierFilter)
    }

    if (sourceFilter !== 'all') {
      filtered = filtered.filter((r) => r.source === sourceFilter)
    }

    return filtered
  }

  // Counts per source across ALL consultation requests (ignores the active
  // filters) so the breakdown always reflects the full picture, not just
  // whatever's currently filtered.
  const getConsultationSourceBreakdown = () => {
    const counts: Record<string, number> = {}
    consultationRequests.forEach((r) => {
      const key = r.source || 'unknown'
      counts[key] = (counts[key] || 0) + 1
    })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }

  const getFilteredQuoteRequests = () => {
    let filtered = [...quoteRequests]

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (r) => r.name?.toLowerCase().includes(term) || r.email?.toLowerCase().includes(term)
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((r) => r.status === statusFilter)
    }

    return filtered
  }

  const getFilteredExpiredQuotes = () => {
    let filtered = [...expiredQuotes]

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (q) =>
          q.customer_name?.toLowerCase().includes(term) ||
          q.customer_email?.toLowerCase().includes(term) ||
          q.token?.toLowerCase().includes(term)
      )
    }

    return filtered
  }

  // ─── Open Edit Modal ──────────────────────────────────────────────────────
  const openEditModal = (item: EditableRecord, type: string) => {
    setEditingItem(item)
    setEditingType(type)
    setShowEditModal(true)
  }

  // ─── Quick Action: Mark Contacted ─────────────────────────────────────────
  const quickMarkContacted = async (id: number, type: string) => {
    if (type === 'quote') {
      await updateQuoteStatus(id, 'contacted')
    } else if (type === 'custom') {
      await updateCustomRequestStatus(id, 'contacted')
    } else if (type === 'consultation') {
      await updateConsultationStatus(id, 'contacted')
    }
  }

  // ─── Export Data ────────────────────────────────────────────────────────────
  const dashboardExportData = (() => {
    let columns: AdminDocumentData['columns'] = []
    let rows: AdminDocumentData['rows'] = []
    if (activeTab === 'quotes' || activeTab === 'expired') {
      columns = [
        { key: 'id', label: 'Quote ID' },
        { key: 'customer', label: 'Customer' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'event', label: 'Event' },
        { key: 'guests', label: 'Guests' },
        { key: 'status', label: 'Status' },
        { key: 'total', label: 'Total (KES)', numberFormat: '#,##0.00' },
        { key: 'created', label: 'Created' },
        { key: 'expires', label: 'Expires' },
        { key: 'views', label: 'Views' },
        { key: 'pdfDownloaded', label: 'PDF downloaded' },
      ]
      const quotes = activeTab === 'quotes' ? getFilteredQuotes() : getFilteredExpiredQuotes()
      rows = quotes.map((quote) => ({
        id: quote.id,
        customer: quote.customer_name,
        email: quote.customer_email,
        phone: quote.customer_phone,
        event: quote.event_type || getServiceInfo(quote.service_id || 0).name,
        guests: quote.guest_count,
        status: quote.status,
        total: quote.total_price,
        created: quote.created_at,
        expires: quote.expires_at,
        views: quote.viewed_count,
        pdfDownloaded: quote.pdf_downloaded ? 'Yes' : 'No',
      }))
    } else if (activeTab === 'custom') {
      columns = [
        { key: 'id', label: 'Request ID' },
        { key: 'customer', label: 'Customer' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'event', label: 'Event' },
        { key: 'date', label: 'Event date' },
        { key: 'guests', label: 'Guests' },
        { key: 'budget', label: 'Budget range' },
        { key: 'status', label: 'Status' },
        { key: 'created', label: 'Created' },
        { key: 'message', label: 'Message', width: 2 },
      ]
      rows = getFilteredCustomRequests().map((request) => ({
        id: request.id,
        customer: request.customer_name,
        email: request.customer_email,
        phone: request.customer_phone,
        event: request.event_type,
        date: request.event_date || '',
        guests: request.guest_count,
        budget: request.budget_range || '',
        status: request.status,
        created: request.created_at,
        message: request.message,
      }))
    } else if (activeTab === 'consultations') {
      columns = [
        { key: 'id', label: 'Request ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'phone', label: 'Phone' },
        { key: 'tier', label: 'Tier' },
        { key: 'total', label: 'Total (KES)', numberFormat: '#,##0.00' },
        { key: 'guests', label: 'Guests' },
        { key: 'setup', label: 'Setup' },
        { key: 'source', label: 'Source' },
        { key: 'status', label: 'Status' },
        { key: 'created', label: 'Created' },
        { key: 'message', label: 'Message', width: 2 },
      ]
      rows = getFilteredConsultations().map((request) => ({
        id: request.id,
        name: request.name,
        email: request.email,
        phone: request.phone,
        tier: request.tier_label || request.tier,
        total: request.total,
        guests: request.guests,
        setup: request.setup,
        source: request.source,
        status: request.status,
        created: request.created_at,
        message: request.message,
      }))
    } else if (activeTab === 'quote_requests') {
      columns = [
        { key: 'id', label: 'Request ID' },
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'tier', label: 'Tier' },
        { key: 'total', label: 'Total (KES)', numberFormat: '#,##0.00' },
        { key: 'guests', label: 'Guests' },
        { key: 'setup', label: 'Setup' },
        { key: 'source', label: 'Source' },
        { key: 'status', label: 'Status' },
        { key: 'created', label: 'Created' },
      ]
      rows = getFilteredQuoteRequests().map((request) => ({
        id: request.id,
        name: request.name,
        email: request.email,
        tier: request.tier_label || request.tier,
        total: request.total,
        guests: request.guests,
        setup: request.setup,
        source: request.source,
        status: request.status,
        created: request.created_at,
      }))
    }

    const totalColumnIndex = columns.findIndex((column) => column.key === 'total')
    const sum = rows.reduce((value, row) => {
      const amount = row.total
      return value + (typeof amount === 'number' ? amount : 0)
    }, 0)
    const totalColumnLetter = String.fromCharCode(65 + totalColumnIndex)
    const data: AdminDocumentData = {
      title: `Admin ${activeTab.replaceAll('_', ' ')}`,
      subtitle: `${rows.length} record(s) matching the current search and filters`,
      filename: `eventsdistrict-${activeTab}-${new Date().toISOString().slice(0, 10)}`,
      columns,
      rows,
      summary:
        totalColumnIndex >= 0
          ? [
              {
                label: 'Total quoted value (KES)',
                value: {
                  formula: ({ dataStartRow, lastDataRow }) =>
                    `SUM(${totalColumnLetter}${dataStartRow}:${totalColumnLetter}${lastDataRow})`,
                  result: sum,
                },
              },
            ]
          : undefined,
      footnote: 'This export reflects the active tab and its current search/filter selections.',
    }
    return data
  })()

  const exportData = () => {
    if (dashboardExportData.rows.length === 0) {
      alert('No data to export')
      return
    }
    const escapeCsv = (value: AdminExportValue) =>
      `"${String(value ?? '')
        .replace(/"/g, '""')
        .replace(/\r?\n/g, ' ')}"`
    const headers = dashboardExportData.columns.map((column) => escapeCsv(column.label)).join(',')
    const rows = dashboardExportData.rows.map((row) =>
      dashboardExportData.columns.map((column) => escapeCsv(row[column.key])).join(',')
    )
    const csv = [headers, ...rows].join('\r\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeTab}-export-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // ─── Copy to Clipboard ─────────────────────────────────────────────────────
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('Copied to clipboard!')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {confirmDialog}
      {/* ─── HEADER ─── */}
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      <div className="border-b" style={{ borderColor: gold.border }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: gold.metallic }}
            >
              <ShieldCheck size={14} className="text-black" />
            </div>
            <h1 className="text-xl font-light text-foreground">Super Admin</h1>
            <span className="text-[8px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-500">
              v3.0
            </span>
            <span
              className="text-[8px] px-2 py-0.5 rounded-full border"
              style={{ borderColor: gold.border }}
            >
              Full Control
            </span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={exportData}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              <FileDown size={12} />
              Export CSV
            </button>
            <AdminDocumentExports data={dashboardExportData} />
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              <RefreshCw size={12} />
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              <LogOut size={12} />
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p
                className="text-[10px] uppercase tracking-[0.35em] mb-2"
                style={{ color: 'var(--gold-light)' }}
              >
                Overview
              </p>
              <h2 className="text-2xl md:text-3xl font-light text-foreground">
                Business command center
              </h2>
            </div>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
              style={{ borderColor: gold.border }}
            >
              <RefreshCw size={12} /> Refresh data
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div
              className="rounded-2xl border p-4"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Confirmed jobs
                </span>
                <TrendingUp size={15} className="text-foreground/40" />
              </div>
              <div className="text-2xl font-light" style={{ color: gold.light }}>
                {bookings.filter((booking) => isBookedBooking(booking.status)).length}
              </div>
              <p className="mt-2 text-[10px] text-foreground/45">
                Booked, confirmed, or in progress
              </p>
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Revenue secured
                </span>
                <DollarSign size={15} className="text-foreground/40" />
              </div>
              <div className="text-2xl font-light" style={{ color: gold.light }}>
                {formatCurrency(
                  bookings
                    .filter((booking) => isBookedBooking(booking.status))
                    .reduce(
                      (sum, booking) =>
                        sum + Number(booking.total_value || booking.quoted_total || 0),
                      0
                    )
                )}
              </div>
              <p className="mt-2 text-[10px] text-foreground/45">
                Only from confirmed and done jobs
              </p>
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Upcoming confirmed
                </span>
                <CalendarIcon size={15} className="text-foreground/40" />
              </div>
              <div className="text-2xl font-light" style={{ color: gold.light }}>
                {bookings.filter((booking) => booking.status === 'confirmed').length}
              </div>
              <p className="mt-2 text-[10px] text-foreground/45">
                We have the job and booked the date
              </p>
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Completed jobs
                </span>
                <Users size={15} className="text-foreground/40" />
              </div>
              <div className="text-2xl font-light" style={{ color: gold.light }}>
                {bookings.filter((booking) => isClosedBooking(booking.status)).length}
              </div>
              <p className="mt-2 text-[10px] text-foreground/45">Events delivered and closed</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-8">
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: gold.border, background: 'rgba(255,255,255,0.02)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Quote funnel
                </p>
                <h3 className="text-lg font-light text-foreground">Sales pipeline</h3>
              </div>
              <Target size={16} className="text-foreground/40" />
            </div>
            <div className="space-y-3">
              {quoteFunnel.map((entry) => (
                <div key={entry.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-foreground/70">{entry.label}</span>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full ${entry.color}`}>
                      {entry.value}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden bg-foreground/5">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min((entry.value / Math.max(quoteFunnel[0].value || 1, 1)) * 100, 100)}%`,
                        background: gold.metallic,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: gold.border, background: 'rgba(255,255,255,0.02)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Service demand
                </p>
                <h3 className="text-lg font-light text-foreground">Top services</h3>
              </div>
              <Layers size={16} className="text-foreground/40" />
            </div>
            <div className="space-y-3">
              {servicePerformance.length > 0 ? (
                servicePerformance.map((service, index) => (
                  <div key={`${service.label}-${index}`} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground/70">{service.label}</span>
                      <span className="text-foreground/50">{service.total}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden bg-foreground/5">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min((service.total / Math.max(servicePerformance[0]?.total || 1, 1)) * 100, 100)}%`,
                          background: gold.metallic,
                        }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-foreground/40">No service activity yet.</p>
              )}
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: gold.border, background: 'rgba(255,255,255,0.02)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Action queue
                </p>
                <h3 className="text-lg font-light text-foreground">Needs attention</h3>
              </div>
              <Zap size={16} className="text-foreground/40" />
            </div>
            <div className="space-y-3">
              {actionQueue.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-label={`Open ${item.label}`}
                  className="flex items-center justify-between rounded-xl border px-3 py-2"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <p className="text-sm text-foreground/80">{item.label}</p>
                    <p className="text-[10px] text-foreground/40">{item.detail}</p>
                  </div>
                  <span
                    className={`text-[9px] px-2 py-1 rounded-full ${
                      item.tone === 'amber'
                        ? 'bg-amber-500/15 text-amber-500'
                        : item.tone === 'blue'
                          ? 'bg-blue-500/15 text-blue-500'
                          : item.tone === 'green'
                            ? 'bg-green-500/15 text-green-500'
                            : 'bg-gold-500/15 text-gold-500'
                    }`}
                  >
                    {item.value}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-8">
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: gold.border, background: 'rgba(255,255,255,0.02)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                  Operations
                </p>
                <h3 className="text-lg font-light text-foreground">Upcoming bookings</h3>
              </div>
              <Calendar size={16} className="text-foreground/40" />
            </div>
            <div className="space-y-3">
              {upcomingBookings.length > 0 ? (
                upcomingBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between rounded-xl border px-3 py-2"
                    style={{ borderColor: gold.border }}
                  >
                    <div>
                      <p className="text-sm text-foreground/80">
                        {booking.event_name || 'Event booking'}
                      </p>
                      <p className="text-[10px] text-foreground/40">
                        {booking.customer_name || 'Guest'} •{' '}
                        {booking.event_date ? formatDate(booking.event_date) : 'Date pending'}
                      </p>
                    </div>
                    <span className="text-[9px] px-2 py-1 rounded-full bg-green-500/15 text-green-500">
                      {booking.status || 'scheduled'}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-foreground/40">No upcoming bookings yet.</p>
              )}
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: gold.border, background: 'rgba(255,255,255,0.02)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-foreground/40">Marketing</p>
                <h3 className="text-lg font-light text-foreground">Campaign momentum</h3>
              </div>
              <BarChart size={16} className="text-foreground/40" />
            </div>
            <div className="space-y-3">
              {campaigns.length > 0 ? (
                campaigns.slice(0, 4).map((campaign) => (
                  <div
                    key={campaign.id ?? `${campaign.name}-${campaign.created_at}`}
                    className="rounded-xl border px-3 py-2"
                    style={{ borderColor: gold.border }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-foreground/80">
                        {campaign.name || campaign.subject || 'Campaign'}
                      </p>
                      <span className="text-[9px] px-2 py-1 rounded-full bg-amber-500/15 text-amber-500">
                        {campaign.status || 'draft'}
                      </span>
                    </div>
                    <p className="text-[10px] text-foreground/40 mt-1">
                      {campaign.created_at ? formatDate(campaign.created_at) : 'No date'}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-foreground/40">No campaigns yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* ─── STATS CARDS ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div
            className="rounded-xl border p-4 cursor-pointer hover:scale-[1.02] transition-transform"
            style={{ borderColor: gold.border, background: gold.glow }}
            onClick={() => setActiveTab('quotes')}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-2xl font-light" style={{ color: gold.light }}>
                {stats.activeQuotes}
              </span>
              <FileText size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Active Quotes</p>
            <div className="mt-2 flex gap-1 flex-wrap">
              <span className="text-[8px] px-1.5 py-0.5 rounded bg-green-500/20 text-green-500">
                Active: {stats.activeQuotes}
              </span>
              <span className="text-[8px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-500">
                Contacted: {stats.contactedQuotes}
              </span>
              <span className="text-[8px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-500">
                Expired: {stats.expiredQuotes}
              </span>
            </div>
          </div>

          <div
            className="rounded-xl border p-4 cursor-pointer hover:scale-[1.02] transition-transform"
            style={{ borderColor: gold.border, background: gold.glow }}
            onClick={() => setActiveTab('consultations')}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-2xl font-light" style={{ color: gold.light }}>
                {stats.totalConsultations}
              </span>
              <Calendar size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Consultations</p>
            <p className="text-[8px] text-foreground/30 mt-1">
              Conversion: {stats.consultationConversionRate}%
            </p>
          </div>

          <div
            className="rounded-xl border p-4 cursor-pointer hover:scale-[1.02] transition-transform"
            style={{ borderColor: gold.border, background: gold.glow }}
            onClick={() => setActiveTab('custom')}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-2xl font-light" style={{ color: gold.light }}>
                {stats.pendingRequests}
              </span>
              <MessageSquare size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Pending Requests</p>
            <p className="text-[8px] text-foreground/30 mt-1">
              Response Rate: {stats.responseRate}%
            </p>
          </div>

          <div
            className="rounded-xl border p-4 cursor-pointer hover:scale-[1.02] transition-transform"
            style={{ borderColor: gold.border, background: gold.glow }}
            onClick={() => setActiveTab('expired')}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-2xl font-light" style={{ color: gold.light }}>
                {stats.expiredQuotes}
              </span>
              <Clock size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Expired Quotes</p>
            <p className="text-[8px] text-foreground/30 mt-1">Need reactivation</p>
          </div>
        </div>

        {/* ─── FILTERS & SEARCH ─── */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex-1 min-w-[200px] relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
            />
            <input
              type="text"
              placeholder="Search by name, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all" className="bg-background">
              All Status
            </option>
            <option value="active" className="bg-background">
              Active
            </option>
            <option value="pending" className="bg-background">
              Pending
            </option>
            <option value="contacted" className="bg-background">
              Contacted
            </option>
            <option value="expired" className="bg-background">
              Expired
            </option>
            <option value="sent" className="bg-background">
              Sent
            </option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
          >
            <option value="all" className="bg-background">
              All Time
            </option>
            <option value="today" className="bg-background">
              Today
            </option>
            <option value="week" className="bg-background">
              This Week
            </option>
            <option value="month" className="bg-background">
              This Month
            </option>
          </select>

          {activeTab === 'consultations' && (
            <>
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              >
                <option value="all" className="bg-background">
                  All Types
                </option>
                <option value="essential" className="bg-background">
                  Essential
                </option>
                <option value="signature" className="bg-background">
                  Signature
                </option>
                <option value="luxury" className="bg-background">
                  Luxury
                </option>
                <option value="custom_quote" className="bg-background">
                  Custom Quote Request
                </option>
                <option value="question" className="bg-background">
                  Quick Question
                </option>
                <option value="general" className="bg-background">
                  General Message
                </option>
              </select>

              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
              >
                <option value="all" className="bg-background">
                  All Sources
                </option>
                {Object.keys(SOURCE_LABELS).map((key) => (
                  <option key={key} value={key} className="bg-background">
                    {getSourceLabel(key)}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            onClick={() => {
              setSearchTerm('')
              setStatusFilter('all')
              setDateFilter('all')
              setTierFilter('all')
              setSourceFilter('all')
            }}
            className="px-3 py-2 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
            style={{ borderColor: gold.border }}
          >
            <X size={12} className="inline mr-1" /> Clear Filters
          </button>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-foreground/40">{selectedIds.length} selected</span>
              <button
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 rounded-full text-[8px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                style={{ borderColor: gold.border }}
              >
                Clear
              </button>
              <button
                onClick={() => handleBulkAction('contacted')}
                className="px-3 py-1.5 rounded-full text-[8px] uppercase tracking-wider font-medium bg-blue-500/20 text-blue-500 border border-blue-500/30"
              >
                Mark Contacted
              </button>
            </div>
          )}
        </div>

        {/* ─── TABS ─── */}
        <div
          className="flex gap-4 mb-6 border-b overflow-x-auto"
          style={{ borderColor: gold.border }}
        >
          <button
            onClick={() => setActiveTab('quotes')}
            className={`px-4 py-2 text-xs font-medium transition-all relative whitespace-nowrap ${
              activeTab === 'quotes' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            <FileText size={14} className="mr-1 inline" aria-hidden="true" />
            Quotes ({quotes.length})
            {(unreadByType.quote || 0) > 0 && (
              <span className="absolute top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-danger" />
            )}
            {activeTab === 'quotes' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-px"
                style={{ background: gold.metallic }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`px-4 py-2 text-xs font-medium transition-all relative whitespace-nowrap ${
              activeTab === 'custom' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            <Gift size={14} className="mr-1 inline" aria-hidden="true" />
            Custom ({customRequests.length})
            {(unreadByType.custom_quote || 0) > 0 && (
              <span className="absolute top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-danger" />
            )}
            {activeTab === 'custom' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-px"
                style={{ background: gold.metallic }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('consultations')}
            className={`px-4 py-2 text-xs font-medium transition-all relative whitespace-nowrap ${
              activeTab === 'consultations' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            <Calendar size={14} className="mr-1 inline" aria-hidden="true" />
            Consultations ({consultationRequests.length})
            {(unreadByType.consultation || 0) > 0 && (
              <span className="absolute top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-danger" />
            )}
            {activeTab === 'consultations' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-px"
                style={{ background: gold.metallic }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('quote_requests')}
            className={`px-4 py-2 text-xs font-medium transition-all relative whitespace-nowrap ${
              activeTab === 'quote_requests' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            <Mail size={14} className="mr-1 inline" aria-hidden="true" />
            Quote Emails ({quoteRequests.length})
            {(unreadByType.quote_request || 0) > 0 && (
              <span className="absolute top-1 -right-1.5 w-1.5 h-1.5 rounded-full bg-danger" />
            )}
            {activeTab === 'quote_requests' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-px"
                style={{ background: gold.metallic }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('expired')}
            className={`px-4 py-2 text-xs font-medium transition-all relative whitespace-nowrap ${
              activeTab === 'expired' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            <Clock size={14} className="mr-1 inline" aria-hidden="true" />
            Expired ({expiredQuotes.length})
            {activeTab === 'expired' && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-px"
                style={{ background: gold.metallic }}
              />
            )}
          </button>
        </div>

        {/* ─── TAB: QUOTES ─── */}
        <AnimatePresence mode="wait">
          {activeTab === 'quotes' && (
            <motion.div
              key="quotes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="overflow-x-auto"
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: gold.border }}>
                    <th className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={
                          selectedIds.length === getFilteredQuotes().length &&
                          getFilteredQuotes().length > 0
                        }
                        onChange={() => toggleAllSelection(getFilteredQuotes())}
                        className="cursor-pointer"
                      />
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Service
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Guests
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Total
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredQuotes().map((quote) => {
                    const serviceInfo = getQuoteServiceInfo(quote)
                    const isSelected = selectedIds.includes(quote.id)
                    return (
                      <tr
                        key={quote.id}
                        className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                      >
                        <td className="py-2 px-2">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelection(quote.id)}
                            className="cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className="text-[9px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                            style={{ background: serviceInfo.bg, color: serviceInfo.color }}
                          >
                            {(() => {
                              const ServiceIcon = serviceInfo.icon
                              return (
                                <ServiceIcon size={11} className="mr-1 inline" aria-hidden="true" />
                              )
                            })()}
                            {serviceInfo.name}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-foreground/60">
                          {formatDate(quote.created_at)}
                          <br />
                          <span className="text-[8px] text-foreground/30">
                            {new Date(quote.created_at).toLocaleTimeString()}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <p
                              className="text-sm text-foreground cursor-pointer hover:text-amber-400"
                              onClick={() => setSelectedQuote(quote)}
                            >
                              {quote.customer_name || '-'}
                            </p>
                            <p className="text-[10px] text-foreground/40">{quote.customer_email}</p>
                            {quote.customer_phone && (
                              <p className="text-[9px] text-foreground/30">
                                {quote.customer_phone}
                              </p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-foreground/60">
                          {quote.guest_count}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-sm font-medium" style={{ color: gold.light }}>
                            {formatCurrency(quote.total_price)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(quote.status)}`}
                          >
                            {quote.status}
                          </span>
                          <div className="text-[8px] text-foreground/30 mt-0.5">
                            Views: {quote.viewed_count || 0}
                            {quote.pdf_downloaded && (
                              <FileText
                                size={11}
                                className="ml-1 inline"
                                aria-label="PDF downloaded"
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-1 flex-wrap">
                            <button
                              onClick={() => setSelectedQuote(quote)}
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="View Details"
                            >
                              <Eye size={14} className="text-foreground/40" />
                            </button>
                            <Link
                              href={`/quote/build/${quote.token}`}
                              target="_blank"
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="Open Quote"
                            >
                              <ExternalLink size={14} className="text-foreground/40" />
                            </Link>
                            <button
                              onClick={() => openEditModal(quote, 'quote')}
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="Edit Status"
                            >
                              <Edit2 size={14} className="text-foreground/40" />
                            </button>
                            <button
                              onClick={() => quickMarkContacted(quote.id, 'quote')}
                              className="p-1 rounded hover:bg-blue-500/10 transition-colors"
                              title="Mark Contacted"
                            >
                              <Phone size={14} className="text-blue-400/50 hover:text-blue-400" />
                            </button>
                            <button
                              onClick={() => copyToClipboard(quote.token)}
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="Copy Token"
                            >
                              <Copy size={14} className="text-foreground/40" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {getFilteredQuotes().length === 0 && (
                <div className="text-center py-12">
                  <Package size={32} className="mx-auto text-foreground/20 mb-3" />
                  <p className="text-sm text-foreground/40">No active quotes found</p>
                </div>
              )}
            </motion.div>
          )}

          {/* ─── TAB: CUSTOM REQUESTS ─── */}
          {activeTab === 'custom' && (
            <motion.div
              key="custom"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="overflow-x-auto"
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: gold.border }}>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Event
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Guests
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredCustomRequests().map((request) => (
                    <tr
                      key={request.id}
                      className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                    >
                      <td className="py-3 px-4 text-xs text-foreground/60">
                        {formatDate(request.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p
                            className="text-sm text-foreground cursor-pointer hover:text-amber-400"
                            onClick={() => setSelectedRequest(request)}
                          >
                            {request.customer_name}
                          </p>
                          <p className="text-[10px] text-foreground/40">{request.customer_email}</p>
                          {request.customer_phone && (
                            <p className="text-[9px] text-foreground/30">
                              {request.customer_phone}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-foreground/60">
                        {request.event_type || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-foreground/60">
                        {request.guest_count || '-'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(request.status)}`}
                        >
                          {request.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          <button
                            onClick={() => setSelectedRequest(request)}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="View Details"
                          >
                            <Eye size={14} className="text-foreground/40" />
                          </button>
                          <a
                            href={`mailto:${request.customer_email}`}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="Email"
                          >
                            <Mail size={14} className="text-foreground/40" />
                          </a>
                          {request.request_kind === 'assisted_quote' && (
                            <Link
                              href={`/admin/quotes?requestId=${request.id}`}
                              className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[9px] uppercase tracking-wider"
                              style={{ borderColor: gold.border, color: gold.light }}
                            >
                              <FileText size={11} /> Build quote
                            </Link>
                          )}
                          <button
                            onClick={() => openEditModal(request, 'custom')}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="Edit Status"
                          >
                            <Edit2 size={14} className="text-foreground/40" />
                          </button>
                          <button
                            onClick={() => quickMarkContacted(request.id, 'custom')}
                            className="p-1 rounded hover:bg-blue-500/10 transition-colors"
                            title="Mark Contacted"
                          >
                            <Phone size={14} className="text-blue-400/50 hover:text-blue-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {getFilteredCustomRequests().length === 0 && (
                <div className="text-center py-12">
                  <MessageSquare size={32} className="mx-auto text-foreground/20 mb-3" />
                  <p className="text-sm text-foreground/40">No custom requests found</p>
                </div>
              )}
            </motion.div>
          )}

          {/* ─── TAB: CONSULTATIONS ─── */}
          {activeTab === 'consultations' && (
            <motion.div
              key="consultations"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {/* Which feature is driving the most inquiries, at a glance */}
              {consultationRequests.length > 0 && (
                <div
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 mb-3 rounded-lg border text-[10px]"
                  style={{ borderColor: gold.border, background: gold.glow }}
                >
                  <span className="uppercase tracking-wider text-foreground/40 font-medium">
                    By source:
                  </span>
                  {getConsultationSourceBreakdown().map(([source, count]) => (
                    <button
                      key={source}
                      onClick={() => setSourceFilter((prev) => (prev === source ? 'all' : source))}
                      className={`px-2 py-0.5 rounded-full transition-colors ${
                        sourceFilter === source
                          ? 'text-black'
                          : 'text-foreground/60 hover:text-foreground'
                      }`}
                      style={sourceFilter === source ? { background: gold.metallic } : {}}
                    >
                      {getSourceLabel(source)} <span className="opacity-70">({count})</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b" style={{ borderColor: gold.border }}>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Date
                      </th>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Customer
                      </th>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Package
                      </th>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Source
                      </th>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Total
                      </th>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Status
                      </th>
                      <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredConsultations().map((request) => (
                      <tr
                        key={request.id}
                        className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                      >
                        <td className="py-3 px-4 text-xs text-foreground/60">
                          {formatDate(request.created_at)}
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <p
                              className="text-sm text-foreground cursor-pointer hover:text-amber-400"
                              onClick={() => setSelectedConsultation(request)}
                            >
                              {request.name}
                            </p>
                            <p className="text-[10px] text-foreground/40">{request.email}</p>
                            {request.phone && (
                              <p className="text-[9px] text-foreground/30">{request.phone}</p>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {REQUEST_KIND_LABELS[request.tier] ? (
                            <span
                              className={`text-[9px] px-2 py-0.5 rounded-full ${REQUEST_KIND_LABELS[request.tier].className}`}
                            >
                              {(() => {
                                const RequestIcon = REQUEST_KIND_LABELS[request.tier].icon
                                return (
                                  <RequestIcon
                                    size={11}
                                    className="mr-1 inline"
                                    aria-hidden="true"
                                  />
                                )
                              })()}
                              {REQUEST_KIND_LABELS[request.tier].label}
                            </span>
                          ) : (
                            <span
                              className="text-[9px] px-2 py-0.5 rounded-full"
                              style={{ background: gold.glow, color: gold.light }}
                            >
                              {request.tier_label}
                            </span>
                          )}
                          <div className="text-[8px] text-foreground/30 mt-0.5">
                            {REQUEST_KIND_LABELS[request.tier]
                              ? request.tier_label !== 'General Inquiry'
                                ? request.tier_label
                                : ''
                              : `${request.guests} guests`}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[10px] text-foreground/50">
                          {getSourceLabel(request.source)}
                        </td>
                        <td className="py-3 px-4">
                          <span className="text-sm font-medium" style={{ color: gold.light }}>
                            {request.total > 0 ? formatCurrency(request.total) : '-'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(request.status)}`}
                          >
                            {request.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-1 flex-wrap">
                            <button
                              onClick={() => setSelectedConsultation(request)}
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="View Details"
                            >
                              <Eye size={14} className="text-foreground/40" />
                            </button>
                            <a
                              href={`mailto:${request.email}`}
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="Email"
                            >
                              <Mail size={14} className="text-foreground/40" />
                            </a>
                            <button
                              onClick={() => quickMarkContacted(request.id, 'consultation')}
                              className="p-1 rounded hover:bg-blue-500/10 transition-colors"
                              title="Mark Contacted"
                            >
                              <Phone size={14} className="text-blue-400/50 hover:text-blue-400" />
                            </button>
                            <button
                              onClick={() => openEditModal(request, 'consultation')}
                              className="p-1 rounded hover:bg-foreground/10 transition-colors"
                              title="Edit Status"
                            >
                              <Edit2 size={14} className="text-foreground/40" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {getFilteredConsultations().length === 0 && (
                  <div className="text-center py-12">
                    <Calendar size={32} className="mx-auto text-foreground/20 mb-3" />
                    <p className="text-sm text-foreground/40">No consultations found</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ─── TAB: QUOTE REQUESTS ─── */}
          {activeTab === 'quote_requests' && (
            <motion.div
              key="quote_requests"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="overflow-x-auto"
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: gold.border }}>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Date
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Package
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Total
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredQuoteRequests().map((request) => (
                    <tr
                      key={request.id}
                      className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                    >
                      <td className="py-3 px-4 text-xs text-foreground/60">
                        {formatDate(request.created_at)}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p
                            className="text-sm text-foreground cursor-pointer hover:text-amber-400"
                            onClick={() => setSelectedQuoteRequest(request)}
                          >
                            {request.name}
                          </p>
                          <p className="text-[10px] text-foreground/40">{request.email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className="text-[9px] px-2 py-0.5 rounded-full"
                          style={{ background: gold.glow, color: gold.light }}
                        >
                          {request.tier_label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-medium" style={{ color: gold.light }}>
                          {formatCurrency(request.total)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(request.status)}`}
                        >
                          {request.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          <button
                            onClick={() => setSelectedQuoteRequest(request)}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="View Details"
                          >
                            <Eye size={14} className="text-foreground/40" />
                          </button>
                          <a
                            href={`mailto:${request.email}`}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="Email"
                          >
                            <Mail size={14} className="text-foreground/40" />
                          </a>
                          <button
                            onClick={() => copyToClipboard(request.email)}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="Copy Email"
                          >
                            <Copy size={14} className="text-foreground/40" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {getFilteredQuoteRequests().length === 0 && (
                <div className="text-center py-12">
                  <Mail size={32} className="mx-auto text-foreground/20 mb-3" />
                  <p className="text-sm text-foreground/40">No quote emails found</p>
                </div>
              )}
            </motion.div>
          )}

          {/* ─── TAB: EXPIRED QUOTES ─── */}
          {activeTab === 'expired' && (
            <motion.div
              key="expired"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="overflow-x-auto"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">
                    These quotes have expired. You can reactivate them to allow customers to view
                    again.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    const csv = [
                      ['Name', 'Email', 'Phone', 'Total', 'Expired At', 'Guests'],
                      ...getFilteredExpiredQuotes().map((q) => [
                        q.customer_name || '-',
                        q.customer_email,
                        q.customer_phone || '-',
                        q.total_price,
                        new Date(q.expires_at).toLocaleDateString(),
                        q.guest_count,
                      ]),
                    ]
                      .map((row) => row.join(','))
                      .join('\n')

                    const blob = new Blob([csv], { type: 'text/csv' })
                    const url = URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    a.download = `expired-quotes-${new Date().toISOString().split('T')[0]}.csv`
                    a.click()
                    URL.revokeObjectURL(url)
                  }}
                  className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                  style={{ borderColor: gold.border }}
                >
                  <FileDown size={12} className="mr-1 inline" aria-hidden="true" />
                  Export CSV
                </button>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b" style={{ borderColor: gold.border }}>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Customer
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Contact
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Total
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Guests
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Expired
                    </th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredExpiredQuotes().map((quote) => (
                    <tr
                      key={quote.id}
                      className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm text-foreground">{quote.customer_name || '-'}</p>
                          <p className="text-[10px] text-foreground/40">{quote.customer_email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {quote.customer_phone && (
                          <p className="text-sm text-foreground/60">{quote.customer_phone}</p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm font-medium" style={{ color: gold.light }}>
                          {formatCurrency(quote.total_price)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-foreground/60">{quote.guest_count}</td>
                      <td className="py-3 px-4 text-xs text-foreground/60">
                        {new Date(quote.expires_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          <button
                            onClick={() => setSelectedExpiredQuote(quote)}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="View Details"
                          >
                            <Eye size={14} className="text-foreground/40" />
                          </button>
                          <a
                            href={`mailto:${quote.customer_email}?subject=Your%20Expired%20Quote%20-%20Events%20District&body=Hi%20${quote.customer_name || 'there'}%2C%0A%0AWe%20noticed%20your%20quote%20has%20expired.%20We%27d%20still%20love%20to%20work%20with%20you!%0A%0APlease%20contact%20us%20for%20updated%20pricing%20or%20build%20a%20new%20quote%20here%3A%0A${process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'}/quote/wedding%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="Email Customer"
                          >
                            <Mail size={14} className="text-foreground/40" />
                          </a>
                          <a
                            href={`https://wa.me/+254768842000?text=${encodeURIComponent(
                              `Hi Events District Team,

I have an expired quote for a customer.

Customer Name: ${quote.customer_name || 'N/A'}.
Customer Email: ${quote.customer_email || 'N/A'}.
Quote Token: ${quote.token || 'N/A'}.
Total: KES ${quote.total_price?.toLocaleString() || '0'}
Expired On: ${quote.expires_at ? new Date(quote.expires_at).toLocaleDateString() : 'N/A'}.

Please help them reactivate their quote.

Thank you!`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 rounded hover:bg-foreground/10 transition-colors"
                            title="WhatsApp"
                          >
                            <MessageCircle size={14} className="text-foreground/40" />
                          </a>
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  'Reactivate this quote for the customer? This will extend the expiry date by 15 days.'
                                )
                              ) {
                                reactivateQuote(quote.id)
                              }
                            }}
                            className="p-1 rounded hover:bg-green-500/10 transition-colors"
                            title="Reactivate"
                          >
                            <RefreshIcon
                              size={14}
                              className="text-green-400/50 hover:text-green-400"
                            />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {getFilteredExpiredQuotes().length === 0 && (
                <div className="text-center py-12">
                  <Clock size={32} className="mx-auto text-foreground/20 mb-3" />
                  <p className="text-sm text-foreground/40">No expired quotes found</p>
                  <p className="text-xs text-foreground/30 mt-1">
                    Quotes expire 15 days after creation
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── QUOTE DETAIL MODAL ─── */}
      <AnimatePresence>
        {selectedQuote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedQuote(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="sticky top-0 bg-background border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: gold.metallic }}
                  >
                    <FileText size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">Quote Details</h2>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(selectedQuote.status)}`}
                  >
                    {selectedQuote.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const newStatus = selectedQuote.status === 'active' ? 'contacted' : 'active'
                      updateQuoteStatus(selectedQuote.id, newStatus)
                      setSelectedQuote(null)
                    }}
                    className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    {selectedQuote.status === 'active' ? 'Mark Contacted' : 'Reactivate'}
                  </button>
                  <button
                    onClick={() => copyToClipboard(selectedQuote.token)}
                    className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <Copy size={12} className="inline mr-1" /> Copy Token
                  </button>
                  <button
                    onClick={() => setSelectedQuote(null)}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X size={18} className="text-foreground/50" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div
                  className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4 border-b"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Quote ID
                    </p>
                    <p className="text-sm font-mono text-foreground">
                      {selectedQuote.token?.slice(-12)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Created
                    </p>
                    <p className="text-sm text-foreground">
                      {formatDate(selectedQuote.created_at)}
                    </p>
                    <p className="text-[8px] text-foreground/30">
                      {new Date(selectedQuote.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Expires
                    </p>
                    <p className="text-sm text-foreground">
                      {formatDate(selectedQuote.expires_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Service
                    </p>
                    <p className="text-sm">
                      <span
                        className="text-[9px] px-2 py-0.5 rounded-full"
                        style={{
                          background: getQuoteServiceInfo(selectedQuote).bg,
                          color: getQuoteServiceInfo(selectedQuote).color,
                        }}
                      >
                        <Calendar size={12} className="mr-1 inline" aria-hidden="true" />
                        {getQuoteServiceInfo(selectedQuote).name}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                      <User size={12} /> Customer
                    </p>
                    <div className="space-y-2">
                      <p>
                        <span className="text-foreground/40 text-sm">Name:</span>{' '}
                        <span className="text-foreground">
                          {selectedQuote.customer_name || '-'}
                        </span>
                      </p>
                      <p>
                        <span className="text-foreground/40 text-sm">Email:</span>{' '}
                        <span className="text-foreground">{selectedQuote.customer_email}</span>
                      </p>
                      {selectedQuote.customer_phone && (
                        <p>
                          <span className="text-foreground/40 text-sm">Phone:</span>{' '}
                          <span className="text-foreground">{selectedQuote.customer_phone}</span>
                        </p>
                      )}
                      <p>
                        <span className="text-foreground/40 text-sm">Guests:</span>{' '}
                        <span className="text-foreground">{selectedQuote.guest_count}</span>
                      </p>
                      <p>
                        <span className="text-foreground/40 text-sm">Setup:</span>{' '}
                        <span className="text-foreground capitalize">
                          {selectedQuote.setup_type || 'theater'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                      <Eye size={12} /> Engagement
                    </p>
                    <div className="space-y-2">
                      <p>
                        <span className="text-foreground/40 text-sm">Views:</span>{' '}
                        <span className="text-foreground">{selectedQuote.viewed_count || 0}</span>
                      </p>
                      <p>
                        <span className="text-foreground/40 text-sm">PDF Downloaded:</span>{' '}
                        <span className="text-foreground">
                          {selectedQuote.pdf_downloaded ? 'Yes' : 'No'}
                        </span>
                      </p>
                      <p>
                        <span className="text-foreground/40 text-sm">Total:</span>{' '}
                        <span className="text-foreground" style={{ color: gold.light }}>
                          {formatCurrency(selectedQuote.total_price)}
                        </span>
                      </p>
                      <p>
                        <span className="text-foreground/40 text-sm">Items:</span>{' '}
                        <span className="text-foreground">
                          {selectedQuote.items_snapshot?.length || 0}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {selectedQuote.items_snapshot && selectedQuote.items_snapshot.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                      <Package size={12} /> Items ({selectedQuote.items_snapshot.length})
                    </p>
                    <div
                      className="space-y-2 max-h-60 overflow-y-auto rounded-xl border p-3"
                      style={{ borderColor: gold.border }}
                    >
                      {selectedQuote.items_snapshot.map((item, idx: number) => (
                        <div
                          key={idx}
                          className="flex justify-between py-2 border-b border-foreground/10 last:border-0"
                        >
                          <div>
                            <span className="text-sm text-foreground">{item.name}</span>
                            <span className="text-xs text-foreground/40 ml-2">
                              x {item.quantity}
                            </span>
                          </div>
                          <span className="text-sm" style={{ color: gold.light }}>
                            {formatCurrency(item.total || item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ─── Email Controls for Quote ─── */}
                <div
                  className="mt-4 p-4 rounded-xl border"
                  style={{ borderColor: gold.border, background: gold.glow }}
                >
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-1">
                    Email Automation
                  </p>
                  <p className="mb-3 text-xs capitalize text-foreground/60">
                    Status: {selectedQuote.automation_status || 'active'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(selectedQuote.automation_status || 'active') === 'active' && (
                      <button
                        type="button"
                        onClick={() => void updateQuoteAutomation(selectedQuote, 'paused')}
                        disabled={automationBusyQuoteId === selectedQuote.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5 disabled:opacity-50"
                        style={{ borderColor: gold.border }}
                      >
                        {automationBusyQuoteId === selectedQuote.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Pause size={12} />
                        )}
                        Pause
                      </button>
                    )}
                    {selectedQuote.automation_status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => void updateQuoteAutomation(selectedQuote, 'active')}
                        disabled={automationBusyQuoteId === selectedQuote.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5 disabled:opacity-50"
                        style={{ borderColor: gold.border }}
                      >
                        {automationBusyQuoteId === selectedQuote.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Play size={12} />
                        )}
                        Resume
                      </button>
                    )}
                    {selectedQuote.automation_status !== 'cancelled' &&
                      selectedQuote.automation_status !== 'completed' && (
                        <button
                          type="button"
                          onClick={() => void updateQuoteAutomation(selectedQuote, 'cancelled')}
                          disabled={automationBusyQuoteId === selectedQuote.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border text-danger transition-all hover:bg-danger/10 disabled:opacity-50"
                          style={{ borderColor: 'rgba(239,68,68,0.35)' }}
                        >
                          {automationBusyQuoteId === selectedQuote.id ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <Ban size={12} />
                          )}
                          Stop permanently
                        </button>
                      )}
                    {selectedQuote.automation_status === 'cancelled' && (
                      <p className="text-xs text-danger">
                        This email sequence was stopped permanently.
                      </p>
                    )}
                    {selectedQuote.automation_status === 'completed' && (
                      <p className="text-xs text-foreground/50">This email sequence is complete.</p>
                    )}
                  </div>
                </div>

                <div
                  className="flex flex-wrap gap-3 pt-4 border-t"
                  style={{ borderColor: gold.border }}
                >
                  <Link
                    href={`/quote/build/${selectedQuote.token}`}
                    target="_blank"
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <ExternalLink size={12} className="inline mr-1" /> Open Quote
                  </Link>
                  <a
                    href={`mailto:${selectedQuote.customer_email}?subject=Your%20Quote%20from%20Events%20District&body=Hi%20${selectedQuote.customer_name || 'there'}%2C%0A%0AYour%20quote%20for%20${formatCurrency(selectedQuote.total_price)}%20is%20ready.%0A%0AView%20it%20here%3A%20${window.location.origin}/quote/build/${selectedQuote.token}%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                  <button
                    onClick={() => {
                      const newStatus = selectedQuote.status === 'active' ? 'contacted' : 'active'
                      updateQuoteStatus(selectedQuote.id, newStatus)
                      setSelectedQuote(null)
                    }}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    {selectedQuote.status === 'active' ? 'Mark Contacted' : 'Reactivate'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── CUSTOM REQUEST DETAIL MODAL ─── */}
      <AnimatePresence>
        {selectedRequest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedRequest(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="sticky top-0 bg-background border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: gold.metallic }}
                  >
                    <MessageSquare size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">Custom Request</h2>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(selectedRequest.status)}`}
                  >
                    {selectedRequest.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      updateCustomRequestStatus(
                        selectedRequest.id,
                        selectedRequest.status === 'pending' ? 'contacted' : 'pending'
                      )
                      setSelectedRequest(null)
                    }}
                    className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    {selectedRequest.status === 'pending' ? 'Mark Contacted' : 'Mark Pending'}
                  </button>
                  <button
                    onClick={() => setSelectedRequest(null)}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X size={18} className="text-foreground/50" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div
                  className="grid grid-cols-2 gap-4 pb-4 border-b"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Request ID
                    </p>
                    <p className="text-sm font-mono text-foreground">#{selectedRequest.id}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Date
                    </p>
                    <p className="text-sm text-foreground">
                      {formatDate(selectedRequest.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Event Type
                    </p>
                    <p className="text-sm text-foreground capitalize">
                      {selectedRequest.event_type || 'Other'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Guests
                    </p>
                    <p className="text-sm text-foreground">{selectedRequest.guest_count || '-'}</p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                    <User size={12} /> Customer
                  </p>
                  <div className="space-y-2">
                    <p>
                      <span className="text-foreground/40 text-sm">Name:</span>{' '}
                      <span className="text-foreground">{selectedRequest.customer_name}</span>
                    </p>
                    <p>
                      <span className="text-foreground/40 text-sm">Email:</span>{' '}
                      <span className="text-foreground">{selectedRequest.customer_email}</span>
                    </p>
                    {selectedRequest.customer_phone && (
                      <p>
                        <span className="text-foreground/40 text-sm">Phone:</span>{' '}
                        <span className="text-foreground">{selectedRequest.customer_phone}</span>
                      </p>
                    )}
                    {selectedRequest.event_date && (
                      <p>
                        <span className="text-foreground/40 text-sm">Event Date:</span>{' '}
                        <span className="text-foreground">
                          {formatDate(selectedRequest.event_date)}
                        </span>
                      </p>
                    )}
                    {selectedRequest.budget_range && (
                      <p>
                        <span className="text-foreground/40 text-sm">Budget:</span>{' '}
                        <span className="text-foreground">{selectedRequest.budget_range}</span>
                      </p>
                    )}
                  </div>
                </div>

                {selectedRequest.message && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                      <FileText size={12} /> Message
                    </p>
                    <div
                      className="rounded-xl p-4 border"
                      style={{ borderColor: gold.border, background: gold.glow }}
                    >
                      <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                        {selectedRequest.message}
                      </p>
                    </div>
                  </div>
                )}

                {selectedRequest.request_kind === 'assisted_quote' && (
                  <div className="flex flex-wrap gap-3 pt-4" style={{ borderColor: gold.border }}>
                    <Link
                      href={`/admin/quotes?requestId=${selectedRequest.id}`}
                      className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-black"
                      style={{ background: gold.metallic }}
                    >
                      <FileText size={12} /> Build quote from request
                    </Link>
                    {selectedRequest.quote_token && (
                      <Link
                        href={`/quote/build/${selectedRequest.quote_token}`}
                        target="_blank"
                        className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] uppercase tracking-widest"
                        style={{ borderColor: gold.border }}
                      >
                        Open saved quote
                      </Link>
                    )}
                  </div>
                )}

                <div
                  className="flex flex-wrap gap-3 pt-4 border-t"
                  style={{ borderColor: gold.border }}
                >
                  <a
                    href={`mailto:${selectedRequest.customer_email}?subject=Your%20Custom%20Quote%20Request%20-%20Events%20District&body=Hi%20${selectedRequest.customer_name}%2C%0A%0AThank%20you%20for%20your%20custom%20quote%20request.%0A%0AWe%27ll%20get%20back%20to%20you%20shortly%20with%20a%20personalized%20quote.%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                  <button
                    onClick={() => {
                      updateCustomRequestStatus(selectedRequest.id, 'contacted')
                      setSelectedRequest(null)
                    }}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <CheckCircle size={12} className="inline mr-1" /> Mark Contacted
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── CONSULTATION DETAIL MODAL ─── */}
      <AnimatePresence>
        {selectedConsultation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedConsultation(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="sticky top-0 bg-background border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: gold.metallic }}
                  >
                    <Calendar size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">
                    {selectedConsultation.source === 'portfolio_project'
                      ? 'Portfolio Project Enquiry'
                      : (REQUEST_KIND_LABELS[selectedConsultation.tier]?.label ??
                        'Consultation Request')}
                  </h2>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(selectedConsultation.status)}`}
                  >
                    {selectedConsultation.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {selectedConsultation.status === 'new' && (
                    <button
                      onClick={() => {
                        updateConsultationStatus(selectedConsultation.id, 'contacted')
                        setSelectedConsultation(null)
                      }}
                      className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider border transition-all hover:bg-foreground/5"
                      style={{ borderColor: gold.border }}
                    >
                      Mark Contacted
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedConsultation(null)}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X size={18} className="text-foreground/50" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div
                  className="grid grid-cols-2 gap-4 pb-4 border-b"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Request ID
                    </p>
                    <p className="text-sm font-mono text-foreground">#{selectedConsultation.id}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Date
                    </p>
                    <p className="text-sm text-foreground">
                      {formatDate(selectedConsultation.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      {REQUEST_KIND_LABELS[selectedConsultation.tier] ? 'Regarding' : 'Package'}
                    </p>
                    <p className="text-sm text-foreground">
                      {REQUEST_KIND_LABELS[selectedConsultation.tier] &&
                      selectedConsultation.tier_label === 'General Inquiry'
                        ? 'Not specified'
                        : selectedConsultation.tier_label}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Source
                    </p>
                    <p className="text-sm text-foreground">
                      {getSourceLabel(selectedConsultation.source)}
                    </p>
                  </div>
                  {selectedConsultation.source === 'portfolio_project' &&
                    getPortfolioProjectPath(selectedConsultation.message) && (
                      <div className="col-span-2">
                        <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                          Portfolio project
                        </p>
                        <a
                          href={getPortfolioProjectPath(selectedConsultation.message) ?? undefined}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm underline underline-offset-4"
                          style={{ color: gold.light }}
                        >
                          View {selectedConsultation.tier_label}
                        </a>
                      </div>
                    )}
                  {selectedConsultation.total > 0 && (
                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                        Total
                      </p>
                      <p className="text-sm" style={{ color: gold.light }}>
                        {formatCurrency(selectedConsultation.total)}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                    <User size={12} /> Customer
                  </p>
                  <div className="space-y-2">
                    <p>
                      <span className="text-foreground/40 text-sm">Name:</span>{' '}
                      <span className="text-foreground">{selectedConsultation.name}</span>
                    </p>
                    <p>
                      <span className="text-foreground/40 text-sm">Email:</span>{' '}
                      <span className="text-foreground">{selectedConsultation.email}</span>
                    </p>
                    {selectedConsultation.phone && (
                      <p>
                        <span className="text-foreground/40 text-sm">Phone:</span>{' '}
                        <span className="text-foreground">{selectedConsultation.phone}</span>
                      </p>
                    )}
                    {selectedConsultation.tier !== 'question' &&
                      selectedConsultation.tier !== 'general' && (
                        <>
                          <p>
                            <span className="text-foreground/40 text-sm">Guests:</span>{' '}
                            <span className="text-foreground">{selectedConsultation.guests}</span>
                          </p>
                          <p>
                            <span className="text-foreground/40 text-sm">Setup:</span>{' '}
                            <span className="text-foreground capitalize">
                              {selectedConsultation.setup}
                            </span>
                          </p>
                        </>
                      )}
                  </div>
                </div>

                {selectedConsultation.message && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                      <FileText size={12} /> Message
                    </p>
                    <div
                      className="rounded-xl p-4 border"
                      style={{ borderColor: gold.border, background: gold.glow }}
                    >
                      <p className="text-sm text-foreground/80 whitespace-pre-wrap">
                        {getConsultationMessage(selectedConsultation)}
                      </p>
                    </div>
                  </div>
                )}

                <div
                  className="flex flex-wrap gap-3 pt-4 border-t"
                  style={{ borderColor: gold.border }}
                >
                  <a
                    href={`mailto:${selectedConsultation.email}?subject=Consultation%20Request%20-%20${selectedConsultation.tier_label}%20Package%20-%20Events%20District&body=Hi%20${selectedConsultation.name}%2C%0A%0AThank%20you%20for%20your%20consultation%20request.%0A%0AWe%27ll%20get%20back%20to%20you%20shortly%20to%20schedule%20your%20consultation.%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                  {selectedConsultation.status === 'new' && (
                    <button
                      onClick={() => {
                        updateConsultationStatus(selectedConsultation.id, 'contacted')
                        setSelectedConsultation(null)
                      }}
                      className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                      style={{ borderColor: gold.border }}
                    >
                      <Phone size={12} className="inline mr-1" /> Mark Contacted
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── QUOTE REQUEST DETAIL MODAL ─── */}
      <AnimatePresence>
        {selectedQuoteRequest && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedQuoteRequest(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="sticky top-0 bg-background border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">Quote Email Request</h2>
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(selectedQuoteRequest.status)}`}
                  >
                    {selectedQuoteRequest.status}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedQuoteRequest(null)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                <div
                  className="grid grid-cols-2 gap-4 pb-4 border-b"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Request ID
                    </p>
                    <p className="text-sm font-mono text-foreground">#{selectedQuoteRequest.id}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Date
                    </p>
                    <p className="text-sm text-foreground">
                      {formatDate(selectedQuoteRequest.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Package
                    </p>
                    <p className="text-sm text-foreground">{selectedQuoteRequest.tier_label}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Total
                    </p>
                    <p className="text-sm" style={{ color: gold.light }}>
                      {formatCurrency(selectedQuoteRequest.total)}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                    <User size={12} /> Customer
                  </p>
                  <div className="space-y-2">
                    <p>
                      <span className="text-foreground/40 text-sm">Name:</span>{' '}
                      <span className="text-foreground">{selectedQuoteRequest.name}</span>
                    </p>
                    <p>
                      <span className="text-foreground/40 text-sm">Email:</span>{' '}
                      <span className="text-foreground">{selectedQuoteRequest.email}</span>
                    </p>
                    <p>
                      <span className="text-foreground/40 text-sm">Guests:</span>{' '}
                      <span className="text-foreground">{selectedQuoteRequest.guests}</span>
                    </p>
                    <p>
                      <span className="text-foreground/40 text-sm">Setup:</span>{' '}
                      <span className="text-foreground capitalize">
                        {selectedQuoteRequest.setup}
                      </span>
                    </p>
                  </div>
                </div>

                <div
                  className="flex flex-wrap gap-3 pt-4 border-t"
                  style={{ borderColor: gold.border }}
                >
                  <a
                    href={`mailto:${selectedQuoteRequest.email}?subject=Your%20${selectedQuoteRequest.tier_label}%20Package%20Quote%20-%20Events%20District&body=Hi%20${selectedQuoteRequest.name}%2C%0A%0AHere%20is%20your%20${selectedQuoteRequest.tier_label}%20package%20quote%20for%20${formatCurrency(selectedQuoteRequest.total)}.%0A%0AView%20your%20quote%20here%3A%20${window.location.origin}/quote%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                  <Link
                    href="/quote"
                    target="_blank"
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <ExternalLink size={12} className="inline mr-1" /> Open Quote Engine
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── EXPIRED QUOTE DETAIL MODAL ─── */}
      <AnimatePresence>
        {selectedExpiredQuote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedExpiredQuote(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="sticky top-0 bg-background border-b p-4 flex items-center justify-between"
                style={{ borderColor: gold.border }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: gold.metallic }}
                  >
                    <Clock size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">Expired Quote</h2>
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-500">
                    Expired
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          'Reactivate this quote for the customer? This will extend the expiry date by 15 days.'
                        )
                      ) {
                        reactivateQuote(selectedExpiredQuote.id)
                      }
                    }}
                    className="px-3 py-1.5 rounded-full text-[9px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <RefreshIcon size={12} className="inline mr-1" /> Reactivate
                  </button>
                  <button
                    onClick={() => setSelectedExpiredQuote(null)}
                    className="p-1 rounded-full hover:bg-foreground/10"
                  >
                    <X size={18} className="text-foreground/50" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div
                  className="grid grid-cols-2 gap-4 pb-4 border-b"
                  style={{ borderColor: gold.border }}
                >
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Customer
                    </p>
                    <p className="text-sm text-foreground">
                      {selectedExpiredQuote.customer_name || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Email
                    </p>
                    <p className="text-sm text-foreground">{selectedExpiredQuote.customer_email}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Phone
                    </p>
                    <p className="text-sm text-foreground">
                      {selectedExpiredQuote.customer_phone || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Total
                    </p>
                    <p className="text-sm" style={{ color: gold.light }}>
                      KES {selectedExpiredQuote.total_price.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Guests
                    </p>
                    <p className="text-sm text-foreground">{selectedExpiredQuote.guest_count}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Expired
                    </p>
                    <p className="text-sm text-foreground">
                      {new Date(selectedExpiredQuote.expires_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* ─── QUOTE LINK SECTION ─── */}
                <div className="pb-4 border-b" style={{ borderColor: gold.border }}>
                  <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-2">
                    Quote Link
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'}/quote/build/${selectedExpiredQuote.token}`}
                      className="flex-1 bg-transparent border-b border-foreground/20 py-1.5 text-sm text-foreground focus:outline-none"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'}/quote/build/${selectedExpiredQuote.token}`
                        )
                        alert('Quote link copied to clipboard!')
                      }}
                      className="p-1.5 rounded hover:bg-foreground/10 transition-colors"
                      title="Copy Link"
                    >
                      <Copy size={14} className="text-foreground/40" />
                    </button>
                  </div>
                  <div className="mt-2">
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">
                      Quote Token
                    </p>
                    <p className="text-sm font-mono text-foreground/60">
                      {selectedExpiredQuote.token}
                    </p>
                  </div>
                </div>

                {/* ─── ITEMS ─── */}
                {selectedExpiredQuote.items_snapshot &&
                  selectedExpiredQuote.items_snapshot.length > 0 && (
                    <div className="pb-4 border-b" style={{ borderColor: gold.border }}>
                      <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2">
                        <Package size={12} /> Items ({selectedExpiredQuote.items_snapshot.length})
                      </p>
                      <div
                        className="space-y-2 max-h-60 overflow-y-auto rounded-xl border p-3"
                        style={{ borderColor: gold.border }}
                      >
                        {selectedExpiredQuote.items_snapshot.map((item, idx: number) => (
                          <div
                            key={idx}
                            className="flex justify-between py-2 border-b border-foreground/10 last:border-0"
                          >
                            <div>
                              <span className="text-sm text-foreground">{item.name}</span>
                              <span className="text-xs text-foreground/40 ml-2">
                                x {item.quantity}
                              </span>
                            </div>
                            <span className="text-sm" style={{ color: gold.light }}>
                              KES {(item.total || item.unitPrice * item.quantity).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* ─── ACTIONS ─── */}
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={`mailto:${selectedExpiredQuote.customer_email}?subject=Your%20Expired%20Quote%20-%20Events%20District&body=Hi%20${selectedExpiredQuote.customer_name || 'there'}%2C%0A%0AWe%20noticed%20your%20quote%20has%20expired.%20We%27d%20still%20love%20to%20work%20with%20you!%0A%0APlease%20contact%20us%20for%20updated%20pricing%20or%20build%20a%20new%20quote%20here%3A%0A${process.env.NEXT_PUBLIC_BASE_URL || 'https://eventsdistrict.co.ke'}/quote/wedding%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                  <a
                    href={`https://wa.me/254768842000?text=Hi%2C%20I%20have%20an%20expired%20quote%20for%20${selectedExpiredQuote.customer_name || 'a customer'}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <MessageCircle size={12} className="inline mr-1" /> WhatsApp
                  </a>
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          'Reactivate this quote for the customer? This will extend the expiry date by 15 days.'
                        )
                      ) {
                        reactivateQuote(selectedExpiredQuote.id)
                        setSelectedExpiredQuote(null)
                      }
                    }}
                    className="flex-1 min-w-[120px] py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <RefreshIcon size={12} className="inline mr-1" /> Reactivate
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── EDIT MODAL ─── */}
      <AnimatePresence>
        {showEditModal && editingItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => {
              setShowEditModal(false)
              setEditingItem(null)
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-background border p-6"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-light text-foreground">Update Status</h2>
                <button
                  onClick={() => {
                    setShowEditModal(false)
                    setEditingItem(null)
                  }}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <p className="text-sm text-foreground/60 mb-4">
                Changing status for:{' '}
                <span className="text-foreground font-medium">
                  {'customer_name' in editingItem ? editingItem.customer_name : editingItem.name}
                </span>
              </p>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      if (editingType === 'quote') {
                        updateQuoteStatus(editingItem.id, 'contacted')
                      } else if (editingType === 'custom') {
                        updateCustomRequestStatus(editingItem.id, 'contacted')
                      } else if (editingType === 'consultation') {
                        updateConsultationStatus(editingItem.id, 'contacted')
                      }
                      setShowEditModal(false)
                      setEditingItem(null)
                    }}
                    className="py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-blue-500/10"
                    style={{ borderColor: gold.border }}
                  >
                    <Phone size={12} className="inline mr-1" /> Mark Contacted
                  </button>
                  <button
                    onClick={() => {
                      if (editingType === 'quote') {
                        updateQuoteStatus(editingItem.id, 'active')
                      } else if (editingType === 'custom') {
                        updateCustomRequestStatus(editingItem.id, 'pending')
                      } else if (editingType === 'consultation') {
                        updateConsultationStatus(editingItem.id, 'new')
                      }
                      setShowEditModal(false)
                      setEditingItem(null)
                    }}
                    className="py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border transition-all hover:bg-green-500/10"
                    style={{ borderColor: gold.border }}
                  >
                    <RefreshCw size={12} className="inline mr-1" /> Reset
                  </button>
                </div>

                <div className="border-t my-3" style={{ borderColor: gold.border }} />

                {['active', 'pending', 'contacted', 'expired', 'sent'].map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      if (editingType === 'quote') {
                        updateQuoteStatus(editingItem.id, status)
                      } else if (editingType === 'custom') {
                        updateCustomRequestStatus(editingItem.id, status)
                        setShowEditModal(false)
                        setEditingItem(null)
                      } else if (editingType === 'consultation') {
                        updateConsultationStatus(editingItem.id, status)
                        setShowEditModal(false)
                        setEditingItem(null)
                      } else {
                        setShowEditModal(false)
                        setEditingItem(null)
                      }
                    }}
                    className={`w-full py-2.5 rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5 ${
                      editingItem.status === status ? 'text-black' : ''
                    }`}
                    style={{
                      borderColor: editingItem.status === status ? gold.light : gold.border,
                      background: editingItem.status === status ? gold.metallic : 'transparent',
                    }}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
