'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Plus, Send, Users, Mail, Clock, CheckCircle, X, 
  Edit2, Trash2, Eye, Copy, Calendar, ArrowRight,
  Search, Filter, Download, RefreshCw, AlertCircle,
  Check, FileText, TrendingUp, BarChart, List,
  UserPlus, UserMinus, MessageSquare, Share2,
  HelpCircle, Info, Zap, Sparkles
} from 'lucide-react'

const gold = {
  light: '#D4AF37',
  metallic: 'linear-gradient(135deg, #D4AF37 0%, #FFF2A8 50%, #D4AF37 100%)',
  border: 'rgba(212, 175, 55, 0.25)',
  glow: 'rgba(212, 175, 55, 0.07)',
}

// ─── Types ────────────────────────────────────────────────────────────────────
type Subscriber = {
  id: number
  email: string
  name: string
  source: string
  status: 'active' | 'unsubscribed' | 'bounced'
  subscribed_at: string
  unsubscribed_at: string | null
}

type Campaign = {
  id: number
  name: string
  subject: string
  html_content: string
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled'
  scheduled_for: string | null
  sent_count: number
  open_count: number
  click_count: number
  created_at: string
  sent_at: string | null
}

type CampaignStats = {
  total: number
  sent: number
  opened: number
  clicked: number
  bounced: number
  unsubscribed: number
}

// ─── Template Examples ──────────────────────────────────────────────────────
const EMAIL_EXAMPLES = {
  welcome: {
    name: 'Welcome Email',
    subject: 'Welcome to Events District! 🎉',
    html: `<h1>Welcome to Events District!</h1>
<p>Hi {{name}},</p>
<p>Thank you for joining our community of event lovers.</p>
<p>Here's what you can expect:</p>
<ul>
  <li>🎨 Monthly design inspiration</li>
  <li>💡 Expert planning tips</li>
  <li>🎁 Exclusive offers</li>
</ul>
<p>Check out our <a href="https://eventsdistrict.co.ke/portfolio">portfolio</a> to see our work.</p>
<p>- The Events District Team</p>`
  },
  monthly_inspiration: {
    name: 'Monthly Inspiration',
    subject: '✨ Monthly Event Inspiration',
    html: `<h1>✨ Monthly Inspiration</h1>
<p>Hi {{name}},</p>
<p>Here are 5 stunning event ideas to inspire your next celebration:</p>
<ol>
  <li><strong>Hanging Florals</strong> – Create a magical canopy</li>
  <li><strong>Gold Geometric Arches</strong> – Modern & timeless</li>
  <li><strong>Candlelit Aisles</strong> – Romantic & intimate</li>
  <li><strong>Luxury Lounge Areas</strong> – Comfort meets style</li>
  <li><strong>Suspended Lighting</strong> – Dramatic & elegant</li>
</ol>
<p>Ready to bring your vision to life? <a href="https://eventsdistrict.co.ke/contact">Book a consultation</a></p>
<p>- The Events District Team</p>`
  },
  promotion: {
    name: 'Special Offer',
    subject: '🎁 Exclusive Offer for You',
    html: `<h1>🎁 Special Offer</h1>
<p>Hi {{name}},</p>
<p>We're offering <strong>10% off</strong> all wedding packages for our newsletter subscribers!</p>
<p>Use code: <strong>NEWSLETTER10</strong></p>
<p><a href="https://eventsdistrict.co.ke/quote">Get Your Quote Now →</a></p>
<p>Valid until {{expires_at}}</p>
<p>- The Events District Team</p>`
  }
}

// ─── Placeholders ────────────────────────────────────────────────────────────
const PLACEHOLDERS = [
  { key: '{{name}}', description: 'Subscriber name', icon: '👤' },
  { key: '{{email}}', description: 'Subscriber email', icon: '📧' },
  { key: '{{unsubscribe_link}}', description: 'Unsubscribe link', icon: '🔗' },
  { key: '{{expires_at}}', description: 'Expiration date', icon: '📅' },
  { key: '{{event_name}}', description: 'Event name', icon: '🎉' },
  { key: '{{discount_code}}', description: 'Discount code', icon: '🎁' },
]

// ─── Main Component ──────────────────────────────────────────────────────────
export default function AdminNewsletterPage() {
  // ── State ──
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [campaignStats, setCampaignStats] = useState<CampaignStats>({
    total: 0, sent: 0, opened: 0, clicked: 0, bounced: 0, unsubscribed: 0
  })
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'campaigns' | 'subscribers' | 'analytics'>('campaigns')
  const [showCampaignModal, setShowCampaignModal] = useState(false)
  const [showTemplateHelp, setShowTemplateHelp] = useState(false)
  const [selectedExample, setSelectedExample] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null)
  const [previewHtml, setPreviewHtml] = useState<string | null>(null)

  // ── Campaign Form ──
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    subject: '',
    html_content: '',
    scheduled_for: ''
  })

  // ── Fetch Data ──
  useEffect(() => {
    fetchAllData()
  }, [])

  async function fetchAllData() {
    setLoading(true)
    await Promise.all([
      fetchSubscribers(),
      fetchCampaigns(),
      fetchStats()
    ])
    setLoading(false)
  }

  async function fetchSubscribers() {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .order('subscribed_at', { ascending: false })
    if (!error && data) setSubscribers(data)
  }

  async function fetchCampaigns() {
    const { data, error } = await supabase
      .from('newsletter_campaigns')
      .select('*')
      .order('created_at', { ascending: false })
    if (!error && data) setCampaigns(data)
  }

  async function fetchStats() {
    const { count: total } = await supabase
      .from('newsletter_subscribers')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active')
    
    const { count: sent } = await supabase
      .from('campaign_recipients')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent')
    
    const { count: opened } = await supabase
      .from('campaign_recipients')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'opened')
    
    const { count: clicked } = await supabase
      .from('campaign_recipients')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'clicked')

    setCampaignStats({
      total: total || 0,
      sent: sent || 0,
      opened: opened || 0,
      clicked: clicked || 0,
      bounced: 0,
      unsubscribed: 0
    })
  }

  // ── Campaign CRUD ──
  async function handleCampaignSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)

    try {
      const status = campaignForm.scheduled_for ? 'scheduled' : 'draft'
      
      if (editingCampaign) {
        const { error } = await supabase
          .from('newsletter_campaigns')
          .update({
            name: campaignForm.name,
            subject: campaignForm.subject,
            html_content: campaignForm.html_content,
            scheduled_for: campaignForm.scheduled_for || null,
            status: status
          })
          .eq('id', editingCampaign.id)
        if (!error) {
          alert('Campaign updated!')
          setShowCampaignModal(false)
          fetchCampaigns()
        }
      } else {
        const { error } = await supabase
          .from('newsletter_campaigns')
          .insert([{
            name: campaignForm.name,
            subject: campaignForm.subject,
            html_content: campaignForm.html_content,
            scheduled_for: campaignForm.scheduled_for || null,
            status: status
          }])
        if (!error) {
          alert('Campaign created!')
          setShowCampaignModal(false)
          fetchCampaigns()
        }
      }
    } catch (error) {
      alert('Error saving campaign')
    }
    setSending(false)
  }

  async function sendCampaign(campaignId: number) {
    if (!confirm('Send this campaign to all subscribers?')) return

    setSending(true)
    try {
      const response = await adminFetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId })
      })

      if (response.ok) {
        alert('Campaign sent successfully!')
        fetchCampaigns()
      } else {
        const error = await response.json()
        alert('Error sending campaign: ' + (error.message || 'Unknown error'))
      }
    } catch (error) {
      alert('Error sending campaign')
    }
    setSending(false)
  }

  async function deleteCampaign(campaignId: number) {
    if (!confirm('Delete this campaign?')) return
    
    const { error } = await supabase
      .from('newsletter_campaigns')
      .delete()
      .eq('id', campaignId)
    
    if (!error) {
      alert('Campaign deleted')
      fetchCampaigns()
    }
  }

  // ── Subscriber Actions ──
  async function unsubscribeSubscriber(email: string) {
    if (!confirm(`Unsubscribe ${email}?`)) return
    
    const { error } = await supabase
      .from('newsletter_subscribers')
      .update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() })
      .eq('email', email)
    
    if (!error) {
      alert('Subscriber unsubscribed')
      fetchSubscribers()
    }
  }

  // ── Helpers ──
  function getStatusColor(status: string) {
    switch(status) {
      case 'sent': return 'bg-green-500/20 text-green-500'
      case 'scheduled': return 'bg-blue-500/20 text-blue-500'
      case 'sending': return 'bg-yellow-500/20 text-yellow-500'
      case 'draft': return 'bg-gray-500/20 text-gray-500'
      case 'active': return 'bg-green-500/20 text-green-500'
      case 'unsubscribed': return 'bg-red-500/20 text-red-500'
      default: return 'bg-gray-500/20 text-gray-500'
    }
  }

  function getStatusLabel(status: string) {
    switch(status) {
      case 'sent': return '✅ Sent'
      case 'scheduled': return '📅 Scheduled'
      case 'sending': return '⏳ Sending'
      case 'draft': return '📝 Draft'
      case 'active': return '✅ Active'
      case 'unsubscribed': return '❌ Unsubscribed'
      default: return status
    }
  }

  function getSourceLabel(source: string) {
    switch(source) {
      case 'website': return '🌐 Website'
      case 'checklist': return '📋 Checklist'
      case 'quote': return '📊 Quote'
      default: return '📧 Other'
    }
  }

  function insertPlaceholder(key: string) {
    setCampaignForm(prev => ({
      ...prev,
      html_content: prev.html_content + key
    }))
  }

  function loadExample(exampleKey: string) {
    const example = EMAIL_EXAMPLES[exampleKey as keyof typeof EMAIL_EXAMPLES]
    if (example) {
      setCampaignForm(prev => ({
        ...prev,
        subject: example.subject,
        html_content: example.html
      }))
      setSelectedExample(exampleKey)
    }
  }

  function previewTemplate(html: string) {
    const preview = html
      .replace(/\{\{name\}\}/g, 'Jane Doe')
      .replace(/\{\{email\}\}/g, 'jane@example.com')
      .replace(/\{\{unsubscribe_link\}\}/g, 'https://eventsdistrict.co.ke/newsletter/unsubscribe?email=jane@example.com')
      .replace(/\{\{expires_at\}\}/g, '15 June 2026')
      .replace(/\{\{event_name\}\}/g, 'Wedding')
      .replace(/\{\{discount_code\}\}/g, 'NEWSLETTER10')
    setPreviewHtml(preview)
  }

  const filteredSubscribers = subscribers.filter(s => {
    if (searchTerm) {
      const search = searchTerm.toLowerCase()
      return s.email.toLowerCase().includes(search) ||
             (s.name && s.name.toLowerCase().includes(search))
    }
    return true
  })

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
          <h1 className="text-2xl font-light text-foreground">Newsletter</h1>
          <p className="text-foreground/40 text-sm mt-1">Create, send, and track email campaigns</p>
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
            onClick={() => { setEditingCampaign(null); setCampaignForm({ name: '', subject: '', html_content: '', scheduled_for: '' }); setShowCampaignModal(true) }}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
            style={{ background: gold.metallic }}
          >
            <Plus size={14} /> New Campaign
          </button>
        </div>
      </div>

      {/* ─── QUICK START GUIDE ─── */}
      <div className="rounded-xl border p-5 mb-6" style={{ borderColor: gold.border, background: gold.glow }}>
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: gold.metallic }}>
            <Sparkles size={16} className="text-black" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-medium text-foreground mb-1">📖 How to Use This Newsletter</h3>
            <p className="text-xs text-foreground/60 leading-relaxed max-w-2xl">
              <strong>1. Create a Campaign</strong> - Click "New Campaign" and give it a name.<br />
              <strong>2. Write Your Email</strong> - Use the template examples below or write your own HTML.<br />
              <strong>3. Use Placeholders</strong> - Click any placeholder button to insert dynamic content.<br />
              <strong>4. Schedule or Send</strong> - Set a date/time or send immediately.<br />
              <strong>5. Track Performance</strong> - View open rates and click rates in Analytics.
            </p>
          </div>
          <button onClick={() => setShowTemplateHelp(!showTemplateHelp)} className="text-foreground/40 hover:text-foreground transition-colors">
            <HelpCircle size={18} />
          </button>
        </div>
      </div>

      {/* ─── STATS ─── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ borderColor: gold.border, background: gold.glow }}>
          <p className="text-2xl font-light" style={{ color: gold.light }}>{campaignStats.total}</p>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Active Subscribers</p>
        </div>
        <div className="rounded-xl border p-4" style={{ borderColor: gold.border, background: gold.glow }}>
          <p className="text-2xl font-light" style={{ color: gold.light }}>{campaigns.filter(c => c.status === 'sent').length}</p>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Campaigns Sent</p>
        </div>
        <div className="rounded-xl border p-4" style={{ borderColor: gold.border, background: gold.glow }}>
          <p className="text-2xl font-light" style={{ color: gold.light }}>{campaignStats.opened || 0}</p>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Total Opens</p>
        </div>
        <div className="rounded-xl border p-4" style={{ borderColor: gold.border, background: gold.glow }}>
          <p className="text-2xl font-light" style={{ color: gold.light }}>
            {campaignStats.total > 0 ? Math.round((campaignStats.opened / campaignStats.total) * 100) : 0}%
          </p>
          <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Open Rate</p>
        </div>
      </div>

      {/* ─── TABS ─── */}
      <div className="flex gap-4 mb-6 border-b flex-wrap" style={{ borderColor: gold.border }}>
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'campaigns' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          📧 Campaigns ({campaigns.length})
          {activeTab === 'campaigns' && (
            <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-px" style={{ background: gold.metallic }} />
          )}
        </button>
        <button
          onClick={() => setActiveTab('subscribers')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'subscribers' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          👥 Subscribers ({subscribers.length})
          {activeTab === 'subscribers' && (
            <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-px" style={{ background: gold.metallic }} />
          )}
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'analytics' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          📊 Analytics
          {activeTab === 'analytics' && (
            <motion.div layoutId="tab-indicator" className="absolute bottom-0 left-0 right-0 h-px" style={{ background: gold.metallic }} />
          )}
        </button>
      </div>

      {/* ─── TAB: CAMPAIGNS ─── */}
      {activeTab === 'campaigns' && (
        <div className="grid gap-4">
          {campaigns.map((campaign) => (
            <div
              key={campaign.id}
              className="rounded-xl border p-5"
              style={{ borderColor: gold.border, background: gold.glow }}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-lg font-light text-foreground">{campaign.name}</h3>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(campaign.status)}`}>
                      {getStatusLabel(campaign.status)}
                    </span>
                    {campaign.status === 'sent' && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">
                        {campaign.sent_count || 0} sent
                      </span>
                    )}
                    {campaign.status === 'scheduled' && campaign.scheduled_for && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">
                        📅 {new Date(campaign.scheduled_for).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-foreground/60 mt-1">
                    Subject: <span className="text-foreground/80">{campaign.subject}</span>
                  </p>
                  {campaign.status === 'sent' && (
                    <div className="flex items-center gap-4 mt-2 text-xs text-foreground/40">
                      <span>📧 {campaign.sent_count || 0} sent</span>
                      <span>👁️ {campaign.open_count || 0} opens</span>
                      <span>👆 {campaign.click_count || 0} clicks</span>
                      <span>📅 {new Date(campaign.sent_at || campaign.created_at).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => previewTemplate(campaign.html_content)}
                    className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                    title="Preview"
                  >
                    <Eye size={16} className="text-foreground/40" />
                  </button>
                  {campaign.status === 'draft' && (
                    <>
                      <button
                        onClick={() => {
                          setEditingCampaign(campaign)
                          setCampaignForm({
                            name: campaign.name,
                            subject: campaign.subject,
                            html_content: campaign.html_content,
                            scheduled_for: campaign.scheduled_for || ''
                          })
                          setShowCampaignModal(true)
                        }}
                        className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                        title="Edit"
                      >
                        <Edit2 size={16} className="text-foreground/40" />
                      </button>
                      <button
                        onClick={() => sendCampaign(campaign.id)}
                        disabled={sending}
                        className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                        title="Send Now"
                      >
                        <Send size={16} className="text-foreground/40" />
                      </button>
                    </>
                  )}
                  {campaign.status === 'scheduled' && (
                    <button
                      onClick={() => {
                        if (confirm('Cancel this scheduled campaign?')) {
                          deleteCampaign(campaign.id)
                        }
                      }}
                      className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                      title="Cancel"
                    >
                      <X size={16} className="text-red-500/60" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {campaigns.length === 0 && (
            <div className="text-center py-12">
              <Mail size={32} className="mx-auto text-foreground/20 mb-3" />
              <p className="text-sm text-foreground/40">No campaigns yet. Click "New Campaign" to create one.</p>
            </div>
          )}
        </div>
      )}

      {/* ─── TAB: SUBSCRIBERS ─── */}
      {activeTab === 'subscribers' && (
        <div>
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/30" />
                <input
                  type="text"
                  placeholder="Search subscribers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-transparent border-b border-foreground/20 py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button className="px-4 py-2 rounded-full text-[9px] uppercase tracking-wider font-medium border" style={{ borderColor: gold.border }}>
                <Download size={12} className="inline mr-1" /> Export
              </button>
            </div>
          </div>

          <div className="rounded-xl border overflow-hidden" style={{ borderColor: gold.border }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: gold.border }}>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">#</th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">Email</th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">Name</th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">Source</th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">Status</th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">Subscribed</th>
                  <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-foreground/40">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubscribers.map((sub, index) => (
                  <tr key={sub.id} className="border-b border-foreground/10 hover:bg-foreground/5 transition-colors">
                    <td className="py-3 px-4 text-xs text-foreground/40">{index + 1}</td>
                    <td className="py-3 px-4 text-sm text-foreground">{sub.email}</td>
                    <td className="py-3 px-4 text-sm text-foreground/60">{sub.name || '-'}</td>
                    <td className="py-3 px-4 text-xs text-foreground/40">{getSourceLabel(sub.source)}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(sub.status)}`}>
                        {getStatusLabel(sub.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-foreground/40">
                      {new Date(sub.subscribed_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      {sub.status === 'active' && (
                        <button
                          onClick={() => unsubscribeSubscriber(sub.email)}
                          className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-red-500/10 text-red-500 border-red-500/30"
                        >
                          Unsubscribe
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredSubscribers.length === 0 && (
              <div className="text-center py-12">
                <Users size={32} className="mx-auto text-foreground/20 mb-3" />
                <p className="text-sm text-foreground/40">No subscribers found</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB: ANALYTICS ─── */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border p-5" style={{ borderColor: gold.border, background: gold.glow }}>
              <h4 className="text-xs uppercase tracking-wider text-foreground/40 mb-3">📊 Campaign Performance</h4>
              <div className="space-y-3">
                {campaigns.filter(c => c.status === 'sent').slice(0, 5).map((campaign) => (
                  <div key={campaign.id} className="flex justify-between items-center p-2 border-b border-foreground/10">
                    <div>
                      <p className="text-sm text-foreground">{campaign.name}</p>
                      <p className="text-[10px] text-foreground/40">{new Date(campaign.sent_at || campaign.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm" style={{ color: gold.light }}>{campaign.sent_count || 0}</p>
                      <p className="text-[10px] text-foreground/40">sent</p>
                    </div>
                  </div>
                ))}
                {campaigns.filter(c => c.status === 'sent').length === 0 && (
                  <p className="text-sm text-foreground/40">No campaigns sent yet</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border p-5" style={{ borderColor: gold.border, background: gold.glow }}>
              <h4 className="text-xs uppercase tracking-wider text-foreground/40 mb-3">📈 Subscriber Growth</h4>
              <div className="space-y-3">
                <div className="flex justify-between p-2 border-b border-foreground/10">
                  <span className="text-sm text-foreground/60">Total Subscribers</span>
                  <span className="text-sm text-foreground">{campaignStats.total}</span>
                </div>
                <div className="flex justify-between p-2 border-b border-foreground/10">
                  <span className="text-sm text-foreground/60">Opens</span>
                  <span className="text-sm text-foreground">{campaignStats.opened || 0}</span>
                </div>
                <div className="flex justify-between p-2 border-b border-foreground/10">
                  <span className="text-sm text-foreground/60">Open Rate</span>
                  <span className="text-sm text-foreground">
                    {campaignStats.total > 0 ? Math.round((campaignStats.opened / campaignStats.total) * 100) : 0}%
                  </span>
                </div>
                <div className="flex justify-between p-2">
                  <span className="text-sm text-foreground/60">Campaigns Sent</span>
                  <span className="text-sm text-foreground">{campaigns.filter(c => c.status === 'sent').length}</span>
                </div>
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
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-light text-black">Email Preview</h3>
                <button onClick={() => setPreviewHtml(null)} className="p-1 rounded-full hover:bg-black/5">
                  <X size={18} className="text-black/50" />
                </button>
              </div>
              <div dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(previewHtml) }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── CAMPAIGN MODAL ─── */}
      <AnimatePresence>
        {showCampaignModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowCampaignModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background border"
              style={{ borderColor: gold.border }}
              onClick={e => e.stopPropagation()}
            >
              <div className="border-b p-4 flex items-center justify-between sticky top-0 bg-background z-10" style={{ borderColor: gold.border }}>
                <h2 className="text-lg font-light text-foreground">
                  {editingCampaign ? 'Edit Campaign' : 'New Campaign'}
                </h2>
                <button onClick={() => setShowCampaignModal(false)} className="p-1 rounded-full hover:bg-foreground/10">
                  <X size={18} className="text-foreground/50" />
                </button>
              </div>

              <form onSubmit={handleCampaignSubmit} className="p-5 space-y-4">
                {/* Template Examples */}
                <div>
                  <label className="text-xs text-foreground/50 mb-2 block">📋 Quick Start Templates</label>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(EMAIL_EXAMPLES).map(([key, example]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => loadExample(key)}
                        className={`text-[9px] px-3 py-1.5 rounded-full border transition-all ${
                          selectedExample === key ? 'text-black' : 'text-foreground/60 hover:text-foreground'
                        }`}
                        style={selectedExample === key ? { background: gold.metallic } : { borderColor: gold.border }}
                      >
                        {example.name}
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-foreground/30 mt-1">Click a template to load it into the editor</p>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Campaign Name *</label>
                  <input
                    type="text"
                    placeholder="e.g., June Newsletter"
                    value={campaignForm.name}
                    onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Subject Line *</label>
                  <input
                    type="text"
                    placeholder="e.g., ✨ Monthly Inspiration for June"
                    value={campaignForm.subject}
                    onChange={(e) => setCampaignForm({ ...campaignForm, subject: e.target.value })}
                    className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">📝 Placeholders</label>
                  <div className="flex flex-wrap gap-2">
                    {PLACEHOLDERS.map(p => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => insertPlaceholder(p.key)}
                        className="text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                        style={{ borderColor: gold.border }}
                      >
                        <span className="text-foreground/60">{p.icon}</span> {p.key}
                        <span className="text-foreground/30 ml-1">({p.description})</span>
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-foreground/30 mt-1">Click a placeholder to insert it into your email</p>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">HTML Content *</label>
                  <div className="relative">
                    <textarea
                      rows={10}
                      placeholder="Write your email HTML content here..."
                      value={campaignForm.html_content}
                      onChange={(e) => setCampaignForm({ ...campaignForm, html_content: e.target.value })}
                      className="w-full bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-foreground transition-colors resize-y font-mono text-xs"
                      required
                    />
                    {campaignForm.html_content && (
                      <button
                        type="button"
                        onClick={() => previewTemplate(campaignForm.html_content)}
                        className="absolute top-2 right-2 text-[9px] px-2 py-1 rounded-full border transition-all hover:bg-foreground/10"
                        style={{ borderColor: gold.border }}
                      >
                        <Eye size={10} className="inline mr-1" /> Preview
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-foreground/50 mb-1 block">Schedule (Optional)</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="datetime-local"
                      value={campaignForm.scheduled_for}
                      onChange={(e) => setCampaignForm({ ...campaignForm, scheduled_for: e.target.value })}
                      className="flex-1 bg-transparent border-b border-foreground/20 py-2 text-sm text-foreground focus:outline-none focus:border-foreground transition-colors"
                    />
                    <span className="text-[10px] text-foreground/30">Leave blank to save as draft</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCampaignModal(false)}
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
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} className="w-3 h-3 border-2 border-black/20 border-t-black rounded-full" />
                        Saving...
                      </>
                    ) : (
                      <>
                        {campaignForm.scheduled_for ? (
                          <>
                            <Calendar size={12} /> Schedule
                          </>
                        ) : (
                          <>
                            <Check size={12} /> Save Draft
                          </>
                        )}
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