'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { adminFetch } from '@/lib/adminFetch'
import { useGold } from '@/hooks/useGold'
import { useConfirm } from '@/hooks/useConfirm'
import { EmptyState } from '@/components/admin/EmptyState'
import { Pagination } from '@/components/admin/Pagination'
import { AdminDocumentExports } from '@/components/admin/AdminDocumentExports'
import { CampaignEditorModal } from './CampaignEditorModal'
import { CampaignReportModal } from './CampaignReportModal'
import { parseDbTimestamp } from '@/lib/timestampUtils'
import {
  Plus,
  Send,
  Mail,
  Edit2,
  Trash2,
  Copy,
  X,
  Calendar,
  RefreshCw,
  BarChart3,
} from 'lucide-react'
import type { NewsletterCampaign } from '@/types/newsletter'
import type { AdminDocumentData } from '@/lib/adminDocumentExport'

const PAGE_SIZE = 10

function getStatusColor(status: string) {
  switch (status) {
    case 'sent':
      return 'bg-green-500/20 text-green-500'
    case 'sent_with_errors':
      return 'bg-yellow-500/20 text-yellow-500'
    case 'scheduled':
      return 'bg-blue-500/20 text-blue-500'
    case 'sending':
      return 'bg-amber-500/20 text-amber-500'
    case 'cancelled':
      return 'bg-red-500/20 text-red-500'
    default:
      return 'bg-gray-500/20 text-gray-500'
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case 'sent':
      return 'Sent'
    case 'sent_with_errors':
      return 'Sent (with errors)'
    case 'scheduled':
      return 'Scheduled'
    case 'sending':
      return 'Sending…'
    case 'cancelled':
      return 'Cancelled'
    default:
      return 'Draft'
  }
}

export function CampaignsTab() {
  const gold = useGold()
  const { confirm, dialog } = useConfirm()

  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState<Record<number, { total: number; sent: number }>>({})
  const [busyId, setBusyId] = useState<number | null>(null)

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<NewsletterCampaign | null>(null)
  const [reportCampaign, setReportCampaign] = useState<NewsletterCampaign | null>(null)

  const campaignExportData: AdminDocumentData = {
    title: 'Newsletter Campaigns',
    subtitle: `Current page ${page} | ${campaigns.length} campaign(s)`,
    filename: `eventsdistrict-newsletter-campaigns-page-${page}-${new Date().toISOString().slice(0, 10)}`,
    columns: [
      { key: 'name', label: 'Campaign', width: 1.5 },
      { key: 'subject', label: 'Subject', width: 2 },
      { key: 'status', label: 'Status' },
      { key: 'sentCount', label: 'Sent' },
      { key: 'openCount', label: 'Opens' },
      { key: 'createdAt', label: 'Created' },
      { key: 'scheduledFor', label: 'Scheduled' },
      { key: 'sentAt', label: 'Sent at' },
    ],
    rows: campaigns.map((campaign) => ({
      name: campaign.name,
      subject: campaign.subject,
      status: getStatusLabel(campaign.status),
      sentCount: campaign.sent_count,
      openCount: campaign.open_count,
      createdAt: campaign.created_at,
      scheduledFor: campaign.scheduled_for || '',
      sentAt: campaign.sent_at || '',
    })),
  }

  async function fetchCampaigns() {
    setLoading(true)
    const from = (page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    const { data, error, count } = await supabase
      .from('newsletter_campaigns')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (!error && data) {
      const rows = data as NewsletterCampaign[]
      setCampaigns(rows)
      setTotal(count || 0)
      fetchSendingProgress(rows.filter((c) => c.status === 'sending'))
    } else if (error) {
      toast.error('Error loading campaigns: ' + error.message)
    }
    setLoading(false)
  }

  async function fetchSendingProgress(sendingCampaigns: NewsletterCampaign[]) {
    for (const campaign of sendingCampaigns) {
      const [{ count: totalCount }, { count: sentCount }] = await Promise.all([
        supabase
          .from('email_queue')
          .select('*', { count: 'exact', head: true })
          .eq('campaign_id', campaign.id),
        supabase
          .from('email_queue')
          .select('*', { count: 'exact', head: true })
          .eq('campaign_id', campaign.id)
          .eq('status', 'sent'),
      ])
      setProgress((prev) => ({
        ...prev,
        [campaign.id]: { total: totalCount || 0, sent: sentCount || 0 },
      }))
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount/page-change, same pattern as every other admin CRUD page
    fetchCampaigns()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  function openNewCampaign() {
    setEditingCampaign(null)
    setEditorOpen(true)
  }

  function openEditCampaign(campaign: NewsletterCampaign) {
    setEditingCampaign(campaign)
    setEditorOpen(true)
  }

  async function sendNow(campaign: NewsletterCampaign) {
    const confirmed = await confirm({
      title: `Send "${campaign.name}" now?`,
      description: 'This queues it for every active subscriber. It will start going out shortly.',
      confirmLabel: 'Send',
    })
    if (!confirmed) return

    setBusyId(campaign.id)
    try {
      const res = await adminFetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ campaignId: campaign.id }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error || 'Failed to send')
      toast.success(result.message || 'Campaign queued')
      fetchCampaigns()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send campaign')
    } finally {
      setBusyId(null)
    }
  }

  async function cancelScheduled(campaign: NewsletterCampaign) {
    const confirmed = await confirm({
      title: 'Cancel this scheduled campaign?',
      description: 'It goes back to a draft. Your content is kept, and nothing sends.',
      confirmLabel: 'Cancel Send',
    })
    if (!confirmed) return

    const { error } = await supabase
      .from('newsletter_campaigns')
      .update({ status: 'draft', scheduled_for: null })
      .eq('id', campaign.id)

    if (error) {
      toast.error('Failed to cancel: ' + error.message)
    } else {
      toast.success('Campaign moved back to draft')
      fetchCampaigns()
    }
  }

  async function duplicateCampaign(campaign: NewsletterCampaign) {
    const { error } = await supabase.from('newsletter_campaigns').insert({
      name: `Copy of ${campaign.name}`,
      subject: campaign.subject,
      html_content: campaign.html_content,
      status: 'draft',
      scheduled_for: null,
      sent_count: 0,
      open_count: 0,
    })

    if (error) {
      toast.error('Failed to duplicate: ' + error.message)
    } else {
      toast.success('Duplicated as a new draft')
      fetchCampaigns()
    }
  }

  async function deleteCampaign(campaign: NewsletterCampaign) {
    const confirmed = await confirm({
      title: 'Delete this campaign?',
      description: 'This removes the campaign record. This cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
    })
    if (!confirmed) return

    const { error } = await supabase.from('newsletter_campaigns').delete().eq('id', campaign.id)

    if (error) {
      toast.error('Failed to delete: ' + error.message)
    } else {
      toast.success('Campaign deleted')
      fetchCampaigns()
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-end gap-3 mb-4">
        <AdminDocumentExports data={campaignExportData} />
        <button
          onClick={fetchCampaigns}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-medium border"
          style={{ borderColor: gold.colors.border }}
        >
          <RefreshCw size={12} /> Refresh
        </button>
        <button
          onClick={openNewCampaign}
          className="flex items-center gap-2 px-4 py-2 rounded-full text-[10px] uppercase tracking-wider font-bold text-black"
          style={gold.getMetallicStyle()}
        >
          <Plus size={14} /> New Campaign
        </button>
      </div>

      {campaigns.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No campaigns yet"
          description="Click New Campaign to create one"
        />
      ) : (
        <div className="grid gap-4">
          {campaigns.map((campaign) => {
            const isBusy = busyId === campaign.id
            const campaignProgress = progress[campaign.id]

            return (
              <div
                key={campaign.id}
                className="rounded-xl border p-5"
                style={{ borderColor: gold.colors.border, background: gold.colors.glow }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-lg font-light text-foreground">{campaign.name}</h3>
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full ${getStatusColor(campaign.status)}`}
                      >
                        {getStatusLabel(campaign.status)}
                      </span>
                      {campaign.status === 'scheduled' && campaign.scheduled_for && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500">
                          <Calendar size={9} className="inline mr-1" />
                          {parseDbTimestamp(campaign.scheduled_for).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-foreground/60 mt-1 truncate">
                      Subject: <span className="text-foreground/80">{campaign.subject}</span>
                    </p>

                    {campaign.status === 'sending' && campaignProgress && (
                      <div className="mt-3">
                        <div className="h-1.5 rounded-full bg-foreground/10 overflow-hidden max-w-xs">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${campaignProgress.total > 0 ? Math.round((campaignProgress.sent / campaignProgress.total) * 100) : 0}%`,
                              background: 'var(--gold-metallic)',
                            }}
                          />
                        </div>
                        <p className="text-[10px] text-foreground/40 mt-1">
                          {campaignProgress.sent} / {campaignProgress.total} sent
                        </p>
                      </div>
                    )}

                    {(campaign.status === 'sent' || campaign.status === 'sent_with_errors') && (
                      <div className="flex items-center gap-4 mt-2 text-xs text-foreground/40">
                        <span>{campaign.sent_count || 0} sent</span>
                        <span>{campaign.open_count || 0} opens</span>
                        {campaign.sent_at && (
                          <span>{parseDbTimestamp(campaign.sent_at).toLocaleDateString()}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-1.5 shrink-0">
                    {(campaign.status === 'sent' ||
                      campaign.status === 'sent_with_errors' ||
                      campaign.status === 'sending') && (
                      <button
                        onClick={() => setReportCampaign(campaign)}
                        className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                        title="View Report"
                      >
                        <BarChart3 size={16} className="text-foreground/40" />
                      </button>
                    )}
                    {(campaign.status === 'draft' || campaign.status === 'scheduled') && (
                      <>
                        <button
                          onClick={() => openEditCampaign(campaign)}
                          className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={16} className="text-foreground/40" />
                        </button>
                        <button
                          onClick={() => sendNow(campaign)}
                          disabled={isBusy}
                          className="p-2 rounded-full hover:bg-foreground/10 transition-colors disabled:opacity-40"
                          title="Send Now"
                        >
                          <Send size={16} className="text-foreground/40" />
                        </button>
                      </>
                    )}
                    {campaign.status === 'scheduled' && (
                      <button
                        onClick={() => cancelScheduled(campaign)}
                        className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                        title="Cancel scheduled send"
                      >
                        <X size={16} className="text-red-500/60" />
                      </button>
                    )}
                    {(campaign.status === 'sent' ||
                      campaign.status === 'sent_with_errors' ||
                      campaign.status === 'draft') && (
                      <button
                        onClick={() => duplicateCampaign(campaign)}
                        className="p-2 rounded-full hover:bg-foreground/10 transition-colors"
                        title="Duplicate"
                      >
                        <Copy size={16} className="text-foreground/40" />
                      </button>
                    )}
                    {campaign.status !== 'sending' && (
                      <button
                        onClick={() => deleteCampaign(campaign)}
                        className="p-2 rounded-full hover:bg-red-500/10 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={16} className="text-red-500/60" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      <CampaignEditorModal
        open={editorOpen}
        campaign={editingCampaign}
        onClose={() => setEditorOpen(false)}
        onSaved={fetchCampaigns}
      />

      <CampaignReportModal
        open={reportCampaign !== null}
        campaignId={reportCampaign?.id ?? null}
        campaignName={reportCampaign?.name || ''}
        onClose={() => setReportCampaign(null)}
      />

      {dialog}
    </div>
  )
}
