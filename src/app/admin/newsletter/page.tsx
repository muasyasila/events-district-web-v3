'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useGold } from '@/hooks/useGold'
import { CampaignsTab } from '@/components/admin/newsletter/CampaignsTab'
import { SubscribersTab } from '@/components/admin/newsletter/SubscribersTab'
import { Sparkles } from 'lucide-react'
import { adminFetch } from '@/lib/adminFetch'

interface NewsletterStats {
  totalSubscribers: number
  totalCampaigns: number
  newSubscribers: number
  openRate: number
  totalOpened: number
}

export default function AdminNewsletterPage() {
  const gold = useGold()
  const [activeTab, setActiveTab] = useState<'campaigns' | 'subscribers'>('campaigns')
  const [stats, setStats] = useState<NewsletterStats | null>(null)

  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab')
    if (tab === 'campaigns' || tab === 'subscribers') {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- initialize the tab from a dashboard deep link
      setActiveTab(tab)
    }
  }, [])

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await adminFetch('/api/newsletter/stats')
        if (res.ok) setStats(await res.json())
      } catch {
        // Stats are a nice-to-have on this page - a failed fetch shouldn't block the rest of it.
      }
    }
    fetchStats()
  }, [])

  return (
    <div>
      {/* ─── HEADER ─── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-light text-foreground">Newsletter</h1>
          <p className="text-foreground/40 text-sm mt-1">Create, send, and track email campaigns</p>
        </div>
      </div>

      {/* ─── QUICK START GUIDE ─── */}
      <div
        className="rounded-xl border p-5 mb-6"
        style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
      >
        <div className="flex items-start gap-4">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
            style={gold.getMetallicStyle()}
          >
            <Sparkles size={16} className="text-black" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-medium text-foreground mb-1">How This Works</h3>
            <p className="text-xs text-foreground/60 leading-relaxed max-w-2xl">
              <strong>1. New Campaign</strong> - write it with the editor, pick a template or start
              blank.
              <br />
              <strong>2. Send Now or Schedule</strong> - Send Now queues it immediately; a schedule
              fires automatically at that time.
              <br />
              <strong>3. Delivery happens in the background</strong> - no need to keep this page
              open; a campaign to a large list goes out gradually rather than all at once.
              <br />
              <strong>4. Every email includes a working unsubscribe link automatically</strong> -
              you don&apos;t need to add one yourself.
            </p>
          </div>
        </div>
      </div>

      {/* ─── STATS ─── */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div
            className="rounded-xl border p-4"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <p className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {stats.totalSubscribers}
            </p>
            <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">
              Active Subscribers
            </p>
          </div>
          <div
            className="rounded-xl border p-4"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <p className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {stats.totalCampaigns}
            </p>
            <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">
              Campaigns Sent
            </p>
          </div>
          <div
            className="rounded-xl border p-4"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <p className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {stats.totalOpened}
            </p>
            <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Total Opens</p>
          </div>
          <div
            className="rounded-xl border p-4"
            style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
          >
            <p className="text-2xl font-light" style={{ color: gold.colors.light }}>
              {stats.openRate}%
            </p>
            <p className="text-xs text-foreground/40 uppercase tracking-wider mt-1">Open Rate</p>
          </div>
        </div>
      )}

      {/* ─── TABS ─── */}
      <div className="flex gap-4 mb-6 border-b" style={{ borderColor: gold.colors.border }}>
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'campaigns' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          Campaigns
          {activeTab === 'campaigns' && (
            <motion.div
              layoutId="tab-indicator"
              className="absolute bottom-0 left-0 right-0 h-px"
              style={gold.getMetallicStyle()}
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab('subscribers')}
          className={`px-4 py-2 text-xs font-medium transition-all relative ${
            activeTab === 'subscribers' ? 'text-foreground' : 'text-foreground/40'
          }`}
        >
          Subscribers
          {activeTab === 'subscribers' && (
            <motion.div
              layoutId="tab-indicator"
              className="absolute bottom-0 left-0 right-0 h-px"
              style={gold.getMetallicStyle()}
            />
          )}
        </button>
      </div>

      {activeTab === 'campaigns' ? <CampaignsTab /> : <SubscribersTab />}
    </div>
  )
}
