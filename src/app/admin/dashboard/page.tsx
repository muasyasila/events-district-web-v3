'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Users, MessageSquare, Package, Calendar, Eye, Download, 
  Mail, Phone, CheckCircle, Clock, AlertCircle, LogOut,
  TrendingUp, Star, ArrowRight, ChevronDown, Filter, X,
  User, Calendar as CalendarIcon, DollarSign, Hash, FileText, ExternalLink
} from 'lucide-react'
import Link from 'next/link'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  shadow: 'rgba(212, 175, 55, 0.20)',
  glow: 'rgba(212, 175, 55, 0.07)',
  border: 'rgba(212, 175, 55, 0.25)',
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
  viewed_count: number
  pdf_downloaded: boolean
  created_at: string
  expires_at: string
  service_id: number
  setup_type: string
  items_snapshot: any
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
}

export default function AdminDashboard() {
  const router = useRouter()
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'quotes' | 'custom'>('quotes')
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null)
  const [stats, setStats] = useState({
    totalQuotes: 0,
    totalRevenue: 0,
    pendingRequests: 0,
    averageQuoteValue: 0
  })

  // Helper function to get service name and badge
  const getServiceInfo = (serviceId: number) => {
    const services: Record<number, { name: string; emoji: string; color: string; bg: string }> = {
      1: { name: 'Wedding', emoji: '💒', color: '#D4AF37', bg: 'rgba(212,175,55,0.15)' },
      2: { name: 'Birthday', emoji: '🎂', color: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
      3: { name: 'Graduation', emoji: '🎓', color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)' },
      4: { name: 'Picnic', emoji: '🧺', color: '#10B981', bg: 'rgba(16,185,129,0.15)' },
    }
    return services[serviceId] || { name: 'Unknown', emoji: '❓', color: '#666', bg: 'rgba(102,102,102,0.15)' }
  }

  useEffect(() => {
    // Check if admin is logged in
    const isLoggedIn = localStorage.getItem('admin_logged_in')
    if (!isLoggedIn) {
      router.push('/admin/login')
      return
    }
    
    fetchData()
  }, [])

  async function fetchData() {
    setLoading(true)
    try {
      // Fetch quotes
      const { data: quotesData, error: quotesError } = await supabase
        .from('quotes')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)
      
      if (quotesError) throw quotesError
      
      // Fetch custom quote requests
      const { data: customData, error: customError } = await supabase
        .from('custom_quote_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)
      
      if (customError) throw customError
      
      setQuotes(quotesData || [])
      setCustomRequests(customData || [])
      
      // Calculate stats
      const totalQuotes = quotesData?.length || 0
      const totalRevenue = quotesData?.reduce((sum, q) => sum + (q.total_price || 0), 0) || 0
      const pendingRequests = customData?.filter(r => r.status === 'pending').length || 0
      const averageQuoteValue = totalQuotes > 0 ? totalRevenue / totalQuotes : 0
      
      setStats({
        totalQuotes,
        totalRevenue,
        pendingRequests,
        averageQuoteValue
      })
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('admin_logged_in')
    router.push('/admin/login')
  }

  async function updateQuoteStatus(quoteId: number, newStatus: string) {
    const { error } = await supabase
      .from('quotes')
      .update({ status: newStatus })
      .eq('id', quoteId)
    
    if (!error) {
      fetchData()
      alert(`Quote marked as ${newStatus}`)
    }
  }

  async function updateCustomRequestStatus(requestId: number, newStatus: string) {
    const { error } = await supabase
      .from('custom_quote_requests')
      .update({ status: newStatus, contacted_at: new Date().toISOString() })
      .eq('id', requestId)
    
    if (!error) {
      fetchData()
      alert(`Request marked as ${newStatus}`)
    }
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
      {/* Header */}
      <div className="h-px w-full" style={{ background: gold.metallic }} />
      <div className="border-b" style={{ borderColor: gold.border }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
              <Package size={14} className="text-black" />
            </div>
            <h1 className="text-xl font-light text-foreground">Admin Dashboard</h1>
          </div>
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

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
          <div className="rounded-xl border p-5" style={{ borderColor: gold.border, background: gold.glow }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-light" style={{ color: gold.light }}>{stats.totalQuotes}</span>
              <Users size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Total Quotes</p>
          </div>
          
          <div className="rounded-xl border p-5" style={{ borderColor: gold.border, background: gold.glow }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-light" style={{ color: gold.light }}>KES {stats.totalRevenue.toLocaleString()}</span>
              <TrendingUp size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Total Value</p>
          </div>
          
          <div className="rounded-xl border p-5" style={{ borderColor: gold.border, background: gold.glow }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-light" style={{ color: gold.light }}>{stats.pendingRequests}</span>
              <MessageSquare size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Pending Requests</p>
          </div>
          
          <div className="rounded-xl border p-5" style={{ borderColor: gold.border, background: gold.glow }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl font-light" style={{ color: gold.light }}>KES {Math.round(stats.averageQuoteValue).toLocaleString()}</span>
              <Star size={18} className="text-foreground/40" />
            </div>
            <p className="text-xs text-foreground/40 uppercase tracking-wider">Avg Quote Value</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-4 mb-6 border-b" style={{ borderColor: gold.border }}>
          <button
            onClick={() => setActiveTab('quotes')}
            className={`px-4 py-2 text-xs font-medium transition-all relative ${
              activeTab === 'quotes' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            Quotes ({quotes.length})
            {activeTab === 'quotes' && (
              <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-px" style={{ background: gold.metallic }} />
            )}
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`px-4 py-2 text-xs font-medium transition-all relative ${
              activeTab === 'custom' ? 'text-foreground' : 'text-foreground/40'
            }`}
          >
            Custom Quote Requests ({customRequests.length})
            {activeTab === 'custom' && (
              <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-px" style={{ background: gold.metallic }} />
            )}
          </button>
        </div>

        {/* Quotes Table */}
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
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Service</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Date</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Customer</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Guests</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Total</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Views</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">PDF</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Status</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((quote) => {
                    const serviceInfo = getServiceInfo(quote.service_id || 1)
                    return (
                      <tr 
                        key={quote.id} 
                        className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors cursor-pointer"
                        onClick={() => setSelectedQuote(quote)}
                      >
                        {/* Service Column */}
                        <td className="py-3 px-4">
                          <span 
                            className="text-[9px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap"
                            style={{ background: serviceInfo.bg, color: serviceInfo.color }}
                          >
                            {serviceInfo.emoji} {serviceInfo.name}
                          </span>
                        </td>
                        {/* Date Column */}
                        <td className="py-3 px-4 text-xs text-foreground/60">
                          {new Date(quote.created_at).toLocaleDateString()}
                        </td>
                        {/* Customer Column */}
                        <td className="py-3 px-4">
                          <div>
                            <p className="text-sm text-foreground">{quote.customer_name || '—'}</p>
                            <p className="text-[10px] text-foreground/40">{quote.customer_email}</p>
                            {quote.customer_phone && (
                              <p className="text-[9px] text-foreground/30">{quote.customer_phone}</p>
                            )}
                          </div>
                        </td>
                        {/* Guests Column */}
                        <td className="py-3 px-4 text-sm text-foreground/60">{quote.guest_count}</td>
                        {/* Total Column */}
                        <td className="py-3 px-4">
                          <span className="text-sm font-medium" style={{ color: gold.light }}>
                            KES {quote.total_price.toLocaleString()}
                          </span>
                        </td>
                        {/* Views Column */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1">
                            <Eye size={10} className="text-foreground/30" />
                            <span className="text-xs text-foreground/60">{quote.viewed_count || 0}</span>
                          </div>
                        </td>
                        {/* PDF Column */}
                        <td className="py-3 px-4">
                          {quote.pdf_downloaded ? (
                            <CheckCircle size={12} className="text-green-500" />
                          ) : (
                            <span className="text-[9px] text-foreground/30">Not yet</span>
                          )}
                        </td>
                        {/* Status Column */}
                        <td className="py-3 px-4">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                            quote.status === 'active' ? 'bg-green-500/20 text-green-500' :
                            quote.status === 'contacted' ? 'bg-blue-500/20 text-blue-500' :
                            'bg-red-500/20 text-red-500'
                          }`}>
                            {quote.status}
                          </span>
                        </td>
                        {/* Actions Column */}
                        <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex gap-2">
                            <button
                              onClick={() => updateQuoteStatus(quote.id, 'contacted')}
                              className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                              style={{ borderColor: gold.border }}
                            >
                              Mark Contacted
                            </button>
                            <Link
                              href={`/quote/build/${quote.token}`}
                              target="_blank"
                              className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                              style={{ borderColor: gold.border }}
                            >
                              View Quote
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {quotes.length === 0 && (
                <div className="text-center py-12">
                  <Package size={32} className="mx-auto text-foreground/20 mb-3" />
                  <p className="text-sm text-foreground/40">No quotes yet</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Custom Requests Table */}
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
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Date</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Customer</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Event Type</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Guests</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Message</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Status</th>
                    <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customRequests.map((request) => (
                    <tr 
                      key={request.id} 
                      className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors cursor-pointer"
                      onClick={() => setSelectedRequest(request)}
                    >
                      <td className="py-3 px-4 text-xs text-foreground/60">
                        {new Date(request.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm text-foreground">{request.customer_name}</p>
                          <p className="text-[10px] text-foreground/40">{request.customer_email}</p>
                          {request.customer_phone && (
                            <p className="text-[9px] text-foreground/30">{request.customer_phone}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-foreground/60">
                        {request.event_type || '—'}
                      </td>
                      <td className="py-3 px-4 text-sm text-foreground/60">
                        {request.guest_count || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-xs text-foreground/60 max-w-xs truncate">
                          {request.message || '—'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                          request.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' :
                          request.status === 'contacted' ? 'bg-blue-500/20 text-blue-500' :
                          request.status === 'quoted' ? 'bg-green-500/20 text-green-500' :
                          'bg-red-500/20 text-red-500'
                        }`}>
                          {request.status}
                        </span>
                      </td>
                      <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-2 flex-wrap">
                          <button
                            onClick={() => updateCustomRequestStatus(request.id, 'contacted')}
                            className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                            style={{ borderColor: gold.border }}
                          >
                            Mark Contacted
                          </button>
                          <a
                            href={`mailto:${request.customer_email}`}
                            className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                            style={{ borderColor: gold.border }}
                          >
                            Email
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {customRequests.length === 0 && (
                <div className="text-center py-12">
                  <MessageSquare size={32} className="mx-auto text-foreground/20 mb-3" />
                  <p className="text-sm text-foreground/40">No custom quote requests yet</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quote Detail Modal */}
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
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-background border-b p-4 flex items-center justify-between" style={{ borderColor: gold.border }}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
                    <FileText size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">Quote Details</h2>
                </div>
                <button onClick={() => setSelectedQuote(null)} className="p-1 rounded-full hover:bg-foreground/10">
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>
              
              <div className="p-6 space-y-5">
                {/* Header Info */}
                <div className="grid grid-cols-2 gap-4 pb-4 border-b" style={{ borderColor: gold.border }}>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Quote ID</p>
                    <p className="text-sm font-mono text-foreground">{selectedQuote.token?.slice(-12)}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Date Created</p>
                    <p className="text-sm text-foreground">{new Date(selectedQuote.created_at).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Expires</p>
                    <p className="text-sm text-foreground">{new Date(selectedQuote.expires_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Service</p>
                    <p className="text-sm">
                      <span className="text-[9px] px-2 py-0.5 rounded-full" style={{ background: getServiceInfo(selectedQuote.service_id || 1).bg, color: getServiceInfo(selectedQuote.service_id || 1).color }}>
                        {getServiceInfo(selectedQuote.service_id || 1).emoji} {getServiceInfo(selectedQuote.service_id || 1).name}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Setup Type</p>
                    <p className="text-sm text-foreground">
                      {selectedQuote.setup_type === 'theater' ? '🎭 Theater Style' : selectedQuote.setup_type === 'restaurant' ? '🍽️ Restaurant Style' : '—'}
                    </p>
                  </div>
                </div>

                {/* Customer Info */}
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2"><User size={12} /> Customer Information</p>
                  <div className="space-y-2">
                    <p><span className="text-foreground/40 text-sm">Name:</span> <span className="text-foreground">{selectedQuote.customer_name || '—'}</span></p>
                    <p><span className="text-foreground/40 text-sm">Email:</span> <span className="text-foreground">{selectedQuote.customer_email}</span></p>
                    {selectedQuote.customer_phone && (
                      <p><span className="text-foreground/40 text-sm">Phone:</span> <span className="text-foreground">{selectedQuote.customer_phone}</span></p>
                    )}
                    <p><span className="text-foreground/40 text-sm">Guests:</span> <span className="text-foreground">{selectedQuote.guest_count}</span></p>
                  </div>
                </div>

                {/* Items */}
                {selectedQuote.items_snapshot && selectedQuote.items_snapshot.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2"><Package size={12} /> Items ({selectedQuote.items_snapshot.length})</p>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {selectedQuote.items_snapshot.map((item: any, idx: number) => (
                        <div key={idx} className="flex justify-between py-2 border-b border-foreground/10">
                          <div>
                            <span className="text-sm text-foreground">{item.name}</span>
                            <span className="text-xs text-foreground/40 ml-2">× {item.quantity}</span>
                          </div>
                          <span className="text-sm" style={{ color: gold.light }}>KES {item.total?.toLocaleString() || (item.unitPrice * item.quantity).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Total */}
                <div className="pt-3 border-t flex justify-between items-center" style={{ borderColor: gold.border }}>
                  <span className="text-base font-medium text-foreground">Total</span>
                  <span className="text-xl font-light" style={{ color: gold.light }}>KES {selectedQuote.total_price.toLocaleString()}</span>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Link
                    href={`/quote/build/${selectedQuote.token}`}
                    target="_blank"
                    className="flex-1 py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <ExternalLink size={12} className="inline mr-1" /> View Full Quote
                  </Link>
                  <a
                    href={`mailto:${selectedQuote.customer_email}?subject=Your%20Quote%20from%20Events%20District&body=Hi%20${selectedQuote.customer_name || 'there'}%2C%0A%0AYour%20quote%20for%20KES%20${selectedQuote.total_price.toLocaleString()}%20is%20ready.%0A%0AView%20it%20here%3A%20${window.location.origin}/quote/build/${selectedQuote.token}%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Request Detail Modal */}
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
              onClick={e => e.stopPropagation()}
            >
              <div className="sticky top-0 bg-background border-b p-4 flex items-center justify-between" style={{ borderColor: gold.border }}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: gold.metallic }}>
                    <MessageSquare size={14} className="text-black" />
                  </div>
                  <h2 className="text-lg font-light text-foreground">Custom Quote Request</h2>
                </div>
                <button onClick={() => setSelectedRequest(null)} className="p-1 rounded-full hover:bg-foreground/10">
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>
              
              <div className="p-6 space-y-5">
                {/* Header Info */}
                <div className="grid grid-cols-2 gap-4 pb-4 border-b" style={{ borderColor: gold.border }}>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Request ID</p>
                    <p className="text-sm font-mono text-foreground">#{selectedRequest.id}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Date Received</p>
                    <p className="text-sm text-foreground">{new Date(selectedRequest.created_at).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Event Type</p>
                    <p className="text-sm text-foreground capitalize">{selectedRequest.event_type || 'Other'}</p>
                  </div>
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-foreground/40 mb-1">Status</p>
                    <p className="text-sm">
                      <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                        selectedRequest.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' :
                        selectedRequest.status === 'contacted' ? 'bg-blue-500/20 text-blue-500' :
                        'bg-green-500/20 text-green-500'
                      }`}>
                        {selectedRequest.status}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Customer Info */}
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2"><User size={12} /> Customer Information</p>
                  <div className="space-y-2">
                    <p><span className="text-foreground/40 text-sm">Name:</span> <span className="text-foreground">{selectedRequest.customer_name}</span></p>
                    <p><span className="text-foreground/40 text-sm">Email:</span> <span className="text-foreground">{selectedRequest.customer_email}</span></p>
                    {selectedRequest.customer_phone && (
                      <p><span className="text-foreground/40 text-sm">Phone:</span> <span className="text-foreground">{selectedRequest.customer_phone}</span></p>
                    )}
                    {selectedRequest.guest_count && (
                      <p><span className="text-foreground/40 text-sm">Guests:</span> <span className="text-foreground">{selectedRequest.guest_count}</span></p>
                    )}
                    {selectedRequest.event_date && (
                      <p><span className="text-foreground/40 text-sm">Event Date:</span> <span className="text-foreground">{new Date(selectedRequest.event_date).toLocaleDateString()}</span></p>
                    )}
                    {selectedRequest.budget_range && (
                      <p><span className="text-foreground/40 text-sm">Budget:</span> <span className="text-foreground">{selectedRequest.budget_range}</span></p>
                    )}
                  </div>
                </div>

                {/* Message */}
                {selectedRequest.message && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-foreground/40 mb-3 flex items-center gap-2"><FileText size={12} /> Customer Message</p>
                    <div className="rounded-xl p-4 border" style={{ borderColor: gold.border, background: gold.glow }}>
                      <p className="text-sm text-foreground/80 whitespace-pre-wrap">{selectedRequest.message}</p>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => {
                      updateCustomRequestStatus(selectedRequest.id, 'contacted')
                      setSelectedRequest(null)
                    }}
                    className="flex-1 py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-medium border transition-all hover:bg-foreground/5"
                    style={{ borderColor: gold.border }}
                  >
                    <CheckCircle size={12} className="inline mr-1" /> Mark Contacted
                  </button>
                  <a
                    href={`mailto:${selectedRequest.customer_email}?subject=Your%20Custom%20Quote%20Request%20-%20Events%20District&body=Hi%20${selectedRequest.customer_name}%2C%0A%0AThank%20you%20for%20your%20custom%20quote%20request.%0A%0AWe%27ll%20get%20back%20to%20you%20shortly%20with%20a%20personalized%20quote.%0A%0ABest%20regards%2C%0AEvents%20District%20Team`}
                    className="flex-1 py-2.5 text-center rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Mail size={12} className="inline mr-1" /> Email Customer
                  </a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}