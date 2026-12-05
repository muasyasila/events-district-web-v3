'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml'
import { wrapInEmailTemplate } from '@/lib/emailStyles'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Edit2,
  X,
  Check,
  Eye,
  Mail,
  Users,
  Clock,
  Search,
  RefreshCw,
  FileText,
  Inbox,
  Send as SendIcon,
  ChevronLeft,
  ChevronRight,
  BarChart3,
} from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  border: 'rgba(212, 175, 55, 0.25)',
  glow: 'rgba(212, 175, 55, 0.07)',
}

// ─── Types ────────────────────────────────────────────────────────────────────
type EmailTemplate = {
  id: number
  slug: string
  name: string
  subject_template: string
  html_template: string
  description: string
  is_active: boolean
  created_at: string
}

type EmailQueueItem = {
  id: number
  quote_token: string
  customer_email: string
  customer_name: string
  email_type: string
  scheduled_for: string
  status: 'pending' | 'sent' | 'failed'
  sent_at: string | null
  subject: string | null
  html_content: string | null
  created_at: string
}

const EMAIL_PAGE_SIZE = 30

type NewsletterSubscriber = {
  id: number
  email: string
  name: string
  source: string
  status: string
  subscribed_at: string
}

type NewsletterCampaign = {
  id: number
  name: string
  subject: string
  html_content: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled'
  scheduled_for: string
  sent_count: number
  open_count: number
  click_count: number
  created_at: string
  sent_at: string
}

// ─── Placeholders for email templates ──────────────────────────────────────
const PLACEHOLDERS = [
  { key: '{{name}}', description: 'Customer name' },
  { key: '{{total}}', description: 'Quote total amount' },
  { key: '{{link}}', description: 'Private quote link' },
  { key: '{{expires_at}}', description: 'Quote expiration date' },
]

// ─── Main Component ─────────────────────────────────────────────────────────
export default function AdminEmailTemplatesPage() {
  // ── State ──
  const [activeTab, setActiveTab] = useState<'templates' | 'history' | 'analytics'>('templates')
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [emailHistory, setEmailHistory] = useState<EmailQueueItem[]>([])
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([])
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([])
  const [stats, setStats] = useState({ totalSent: 0, pending: 0, failed: 0, subscribers: 0 })
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [sending, setSending] = useState(false)
  const [previewHtml, setPreviewHtml] = useState<string | null>(null)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [showComposeModal, setShowComposeModal] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null)
  const [emailPage, setEmailPage] = useState(1)
  const [emailTotal, setEmailTotal] = useState(0)
  const [focusedEmail, setFocusedEmail] = useState<EmailQueueItem | null>(null)

  // ── Template Form ──
  const [templateForm, setTemplateForm] = useState({
    slug: '',
    name: '',
    subject_template: '',
    html_template: '',
    description: '',
    is_active: true,
  })

  // ── Compose Form ──
  const [composeForm, setComposeForm] = useState({
    to: 'all',
    specificEmail: '',
    subject: '',
    html_content: '',
    schedule: '',
    sendNow: true,
  })

  // ── Fetch Data ──
  useEffect(() => {
    fetchAllData()
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initialize the tab from the notification deep link
    if (params.get('tab') === 'history') setActiveTab('history')
    const focus = Number(params.get('focus'))
    if (!Number.isFinite(focus)) return
    supabase
      .from('email_queue')
      .select('*')
      .eq('id', focus)
      .maybeSingle()
      .then(({ data }) => setFocusedEmail(data))
  }, [])

  useEffect(() => {
    fetchEmailHistory()
  }, [emailPage, searchTerm, selectedStatus])

  async function fetchAllData() {
    setLoading(true)
    await Promise.all([fetchTemplates(), fetchSubscribers(), fetchCampaigns(), fetchStats()])
    setLoading(false)
  }

  async function fetchTemplates() {
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .order('name', { ascending: true })
    if (!error && data) setTemplates(data)
  }

  async function fetchEmailHistory() {
    let query = supabase
      .from('email_queue')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((emailPage - 1) * EMAIL_PAGE_SIZE, emailPage * EMAIL_PAGE_SIZE - 1)

    if (selectedStatus !== 'all') query = query.eq('status', selectedStatus)
    if (searchTerm) {
      const search = searchTerm.replace(/[%(),]/g, '')
      query = query.or(`customer_email.ilike.%${search}%,customer_name.ilike.%${search}%`)
    }

    const { data, error, count } = await query
    if (!error && data) {
      setEmailHistory(data)
      setEmailTotal(count || 0)
    }
  }

  async function fetchSubscribers() {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .eq('status', 'active')
      .order('subscribed_at', { ascending: false })
      .limit(50)
    if (!error && data) setSubscribers(data)
  }

  async function fetchCampaigns() {
    const { data, error } = await supabase
      .from('newsletter_campaigns')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20)
    if (!error && data) setCampaigns(data)
  }

  async function fetchStats() {
    const { count: sentCount } = await supabase
      .from('email_queue')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent')

    const { count: pendingCount } = await supabase
      .from('email_queue')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')

    const { count: failedCount } = await supabase
      .from('email_queue')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'failed')

    const { count: subscriberCount } = await supabase
      .from('newsletter_subscribers')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active')

    setStats({
      totalSent: sentCount || 0,
      pending: pendingCount || 0,
      failed: failedCount || 0,
      subscribers: subscriberCount || 0,
    })
  }

  // ── Template CRUD ──
  async function handleTemplateSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (editingTemplate) {
      const { error } = await supabase
        .from('email_templates')
        .update({ ...templateForm, updated_at: new Date().toISOString() })
        .eq('id', editingTemplate.id)
      if (!error) {
        alert('Template updated!')
        setShowTemplateModal(false)
        fetchTemplates()
      } else {
        alert('Error updating template: ' + error.message)
      }
    } else {
      const { error } = await supabase.from('email_templates').insert([templateForm])
      if (!error) {
        alert('Template created!')
        setShowTemplateModal(false)
        fetchTemplates()
      } else {
        alert('Error creating template: ' + error.message)
      }
    }
  }

  // ── Send Email ──
  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)

    try {
      let recipients: string[] = []

      if (composeForm.to === 'all') {
        const { data } = await supabase
          .from('newsletter_subscribers')
          .select('email, name')
          .eq('status', 'active')
        recipients = data?.map((s) => s.email) || []
      } else if (composeForm.to === 'specific' && composeForm.specificEmail) {
        recipients = [composeForm.specificEmail]
      }

      if (recipients.length === 0) {
        alert('No recipients found!')
        setSending(false)
        return
      }

      // ─── For specific email, send directly ──────────────────────────────
      if (composeForm.to === 'specific') {
        try {
          const response = await adminFetch('/api/email/send-direct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: recipients[0],
              subject: composeForm.subject,
              html: composeForm.html_content,
              schedule: composeForm.schedule || null,
              name: 'there', // You can make this dynamic later
            }),
          })

          const result = await response.json()

          if (result.success) {
            alert(`Email sent to ${result.recipient || recipients[0]}!`)
            setShowComposeModal(false)
            setComposeForm({
              to: 'all',
              specificEmail: '',
              subject: '',
              html_content: '',
              schedule: '',
              sendNow: true,
            })
            fetchAllData()
          } else {
            const errorMsg = result.error || result.details || 'Unknown error'
            alert('Error sending email: ' + errorMsg)
          }
        } catch (error) {
          alert(
            'Error sending email: ' + (error instanceof Error ? error.message : 'Unknown error')
          )
        }
        setSending(false)
        return
      }

      // ─── For all subscribers: create the campaign directly (admin CRUD -
      // RLS is the boundary, not a Route Handler; the anon-key server route
      // this used to call can't satisfy an admin-gated INSERT policy since
      // requireAdmin() doesn't forward the session into the DB client) ────
      const isFutureSchedule =
        Boolean(composeForm.schedule) && new Date(composeForm.schedule) > new Date()

      const { data: campaign, error: campaignError } = await supabase
        .from('newsletter_campaigns')
        .insert({
          name: composeForm.subject || 'Newsletter Campaign',
          subject: composeForm.subject,
          html_content: composeForm.html_content,
          status: isFutureSchedule ? 'scheduled' : 'draft',
          scheduled_for: isFutureSchedule ? composeForm.schedule : null,
          sent_count: 0,
          open_count: 0,
        })
        .select('id, status')
        .single()

      if (campaignError || !campaign) {
        alert('Error creating campaign: ' + (campaignError?.message || 'Unknown error'))
        setSending(false)
        return
      }

      // A scheduled campaign is picked up automatically by the cron-driven
      // queue processor when its time arrives - nothing more to do here.
      if (campaign.status === 'scheduled') {
        alert(`Campaign scheduled for ${new Date(composeForm.schedule).toLocaleString()}`)
        setShowComposeModal(false)
        setComposeForm({
          to: 'all',
          specificEmail: '',
          subject: '',
          html_content: '',
          schedule: '',
          sendNow: true,
        })
        fetchAllData()
        setSending(false)
        return
      }

      // Otherwise queue it for immediate delivery - sending is no longer
      // instant/synchronous; it goes out as the email queue drains.
      const sendResponse = await adminFetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId: campaign.id,
        }),
      })

      const sendResult = await sendResponse.json()

      if (sendResult.success) {
        alert(
          `Queued for ${sendResult.queued ?? recipients.length} recipient(s). Delivery happens in the background as the email queue processes.`
        )
        setShowComposeModal(false)
        setComposeForm({
          to: 'all',
          specificEmail: '',
          subject: '',
          html_content: '',
          schedule: '',
          sendNow: true,
        })
        fetchAllData()
      } else {
        alert('Error sending email: ' + (sendResult.error || 'Unknown error'))
      }
    } catch (error) {
      alert('Error sending email: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
    setSending(false)
  }

  // ── Helpers ──
  function getStatusColor(status: string) {
    switch (status) {
      case 'sent':
        return 'bg-green-500/20 text-green-500'
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-500'
      case 'failed':
        return 'bg-red-500/20 text-red-500'
      default:
        return 'bg-gray-500/20 text-gray-500'
    }
  }

  function insertPlaceholder(key: string) {
    setTemplateForm((prev) => ({
      ...prev,
      html_template: prev.html_template + key,
    }))
  }

  function previewTemplate(html: string) {
    const content = html
      .replace(/\{\{name\}\}/g, 'Jane Doe')
      .replace(/\{\{total\}\}/g, '125,000')
      .replace(/\{\{link\}\}/g, 'https://eventsdistrict.co.ke/quote/build/abc123')
      .replace(/\{\{expires_at\}\}/g, '15 June 2026')
    setPreviewHtml(wrapInEmailTemplate(content, 'Events District Email Preview'))
  }

  const filteredHistory = emailHistory
  const emailPageCount = Math.max(1, Math.ceil(emailTotal / EMAIL_PAGE_SIZE))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      {/* ─── HEADER ─── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-light text-foreground">Email Management</h1>
          <p className="text-foreground/40 text-sm mt-1">
            Manage templates, send emails, and track performance
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchAllData}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
            style={{ borderColor: gold.border }}
          >
            <RefreshCw size={12} /> Refresh
          </button>
          <button
            onClick={() => {
              setEditingTemplate(null)
              setTemplateForm({
                slug: '',
                name: '',
                subject_template: '',
                html_template: '',
                description: '',
                is_active: true,
              })
              setShowTemplateModal(true)
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
            style={{ background: gold.metallic }}
          >
            <Plus size={14} /> New Template
          </button>
          <button
            onClick={() => setShowComposeModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
            style={{ background: gold.metallic }}
          >
            <SendIcon size={14} /> Compose
          </button>
        </div>
      </div>

      {/* ─── STATS ─── */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center justify-between">
            <p className="text-2xl font-light" style={{ color: gold.light }}>
              {stats.totalSent}
            </p>
            <Mail size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Total Sent</p>
        </div>
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center justify-between">
            <p className="text-2xl font-light" style={{ color: gold.light }}>
              {stats.subscribers}
            </p>
            <Users size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Subscribers</p>
        </div>
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center justify-between">
            <p className="text-2xl font-light" style={{ color: gold.light }}>
              {stats.pending}
            </p>
            <Clock size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Pending Queue</p>
        </div>
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: gold.border, background: gold.glow }}
        >
          <div className="flex items-center justify-between">
            <p className="text-2xl font-light" style={{ color: gold.light }}>
              {campaigns.filter((c) => c.status === 'sent').length}
            </p>
            <FileText size={18} className="text-foreground/40" />
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Campaigns Sent</p>
        </div>
      </div>

      {/* ─── TABS ─── */}
      <div className="flex gap-4 mb-6 border-b flex-wrap" style={{ borderColor: gold.border }}>
        <button
          onClick={() => setActiveTab('templates')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'templates' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          <FileText size={14} className="mr-1 inline" aria-hidden="true" />
          Templates ({templates.length})
          {activeTab === 'templates' && (
            <motion.div
              layoutId="tab-indicator"
              className="absolute bottom-0 left-0 right-0 h-px"
              style={{ background: gold.metallic }}
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'history' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          <Inbox size={14} className="mr-1 inline" aria-hidden="true" />
          History ({emailHistory.length})
          {activeTab === 'history' && (
            <motion.div
              layoutId="tab-indicator"
              className="absolute bottom-0 left-0 right-0 h-px"
              style={{ background: gold.metallic }}
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'analytics' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          <BarChart3 size={14} className="mr-1 inline" aria-hidden="true" />
          Analytics
          {activeTab === 'analytics' && (
            <motion.div
              layoutId="tab-indicator"
              className="absolute bottom-0 left-0 right-0 h-px"
              style={{ background: gold.metallic }}
            />
          )}
        </button>
      </div>

      {/* ─── TAB: TEMPLATES ─── */}
      {activeTab === 'templates' && (
        <div className="grid gap-4">
          {templates.map((template) => (
            <div
              key={template.id}
              className="rounded-xl border p-5"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-lg font-light text-foreground">{template.name}</h3>
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-full ${
                        template.is_active
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-red-500/20 text-red-500'
                      }`}
                    >
                      {template.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">
                      {template.slug}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/40 mt-1">{template.description}</p>
                  <p className="text-xs text-foreground/30 mt-2">
                    Subject: <span className="text-foreground/50">{template.subject_template}</span>
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => previewTemplate(template.html_template)}
                      className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                      style={{ borderColor: gold.border }}
                    >
                      <Eye size={10} className="inline mr-1" /> Preview
                    </button>
                    <button
                      onClick={() => {
                        setEditingTemplate(template)
                        setTemplateForm({
                          slug: template.slug,
                          name: template.name,
                          subject_template: template.subject_template,
                          html_template: template.html_template,
                          description: template.description || '',
                          is_active: template.is_active,
                        })
                        setShowTemplateModal(true)
                      }}
                      className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                      style={{ borderColor: gold.border }}
                    >
                      <Edit2 size={10} className="inline mr-1" /> Edit
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="text-center py-12">
              <Mail size={32} className="mx-auto text-foreground/20 mb-3" />
              <p className="text-sm text-foreground/40">
                No templates yet. Click &quot;New Template&quot; to create one.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB: HISTORY ─── */}
      {activeTab === 'history' && (
        <div>
          {focusedEmail && (
            <div
              className="mb-4 rounded-xl border p-5"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <p className="text-[10px] uppercase tracking-wider text-foreground/40">
                Notification source
              </p>
              <h3 className="mt-2 text-lg font-light text-foreground">
                Email delivery #{focusedEmail.id}
              </h3>
              <div className="mt-3 grid gap-2 text-sm text-foreground/70 sm:grid-cols-2">
                <p>
                  <strong>Recipient:</strong> {focusedEmail.customer_email}
                </p>
                <p>
                  <strong>Status:</strong> {focusedEmail.status}
                </p>
                <p>
                  <strong>Type:</strong> {focusedEmail.email_type.replace(/_/g, ' ')}
                </p>
                <p>
                  <strong>Subject:</strong> {focusedEmail.subject || 'Not recorded'}
                </p>
                <p>
                  <strong>Created:</strong> {new Date(focusedEmail.created_at).toLocaleString()}
                </p>
                <p>
                  <strong>Sent:</strong>{' '}
                  {focusedEmail.sent_at
                    ? new Date(focusedEmail.sent_at).toLocaleString()
                    : 'Not sent'}
                </p>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30"
                />
                <input
                  type="text"
                  placeholder="Search by email or name..."
                  value={searchTerm}
                  onChange={(e) => {
                    setEmailPage(1)
                    setSearchTerm(e.target.value)
                  }}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                />
              </div>
            </div>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setEmailPage(1)
                setSelectedStatus(e.target.value)
              }}
              className="bg-transparent border-b border-foreground/20 py-2 px-3 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
            >
              <option value="all" className="bg-background">
                All Status
              </option>
              <option value="sent" className="bg-background">
                Sent
              </option>
              <option value="pending" className="bg-background">
                Pending
              </option>
              <option value="failed" className="bg-background">
                Failed
              </option>
            </select>
            <button
              onClick={async () => {
                try {
                  const res = await fetch('/api/process-emails')
                  const data = await res.json()
                  alert(`Processed ${data.processed || 0} emails`)
                  fetchAllData()
                } catch {
                  alert('Error processing queue')
                }
              }}
              className="px-4 py-2 rounded-full text-[9px] uppercase tracking-wider font-bold text-black"
              style={{ background: gold.metallic }}
            >
              <SendIcon size={10} className="inline mr-1" /> Process Queue
            </button>
          </div>

          <div className="rounded-xl border overflow-hidden" style={{ borderColor: gold.border }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: gold.border }}>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                    #
                  </th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                    Date
                  </th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                    Customer
                  </th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                    Type
                  </th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">
                    Scheduled
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item, index) => (
                  <tr
                    key={item.id}
                    className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors"
                  >
                    <td className="py-3 px-4 text-xs text-foreground/40">{index + 1}</td>
                    <td className="py-3 px-4 text-xs text-foreground/60">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-sm text-foreground">{item.customer_name || '-'}</p>
                      <p className="text-[10px] text-foreground/40">{item.customer_email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500 capitalize">
                        {item.email_type.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-foreground/40">
                      <p>{item.sent_at ? new Date(item.sent_at).toLocaleString() : 'Not sent'}</p>
                      <p className="mt-1 max-w-[260px] truncate text-[10px] text-foreground/30">
                        {item.subject ||
                          `Scheduled ${new Date(item.scheduled_for).toLocaleDateString()}`}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredHistory.length === 0 && (
              <div className="text-center py-12">
                <Inbox size={32} className="mx-auto text-foreground/20 mb-3" />
                <p className="text-sm text-foreground/40">No emails found</p>
              </div>
            )}
          </div>
          {emailPageCount > 1 && (
            <div className="flex items-center justify-between gap-3 pt-4">
              <p className="text-xs text-foreground/40">
                Showing {(emailPage - 1) * EMAIL_PAGE_SIZE + 1}-
                {Math.min(emailPage * EMAIL_PAGE_SIZE, emailTotal)} of {emailTotal} emails
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={emailPage === 1}
                  onClick={() => setEmailPage((page) => page - 1)}
                  className="rounded-full border p-2 disabled:opacity-30"
                  style={{ borderColor: gold.border }}
                  aria-label="Previous email page"
                >
                  <ChevronLeft size={14} />
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: emailPageCount }, (_, index) => index + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setEmailPage(page)}
                      aria-label={`Go to email page ${page}`}
                      aria-current={emailPage === page ? 'page' : undefined}
                      className={`h-7 min-w-7 rounded-full px-2 text-xs transition-colors ${
                        emailPage === page
                          ? 'text-black'
                          : 'text-foreground/50 hover:bg-foreground/5'
                      }`}
                      style={emailPage === page ? { background: gold.metallic } : undefined}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={emailPage === emailPageCount}
                  onClick={() => setEmailPage((page) => page + 1)}
                  className="rounded-full border p-2 disabled:opacity-30"
                  style={{ borderColor: gold.border }}
                  aria-label="Next email page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB: ANALYTICS ─── */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div
              className="rounded-xl border p-5"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <h4 className="text-xs uppercase tracking-wider text-foreground/40 mb-3">
                <BarChart3 size={13} className="mr-1 inline" aria-hidden="true" />
                Email Type Breakdown
              </h4>
              <div className="space-y-2">
                {Object.entries(
                  emailHistory.reduce((acc: Record<string, number>, item) => {
                    acc[item.email_type] = (acc[item.email_type] || 0) + 1
                    return acc
                  }, {})
                ).length === 0 ? (
                  <p className="text-sm text-foreground/40">No data yet</p>
                ) : (
                  Object.entries(
                    emailHistory.reduce((acc: Record<string, number>, item) => {
                      acc[item.email_type] = (acc[item.email_type] || 0) + 1
                      return acc
                    }, {})
                  ).map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <span className="text-sm text-foreground/60 capitalize">
                        {type.replace(/_/g, ' ')}
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="w-32 h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              background: gold.metallic,
                              width: `${Math.min(((count as number) / emailHistory.length) * 100, 100)}%`,
                            }}
                          />
                        </div>
                        <span className="text-sm text-foreground">{count as number}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div
              className="rounded-xl border p-5"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <h4 className="text-xs uppercase tracking-wider text-foreground/40 mb-3">
                <BarChart3 size={13} className="mr-1 inline" aria-hidden="true" />
                Campaign Performance
              </h4>
              <div className="space-y-3">
                {campaigns
                  .filter((c) => c.status === 'sent')
                  .slice(0, 5)
                  .map((campaign) => (
                    <div
                      key={campaign.id}
                      className="flex justify-between items-center p-2 border-b border-foreground/10"
                    >
                      <div>
                        <p className="text-sm text-foreground">{campaign.name}</p>
                        <p className="text-[10px] text-foreground/40">
                          {new Date(campaign.sent_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm" style={{ color: gold.light }}>
                          {campaign.sent_count}
                        </p>
                        <p className="text-[10px] text-foreground/40">sent</p>
                      </div>
                    </div>
                  ))}
                {campaigns.filter((c) => c.status === 'sent').length === 0 && (
                  <p className="text-sm text-foreground/40">No campaigns sent yet</p>
                )}
              </div>
            </div>
          </div>

          <div
            className="rounded-xl border p-5"
            style={{ borderColor: gold.border, background: gold.glow }}
          >
            <h4 className="text-xs uppercase tracking-wider text-foreground/40 mb-3">
              <Users size={13} className="mr-1 inline" aria-hidden="true" />
              Subscribers
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-green-500/5 border border-green-500/20 text-center">
                <p className="text-xl font-light text-green-500">{stats.subscribers}</p>
                <p className="text-[10px] text-foreground/40">Total Active</p>
              </div>
              <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/20 text-center">
                <p className="text-xl font-light text-blue-500">
                  {subscribers.filter((s) => s.source === 'website').length}
                </p>
                <p className="text-[10px] text-foreground/40">Website Signups</p>
              </div>
              <div className="p-3 rounded-lg bg-purple-500/5 border border-purple-500/20 text-center">
                <p className="text-xl font-light text-purple-500">
                  {subscribers.filter((s) => s.source === 'checklist').length}
                </p>
                <p className="text-[10px] text-foreground/40">Checklist Leads</p>
              </div>
              <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-center">
                <p className="text-xl font-light text-amber-500">
                  {subscribers.filter((s) => s.source === 'quote').length}
                </p>
                <p className="text-[10px] text-foreground/40">Quote Leads</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── PREVIEW MODAL ─── */}
      <AnimatePresence>
        {previewHtml && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setPreviewHtml(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-2xl bg-white p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-light text-black">Email Preview</h3>
                <button
                  onClick={() => setPreviewHtml(null)}
                  className="p-1 rounded-full hover:bg-black/5"
                >
                  <X size={18} className="text-black/50" />
                </button>
              </div>
              <div dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(previewHtml) }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── TEMPLATE MODAL ─── */}
      <AnimatePresence>
        {showTemplateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowTemplateModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b p-4 flex items-center justify-between sticky top-0 bg-background z-10"
                style={{ borderColor: gold.border }}
              >
                <h2 className="text-lg font-light text-foreground">
                  {editingTemplate ? 'Edit Template' : 'New Template'}
                </h2>
                <button
                  onClick={() => setShowTemplateModal(false)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <form onSubmit={handleTemplateSubmit} className="p-5 space-y-4">
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Slug *</label>
                  <input
                    type="text"
                    value={templateForm.slug}
                    onChange={(e) =>
                      setTemplateForm({
                        ...templateForm,
                        slug: e.target.value.toLowerCase().replace(/\s+/g, '_'),
                      })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                  <p className="text-[9px] text-foreground/30 mt-1">
                    e.g., quote_ready, discount_offer
                  </p>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Template Name *</label>
                  <input
                    type="text"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">
                    Subject Template *
                  </label>
                  <input
                    type="text"
                    value={templateForm.subject_template}
                    onChange={(e) =>
                      setTemplateForm({ ...templateForm, subject_template: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                  <p className="text-[9px] text-foreground/30 mt-1">
                    Use {'{{name}}'}, {'{{total}}'}, {'{{link}}'}
                  </p>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Placeholders</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {PLACEHOLDERS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => insertPlaceholder(p.key)}
                        className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                        style={{ borderColor: gold.border }}
                      >
                        {p.key} <span className="text-foreground/30">({p.description})</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">HTML Template *</label>
                  <textarea
                    value={templateForm.html_template}
                    onChange={(e) =>
                      setTemplateForm({ ...templateForm, html_template: e.target.value })
                    }
                    rows={8}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors resize-y font-mono text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Description</label>
                  <input
                    type="text"
                    value={templateForm.description}
                    onChange={(e) =>
                      setTemplateForm({ ...templateForm, description: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowTemplateModal(false)}
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                    style={{ borderColor: gold.border }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
                    style={{ background: gold.metallic }}
                  >
                    <Check size={12} className="inline mr-1" /> Save
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── COMPOSE MODAL ─── */}
      <AnimatePresence>
        {showComposeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowComposeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b p-4 flex items-center justify-between sticky top-0 bg-background z-10"
                style={{ borderColor: gold.border }}
              >
                <h2 className="text-lg font-light text-foreground">Compose Email</h2>
                <button
                  onClick={() => setShowComposeModal(false)}
                  className="p-1 rounded-full hover:bg-foreground/10"
                >
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <form onSubmit={handleSendEmail} className="p-5 space-y-4">
                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Send To</label>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setComposeForm({ ...composeForm, to: 'all' })}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                        composeForm.to === 'all' ? 'text-black' : 'text-foreground/40 border'
                      }`}
                      style={
                        composeForm.to === 'all'
                          ? { background: gold.metallic }
                          : { borderColor: gold.border }
                      }
                    >
                      <Mail size={12} className="mr-1 inline" aria-hidden="true" />
                      All Subscribers ({stats.subscribers})
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposeForm({ ...composeForm, to: 'specific' })}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                        composeForm.to === 'specific' ? 'text-black' : 'text-foreground/40 border'
                      }`}
                      style={
                        composeForm.to === 'specific'
                          ? { background: gold.metallic }
                          : { borderColor: gold.border }
                      }
                    >
                      <Mail size={12} className="mr-1 inline" aria-hidden="true" />
                      Specific Email
                    </button>
                  </div>
                </div>

                {composeForm.to === 'specific' && (
                  <div>
                    <label className="text-xs text-foreground/50 mb-1 block">Email Address</label>
                    <input
                      type="email"
                      placeholder="test@example.com"
                      value={composeForm.specificEmail}
                      onChange={(e) =>
                        setComposeForm({ ...composeForm, specificEmail: e.target.value })
                      }
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                      required={composeForm.to === 'specific'}
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Subject</label>
                  <input
                    type="text"
                    placeholder="Email subject"
                    value={composeForm.subject}
                    onChange={(e) => setComposeForm({ ...composeForm, subject: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">
                    Schedule (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={composeForm.schedule}
                    onChange={(e) => setComposeForm({ ...composeForm, schedule: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                  />
                  <p className="text-[9px] text-foreground/30 mt-1">
                    Leave blank to send immediately
                  </p>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">HTML Content</label>
                  <textarea
                    rows={10}
                    placeholder="Write your email HTML content here..."
                    value={composeForm.html_content}
                    onChange={(e) =>
                      setComposeForm({ ...composeForm, html_content: e.target.value })
                    }
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors resize-y font-mono text-xs"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowComposeModal(false)}
                    className="flex-1 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
                    style={{ borderColor: gold.border }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sending}
                    className="flex-1 flex items-center justify-center gap-2 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black disabled:opacity-50"
                    style={{ background: gold.metallic }}
                  >
                    {sending ? (
                      <>
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                          className="w-3 h-3 border-2 border-black/20 border-t-black rounded-full"
                        />
                        Sending...
                      </>
                    ) : (
                      <>
                        <SendIcon size={12} /> Send
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
